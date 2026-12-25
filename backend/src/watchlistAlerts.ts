import type { Env } from "./index";
import { cleanText } from "./textUtil";
import { VERDICT_LABELS, verdictLabel } from "./verdictLabels";
import { validateSlackWebhookUrl } from "./watchlist";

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

interface PendingChangeAlertRow {
  changelog_id: number;
  old_status: string;
  new_status: string;
  note: string | null;
  changed_at: string;
  domain: string;
  tool_name: string;
  tool_summary: string | null;
  watchlist_id: number;
  watchlist_name: string;
  alert_email: string | null;
  slack_webhook_url: string | null;
}

interface ActiveWatchlistRow {
  watchlist_id: number;
  watchlist_name: string;
  alert_email: string | null;
  slack_webhook_url: string | null;
  plan: string;
}

interface MonitoredToolRow {
  domain: string;
  tool_name: string | null;
  compliance_status: string | null;
  last_checked_at: string | null;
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
  failed: number;
}

export interface MonthlyAttestationResult {
  monthKey: string;
  watchlistsProcessed: number;
  emailSent: number;
  slackSent: number;
  failed: number;
}

function appBaseUrl(env: Env): string {
  return (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, "");
}

async function claimDeliverySlot(
  env: Env,
  watchlistId: number,
  alertType: "change_alert" | "monthly_all_clear",
  refKey: string,
  channel: "email" | "slack",
): Promise<boolean> {
  // Atomically claim a new slot BEFORE outbound fetch() so concurrent runs
  // cannot double-send. Uses schema-valid status 'sent' with 'in_progress'
  // error_note until finalizeDelivery() records the final outcome.
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO alert_deliveries (watchlist_id, alert_type, ref_key, channel, status, error_note, sent_at)
     VALUES (?, ?, ?, ?, 'sent', 'in_progress', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
  )
    .bind(watchlistId, alertType, refKey, channel)
    .run();
  if ((inserted.meta?.changes ?? 0) === 1) return true;

  // Atomically reclaim a previously failed delivery for retry.
  const reclaimed = await env.DB.prepare(
    `UPDATE alert_deliveries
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
  alertType: "change_alert" | "monthly_all_clear",
  refKey: string,
  channel: "email" | "slack",
  status: "sent" | "failed",
  errorNote: string | null = null,
): Promise<void> {
  const safeError = errorNote ? cleanText(errorNote, 400) : null;
  await env.DB.prepare(
    `UPDATE alert_deliveries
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

async function sendSlackMessage(
  webhookUrl: string,
  text: string,
): Promise<{ ok: boolean; error?: string }> {
  const validUrl = validateSlackWebhookUrl(webhookUrl);
  if (!validUrl) {
    return { ok: false, error: "Blocked non-Slack webhook URL" };
  }
  try {
    const res = await fetch(validUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      redirect: "error",
    });
    if (!res.ok) return { ok: false, error: `Slack HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Slack fetch error" };
  }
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

export function formatChangeAlertText(row: PendingChangeAlertRow, baseUrl: string): { subject: string; body: string } {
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
  if (row.tool_summary) lines.push(`Summary: ${cleanText(row.tool_summary, 300)}`);
  const note = customerNote(row.note);
  if (note) lines.push(`Change note: ${cleanText(note, 300)}`);
  lines.push(
    "",
    `Tool report: ${toolUrl}`,
    `Public change log: ${changesUrl}`,
    "",
    "PolicyPeek extracts facts from published vendor policies and applies deterministic rules. This alert is informational and is not legal advice.",
  );
  return { subject, body: lines.join("\n") };
}

/**
 * Dispatches Email and Slack change alerts for recent compliance_changelog
 * status transitions affecting paid watchlists. Idempotent via alert_deliveries.
 */
export async function dispatchWatchlistChangeAlerts(
  env: Env,
  lookbackHours = 48,
): Promise<AlertDispatchResult> {
  const result: AlertDispatchResult = { checked: 0, emailSent: 0, slackSent: 0, failed: 0 };
  const baseUrl = appBaseUrl(env);

  const { results } = await env.DB.prepare(
    `SELECT cl.id AS changelog_id,
            cl.old_status,
            cl.new_status,
            cl.note,
            cl.changed_at,
            t.domain,
            t.name AS tool_name,
            t.summary AS tool_summary,
            w.id AS watchlist_id,
            w.name AS watchlist_name,
            w.alert_email,
            w.slack_webhook_url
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

  for (const row of results) {
    const refKey = `changelog:${row.changelog_id}`;
    const { subject, body } = formatChangeAlertText(row, baseUrl);

    if (row.alert_email && env.RESEND_API_KEY) {
      if (await claimDeliverySlot(env, row.watchlist_id, "change_alert", refKey, "email")) {
        const res = await sendResendEmail(env, row.alert_email, subject, body);
        if (res.ok) {
          await finalizeDelivery(env, row.watchlist_id, "change_alert", refKey, "email", "sent");
          result.emailSent += 1;
        } else {
          await finalizeDelivery(env, row.watchlist_id, "change_alert", refKey, "email", "failed", res.error ?? null);
          result.failed += 1;
        }
      }
    }

    const slackUrl = validateSlackWebhookUrl(row.slack_webhook_url);
    if (slackUrl) {
      if (await claimDeliverySlot(env, row.watchlist_id, "change_alert", refKey, "slack")) {
        const slackText = `*${subject}*\nWatchlist: ${row.watchlist_name}\n${baseUrl}/tools/${encodeURIComponent(row.domain)}/`;
        const res = await sendSlackMessage(slackUrl, slackText);
        if (res.ok) {
          await finalizeDelivery(env, row.watchlist_id, "change_alert", refKey, "slack", "sent");
          result.slackSent += 1;
        } else {
          await finalizeDelivery(env, row.watchlist_id, "change_alert", refKey, "slack", "failed", res.error ?? null);
          result.failed += 1;
        }
      }
    }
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

export function formatMonthlyAttestation(
  watchlistName: string,
  monthKey: string,
  tools: MonitoredToolRow[],
  changes: MonthlyChangeRow[],
  baseUrl: string,
): { subject: string; body: string } {
  const recorded = `${changes.length} recorded verdict change${changes.length === 1 ? "" : "s"}`;
  const subject = `[PolicyPeek] Monthly Verdict-Change Summary: ${watchlistName} (${recorded} in ${monthKey})`;

  // "No recorded change" says nothing about a tool that wasn't checked, so the
  // email counts the checked tools and marks the others.
  const monthStart = `${monthKey}-01`;
  const checkedSince = (t: MonitoredToolRow) => t.last_checked_at !== null && t.last_checked_at.slice(0, 10) >= monthStart;

  const lines = [
    `PolicyPeek Monthly Verdict-Change Summary (${monthKey})`,
    `Watchlist: ${watchlistName}`,
    `Monitored tools: ${tools.length}`,
    `Checked since ${monthStart}: ${tools.filter(checkedSince).length} of ${tools.length}`,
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
    const checked = !t.last_checked_at
      ? "no check on record"
      : `last checked ${t.last_checked_at.slice(0, 10)}${checkedSince(t) ? "" : `, not since ${monthStart}`}`;
    lines.push(`- ${label}: ${status} (${checked})`);
  }

  lines.push(
    "",
    `Manage your watchlist & billing: ${baseUrl}/pricing/`,
    `Public change history: ${baseUrl}/changes/`,
    "",
    `Generated UTC: ${new Date().toISOString()}`,
    "Note: this lists the verdict changes PolicyPeek recorded. A policy may have changed since a tool was last checked. It is not legal advice or proof of compliance.",
  );

  return { subject, body: lines.join("\n") };
}

/**
 * Sends the Monthly Verdict-Change Summary by email and Slack for the completed previous calendar month to all active paid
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
    failed: 0,
  };

  const { results: watchlists } = await env.DB.prepare(
    `SELECT w.id AS watchlist_id,
            w.name AS watchlist_name,
            w.alert_email,
            w.slack_webhook_url,
            u.plan
       FROM watchlists w
       JOIN users u ON u.id = w.user_id
      WHERE u.subscription_status IN ('active', 'trialing')
        AND u.plan IN ('starter', 'pro')
        AND EXISTS (SELECT 1 FROM watchlist_items wi WHERE wi.watchlist_id = w.id)
      ORDER BY w.id ASC`,
  ).all<ActiveWatchlistRow>();

  for (const wl of watchlists) {
    result.watchlistsProcessed += 1;

    const { results: tools } = await env.DB.prepare(
      `SELECT wi.domain,
              t.name AS tool_name,
              t.compliance_status,
              t.last_checked_at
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

    const { subject, body } = formatMonthlyAttestation(wl.watchlist_name, monthKey, tools, changes, baseUrl);

    if (wl.alert_email && env.RESEND_API_KEY) {
      if (await claimDeliverySlot(env, wl.watchlist_id, "monthly_all_clear", refKey, "email")) {
        const res = await sendResendEmail(env, wl.alert_email, subject, body);
        if (res.ok) {
          await finalizeDelivery(env, wl.watchlist_id, "monthly_all_clear", refKey, "email", "sent");
          result.emailSent += 1;
        } else {
          await finalizeDelivery(env, wl.watchlist_id, "monthly_all_clear", refKey, "email", "failed", res.error ?? null);
          result.failed += 1;
        }
      }
    }

    const slackUrl = validateSlackWebhookUrl(wl.slack_webhook_url);
    if (slackUrl) {
      if (await claimDeliverySlot(env, wl.watchlist_id, "monthly_all_clear", refKey, "slack")) {
        const slackText = `*${subject}*\nMonitored tools: ${tools.length}\n${baseUrl}/changes/`;
        const res = await sendSlackMessage(slackUrl, slackText);
        if (res.ok) {
          await finalizeDelivery(env, wl.watchlist_id, "monthly_all_clear", refKey, "slack", "sent");
          result.slackSent += 1;
        } else {
          await finalizeDelivery(env, wl.watchlist_id, "monthly_all_clear", refKey, "slack", "failed", res.error ?? null);
          result.failed += 1;
        }
      }
    }
  }

  return result;
}
