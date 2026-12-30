import type { Env } from "./index";
import { cleanText, cutAtWord } from "./textUtil";
import { VERDICT_LABELS, verdictLabel } from "./verdictLabels";
import {
  TIMED_OUT,
  firstSourceUrl,
  sendWebhook,
  webhookTarget,
  type WebhookColumns,
  type WebhookMessage,
  type WebhookType,
} from "./webhooks";

// One verdict change can leave two changelog rows: one from the database trigger
// and one from the publish or demote code. A row is a repeat when the row just
// before it for the same tool records the same change. A real second A -> B
// always has a change back in between, so it still counts. Expects alias `cl`.
// The earlier row is kept, so a repeat written after an alert went out stays quiet.
const NOT_A_REPEAT = `NOT EXISTS (
          SELECT 1 FROM compliance_changelog prev
           WHERE prev.id = (SELECT MAX(p.id) FROM compliance_changelog p WHERE p.tool_id = cl.tool_id AND p.id < cl.id)
             AND prev.old_status IS cl.old_status
             AND prev.new_status = cl.new_status)`;

interface PendingChangeAlertRow extends WebhookColumns {
  changelog_id: number;
  tool_id: number;
  old_status: string;
  new_status: string;
  note: string | null;
  changed_at: string;
  domain: string;
  tool_name: string;
  tool_summary: string | null;
  last_checked_at: string | null;
  source_urls: string | null;
  watchlist_id: number;
  watchlist_name: string;
  alert_email: string | null;
}

interface ActiveWatchlistRow extends WebhookColumns {
  watchlist_id: number;
  watchlist_name: string;
  alert_email: string | null;
  plan: string;
}

interface MonitoredToolRow {
  domain: string;
  tool_name: string | null;
  compliance_status: string | null;
  last_checked_at: string | null;
  source_urls: string | null;
}

interface MonthlyChangeRow {
  domain: string;
  tool_name: string;
  old_status: string;
  new_status: string;
  changed_at: string;
}

export interface AlertDispatchResult {
  checked: number;
  emailSent: number;
  slackSent: number;
  /** Teams, Discord and generic webhooks. */
  webhookSent: number;
  failed: number;
}

export interface MonthlyAttestationResult {
  monthKey: string;
  watchlistsProcessed: number;
  emailSent: number;
  slackSent: number;
  /** Teams, Discord and generic webhooks. */
  webhookSent: number;
  failed: number;
}

function appBaseUrl(env: Env): string {
  return (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, "");
}

type AlertType = "change_alert" | "monthly_all_clear";
type Channel = "email" | WebhookType;

// alert_deliveries only accepts email and slack. The other channels have the same log in
// webhook_deliveries. Both names are fixed here, never taken from input.
const logTable = (channel: Channel) => (channel === "email" || channel === "slack" ? "alert_deliveries" : "webhook_deliveries");

async function claimDeliverySlot(
  env: Env,
  watchlistId: number,
  alertType: AlertType,
  refKey: string,
  channel: Channel,
): Promise<boolean> {
  // Atomically claim a new slot BEFORE outbound fetch() so concurrent runs
  // cannot double-send. Uses schema-valid status 'sent' with 'in_progress'
  // error_note until finalizeDelivery() records the final outcome.
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO ${logTable(channel)} (watchlist_id, alert_type, ref_key, channel, status, error_note, sent_at)
     VALUES (?, ?, ?, ?, 'sent', 'in_progress', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
  )
    .bind(watchlistId, alertType, refKey, channel)
    .run();
  if ((inserted.meta?.changes ?? 0) === 1) return true;

  // Atomically reclaim a previously failed delivery for retry.
  const reclaimed = await env.DB.prepare(
    `UPDATE ${logTable(channel)}
        SET status = 'sent',
            error_note = 'in_progress',
            sent_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE watchlist_id = ?
        AND alert_type = ?
        AND ref_key = ?
        AND channel = ?
        AND status = 'failed'`,
  )
    .bind(watchlistId, alertType, refKey, channel)
    .run();
  return (reclaimed.meta?.changes ?? 0) === 1;
}

async function finalizeDelivery(
  env: Env,
  watchlistId: number,
  alertType: AlertType,
  refKey: string,
  channel: Channel,
  status: "sent" | "failed",
  errorNote: string | null = null,
): Promise<void> {
  const safeError = errorNote ? cleanText(errorNote, 400) : null;
  await env.DB.prepare(
    `UPDATE ${logTable(channel)}
        SET status = ?,
            error_note = ?,
            sent_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE watchlist_id = ?
        AND alert_type = ?
        AND ref_key = ?
        AND channel = ?`,
  )
    .bind(status, safeError, watchlistId, alertType, refKey, channel)
    .run();
}

async function sendResendEmail(
  env: Env,
  to: string,
  subject: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!env.RESEND_API_KEY) {
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }
  const from = env.EMAIL_FROM || "PolicyPeek Alerts <privacy@mail.getpolicypeek.com>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!res.ok) return { ok: false, error: `Resend HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Resend fetch error" };
  }
}

/** Claims the slot, sends, and records the outcome. "skipped" means it was already sent, or is being sent now. */
async function deliverOnce(
  env: Env,
  watchlistId: number,
  alertType: AlertType,
  refKey: string,
  channel: Channel,
  send: () => Promise<{ ok: boolean; error?: string }>,
): Promise<{ status: "sent" | "failed" | "skipped"; error?: string }> {
  if (!(await claimDeliverySlot(env, watchlistId, alertType, refKey, channel))) return { status: "skipped" };
  const res = await send();
  const status = res.ok ? "sent" : "failed";
  await finalizeDelivery(env, watchlistId, alertType, refKey, channel, status, res.ok ? null : res.error ?? null);
  return { status, error: res.error };
}

/** Sends one alert by email and to the watchlist's webhook, and adds the outcome to the totals. */
async function deliverAlert(
  env: Env,
  wl: WebhookColumns & { watchlist_id: number; alert_email: string | null },
  alert: { type: AlertType; refKey: string; emailBody: string; message: WebhookMessage },
  totals: { emailSent: number; slackSent: number; webhookSent: number; failed: number },
  /** Watchlists whose webhook timed out in this run. The rest of theirs wait for the next run, so one dead server can't hold up everyone's alerts. */
  stalled: Set<number>,
): Promise<void> {
  const { type, refKey, message } = alert;
  const to = wl.alert_email;
  if (to && env.RESEND_API_KEY) {
    const { status } = await deliverOnce(env, wl.watchlist_id, type, refKey, "email", () => sendResendEmail(env, to, message.subject, alert.emailBody));
    if (status === "sent") totals.emailSent += 1;
    if (status === "failed") totals.failed += 1;
  }

  const target = webhookTarget(wl);
  if (!target || stalled.has(wl.watchlist_id)) return;
  const { status, error } = await deliverOnce(env, wl.watchlist_id, type, refKey, target.type, () => sendWebhook(target, message));
  if (status === "sent") totals[target.type === "slack" ? "slackSent" : "webhookSent"] += 1;
  if (status === "failed") totals.failed += 1;
  if (error?.endsWith(TIMED_OUT)) stalled.add(wl.watchlist_id);
}

/**
 * A changelog note a customer can read, or null. Notes the pipeline and the
 * admin endpoints write are internal (check ids, raw facts), so they are left
 * out. Status codes in a hand-written note become the badge wording.
 */
export function customerNote(note: string | null): string | null {
  if (!note || /^(trigger:|approved from |auto-published from |demoted by admin)/.test(note)) return null;
  return note.replace(/\b(?:not_compliant|compliant_with_caveats|shared_domain_unverified|not_ai_tool)\b/g, (code) => `"${VERDICT_LABELS[code]}"`);
}

/**
 * The opt-out page for each tool id whose new verdict is "you can opt out". The verdict is
 * about the default consumer terms, so only facts for those are used, never another plan's.
 * An alert matters more than its link: if this lookup fails, the emails go out without one.
 */
async function optOutUrls(env: Env, rows: PendingChangeAlertRow[]): Promise<Map<number, string>> {
  const ids = [...new Set(rows.filter((r) => r.new_status === "compliant_with_caveats").map((r) => r.tool_id))];
  const urls = new Map<number, string>();
  if (ids.length === 0) return urls;
  try {
    const { results } = await env.DB.prepare(
      `SELECT t.id AS tool_id, COALESCE(f.opt_out_url, c.opt_out_url) AS url
         FROM tools t
         LEFT JOIN tool_policy_facts f ON f.tool_id = t.id
         LEFT JOIN tool_tier_facts c ON c.tool_id = t.id AND c.tier = 'consumer_free'
        WHERE t.id IN (SELECT value FROM json_each(?))
          AND t.compliance_status = 'compliant_with_caveats'`,
    )
      .bind(JSON.stringify(ids))
      .all<{ tool_id: number; url: string | null }>();
    for (const { tool_id, url } of results) {
      // One line of plain text in an email: a real https address, with nothing that could break the line.
      if (url && /^https:\/\/[^\s<>"]+$/.test(url) && URL.canParse(url)) urls.set(tool_id, url);
    }
  } catch {
    console.warn("[alerts] opt-out links unavailable");
  }
  return urls;
}

export function formatChangeAlertText(row: PendingChangeAlertRow, baseUrl: string, optOutUrl: string | null = null): { subject: string; body: string } {
  const toolUrl = `${baseUrl}/tools/${encodeURIComponent(row.domain)}/`;
  const changesUrl = `${baseUrl}/changes/`;
  const subject = `[PolicyPeek Alert] ${row.tool_name} (${row.domain}) changed from "${verdictLabel(row.old_status)}" to "${verdictLabel(row.new_status)}"`;
  const lines = [
    `PolicyPeek Watchlist Alert — ${row.watchlist_name}`,
    "",
    `Tool: ${row.tool_name} (${row.domain})`,
    `Previous verdict: ${verdictLabel(row.old_status)}`,
    `New verdict: ${verdictLabel(row.new_status)}`,
    `Recorded at: ${row.changed_at}`,
  ];
  if (row.tool_summary) lines.push(`Summary: ${cutAtWord(row.tool_summary, 300)}`);
  const note = customerNote(row.note);
  if (note) lines.push(`Change note: ${cutAtWord(note, 300)}`);
  lines.push("");
  if (optOutUrl) lines.push(`How to opt out: ${optOutUrl}`);
  lines.push(
    `Tool report: ${toolUrl}`,
    `Public change log: ${changesUrl}`,
    "",
    "PolicyPeek extracts facts from published vendor policies and applies deterministic rules. This alert is informational and is not legal advice.",
  );
  return { subject, body: lines.join("\n") };
}

/**
 * Dispatches email and webhook change alerts for recent compliance_changelog
 * status transitions affecting paid watchlists. Idempotent via alert_deliveries and webhook_deliveries.
 */
export async function dispatchWatchlistChangeAlerts(
  env: Env,
  lookbackHours = 48,
): Promise<AlertDispatchResult> {
  const result: AlertDispatchResult = { checked: 0, emailSent: 0, slackSent: 0, webhookSent: 0, failed: 0 };
  const baseUrl = appBaseUrl(env);

  const { results } = await env.DB.prepare(
    `SELECT cl.id AS changelog_id,
            cl.tool_id,
            cl.old_status,
            cl.new_status,
            cl.note,
            cl.changed_at,
            t.domain,
            t.name AS tool_name,
            t.summary AS tool_summary,
            t.last_checked_at,
            t.source_urls,
            w.id AS watchlist_id,
            w.name AS watchlist_name,
            w.alert_email,
            w.slack_webhook_url,
            w.webhook_type,
            w.webhook_url,
            w.webhook_secret
       FROM compliance_changelog cl
       JOIN tools t ON t.id = cl.tool_id
       JOIN watchlist_items wi ON wi.domain = t.domain
       JOIN watchlists w ON w.id = wi.watchlist_id
       JOIN users u ON u.id = w.user_id
      WHERE cl.old_status IS NOT NULL
        AND ${NOT_A_REPEAT}
        AND cl.changed_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)
        AND u.subscription_status IN ('active', 'trialing')
        AND u.plan IN ('starter', 'pro')
      ORDER BY cl.id ASC`,
  )
    .bind(`-${Math.max(1, Math.floor(lookbackHours))} hours`)
    .all<PendingChangeAlertRow>();

  result.checked = results.length;

  const optOut = await optOutUrls(env, results);
  const stalled = new Set<number>();
  for (const row of results) {
    const refKey = `changelog:${row.changelog_id}`;
    const { subject, body } = formatChangeAlertText(row, baseUrl, optOut.get(row.tool_id));
    const message: WebhookMessage = {
      event: "verdict_changed",
      id: `${row.watchlist_id}:${refKey}`,
      subject,
      watchlist: { id: row.watchlist_id, name: row.watchlist_name },
      baseUrl,
      change: row,
      last_checked_at: row.last_checked_at,
      source_url: firstSourceUrl(row.source_urls),
    };
    await deliverAlert(env, row, { type: "change_alert", refKey, emailBody: body, message }, result, stalled);
  }

  return result;
}

export function previousMonthWindow(now: Date): { monthKey: string; periodStart: string; periodEnd: string } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0-indexed (0 = Jan)
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  const start = new Date(Date.UTC(prevYear, prevMonth, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const monthKey = `${prevYear}-${String(prevMonth + 1).padStart(2, "0")}`;
  return { monthKey, periodStart: start.toISOString(), periodEnd: end.toISOString() };
}

/** "No recorded change" says nothing about a tool that wasn't checked, so the summary counts the checked ones. */
const checkedSince = (t: MonitoredToolRow, monthStart: string) => t.last_checked_at !== null && t.last_checked_at.slice(0, 10) >= monthStart;

export function formatMonthlyAttestation(
  watchlistName: string,
  monthKey: string,
  tools: MonitoredToolRow[],
  changes: MonthlyChangeRow[],
  baseUrl: string,
): { subject: string; body: string; checked: number } {
  const recorded = `${changes.length} recorded verdict change${changes.length === 1 ? "" : "s"}`;
  const subject = `[PolicyPeek] Monthly Verdict-Change Summary: ${watchlistName} (${recorded} in ${monthKey})`;

  const monthStart = `${monthKey}-01`;
  const checked = tools.filter((t) => checkedSince(t, monthStart)).length;

  const lines = [
    `PolicyPeek Monthly Verdict-Change Summary (${monthKey})`,
    `Watchlist: ${watchlistName}`,
    `Monitored tools: ${tools.length}`,
    `Checked since ${monthStart}: ${checked} of ${tools.length}`,
    changes.length === 0
      ? `Result: no verdict changes were recorded for your monitored tools in ${monthKey}.`
      : `Result: ${recorded} in ${monthKey}:`,
    "",
  ];

  if (changes.length > 0) {
    for (const c of changes) {
      lines.push(`- ${c.tool_name} (${c.domain}): from "${verdictLabel(c.old_status)}" to "${verdictLabel(c.new_status)}" (${c.changed_at.slice(0, 10)})`);
    }
    lines.push("");
  }

  lines.push("Your tools, with the date each was last checked:");
  for (const t of tools) {
    const label = t.tool_name ? `${t.tool_name} (${t.domain})` : t.domain;
    const status = t.compliance_status ? verdictLabel(t.compliance_status) : "Not in the catalog yet";
    const checkedText = !t.last_checked_at
      ? "no check on record"
      : `last checked ${t.last_checked_at.slice(0, 10)}${checkedSince(t, monthStart) ? "" : `, not since ${monthStart}`}`;
    lines.push(`- ${label}: ${status} (${checkedText})`);
  }

  lines.push(
    "",
    `Manage your watchlist & billing: ${baseUrl}/pricing/`,
    `Public change history: ${baseUrl}/changes/`,
    "",
    `Generated UTC: ${new Date().toISOString()}`,
    "Note: this lists the verdict changes PolicyPeek recorded. A policy may have changed since a tool was last checked. It is not legal advice or proof of compliance.",
  );

  return { subject, body: lines.join("\n"), checked };
}

/**
 * Sends the Monthly Verdict-Change Summary by email and webhook for the completed previous calendar month to all active paid
 * watchlists with at least one monitored tool. Idempotent per (watchlist, month, channel).
 * "monthly_all_clear" is the stored alert type from before the rename: changing it
 * needs a migration, and would let an already-sent month go out twice.
 */
export async function sendMonthlyAllClearAttestations(
  env: Env,
  now = new Date(),
): Promise<MonthlyAttestationResult> {
  const { monthKey, periodStart, periodEnd } = previousMonthWindow(now);
  const refKey = `month:${monthKey}`;
  const baseUrl = appBaseUrl(env);
  const result: MonthlyAttestationResult = {
    monthKey,
    watchlistsProcessed: 0,
    emailSent: 0,
    slackSent: 0,
    webhookSent: 0,
    failed: 0,
  };

  const { results: watchlists } = await env.DB.prepare(
    `SELECT w.id AS watchlist_id,
            w.name AS watchlist_name,
            w.alert_email,
            w.slack_webhook_url,
            w.webhook_type,
            w.webhook_url,
            w.webhook_secret,
            u.plan
       FROM watchlists w
       JOIN users u ON u.id = w.user_id
      WHERE u.subscription_status IN ('active', 'trialing')
        AND u.plan IN ('starter', 'pro')
        AND EXISTS (SELECT 1 FROM watchlist_items wi WHERE wi.watchlist_id = w.id)
      ORDER BY w.id ASC`,
  ).all<ActiveWatchlistRow>();

  const stalled = new Set<number>();
  for (const wl of watchlists) {
    result.watchlistsProcessed += 1;

    const { results: tools } = await env.DB.prepare(
      `SELECT wi.domain,
              t.name AS tool_name,
              t.compliance_status,
              t.last_checked_at,
              t.source_urls
         FROM watchlist_items wi
         LEFT JOIN tools t ON t.domain = wi.domain
        WHERE wi.watchlist_id = ?
        ORDER BY wi.domain ASC`,
    )
      .bind(wl.watchlist_id)
      .all<MonitoredToolRow>();

    const { results: changes } = await env.DB.prepare(
      `SELECT t.domain,
              t.name AS tool_name,
              cl.old_status,
              cl.new_status,
              cl.changed_at
         FROM compliance_changelog cl
         JOIN tools t ON t.id = cl.tool_id
         JOIN watchlist_items wi ON wi.domain = t.domain
        WHERE wi.watchlist_id = ?
          AND cl.old_status IS NOT NULL
          AND ${NOT_A_REPEAT}
          AND cl.changed_at >= ?
          AND cl.changed_at < ?
        ORDER BY cl.changed_at ASC`,
    )
      .bind(wl.watchlist_id, periodStart, periodEnd)
      .all<MonthlyChangeRow>();

    const { subject, body, checked } = formatMonthlyAttestation(wl.watchlist_name, monthKey, tools, changes, baseUrl);
    const message: WebhookMessage = {
      event: "monthly_summary",
      id: `${wl.watchlist_id}:${refKey}`,
      subject,
      watchlist: { id: wl.watchlist_id, name: wl.watchlist_name },
      baseUrl,
      month: monthKey,
      checked,
      tools: tools.map(({ source_urls, ...t }) => ({ ...t, source_url: firstSourceUrl(source_urls) })),
      changes,
    };
    await deliverAlert(env, wl, { type: "monthly_all_clear", refKey, emailBody: body, message }, result, stalled);
  }

  return result;
}
