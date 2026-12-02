// Failure alerts for the nightly watcher run. One short plain-text email to
// Elliot when a cron run throws, when any target fails to fetch or save, when
// zero targets were checked, or when no successful run has been recorded in
// the last 26 hours. No email when everything succeeded. Email only, never
// Telegram.
//
// Sent through the Cloudflare send_email binding ALERT_EMAIL. The destination
// comes from the ALERT_EMAIL_TO secret, never from code. With either one unset,
// sending is a logged no-op so the watcher runs exactly as before. Never
// throws: an alert failing must not fail the run that raised it. Logs never
// include the destination or the message body.

export interface AlertEnv { DB: D1Database; ALERT_EMAIL?: SendEmail; ALERT_EMAIL_TO?: string }

// Same sender the backend's alerts and outreach already use (allowed on the binding).
export const ALERT_FROM_EMAIL = "privacy@mail.getpolicypeek.com";
export const ALERT_FROM_NAME = "PolicyPeek watcher";
export const ALERT_TIMEOUT_MS = 5_000;
export const STALE_AFTER_MS = 26 * 3_600_000;
export const MAX_LISTED = 20;
const MAX_TEXT = 3_500;

const oneLine = (s: string, max: number) => s.replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

export function errorText(e: unknown): string {
  const err = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  return oneLine(err, 300) || "unknown error";
}

export async function sendAlert(env: AlertEnv, text: string): Promise<boolean> {
  const to = env.ALERT_EMAIL_TO?.trim();
  if (!env.ALERT_EMAIL || !to || !/^[^\s@]+@[^\s@]+$/.test(to)) {
    console.warn(JSON.stringify({ event: "alert_not_sent", reason: "ALERT_EMAIL binding or ALERT_EMAIL_TO not configured" }));
    return false;
  }
  const body = text.slice(0, MAX_TEXT);
  const subject = oneLine(body.split("\n")[0] ?? "", 200) || "PolicyPeek watcher alert";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      env.ALERT_EMAIL.send({ from: { email: ALERT_FROM_EMAIL, name: ALERT_FROM_NAME }, to, subject, text: body } as unknown as EmailMessageBuilder),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), ALERT_TIMEOUT_MS); }),
    ]);
    console.log(JSON.stringify({ event: "alert_sent" }));
    return true;
  } catch {
    console.warn(JSON.stringify({ event: "alert_send_failed" }));
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface RunRow { run_id: string; started_at: string; finished_at: string | null; targets: number; source: string | null; errors: string | null; alert_sent_at: string | null }

function listLines(items: string[]): string[] {
  const shown = items.slice(0, MAX_LISTED).map((i) => `- ${i}`);
  return items.length > MAX_LISTED ? [...shown, `- ...and ${items.length - MAX_LISTED} more`] : shown;
}

/** Plain-text body for a finished run, or null when it fully succeeded. */
export function runAlertText(run: RunRow, checked: number, failed: { tool_slug: string; policy_url: string; reason: string | null }[]): string | null {
  const errors = [...new Set((run.errors ?? "").split("\n").map((l) => l.trim()).filter(Boolean))];
  if (run.targets > 0 && checked > 0 && !failed.length && !errors.length) return null;
  const what = [
    errors.length ? "run threw" : "",
    failed.length ? `${failed.length} target${failed.length === 1 ? "" : "s"} failed` : "",
    run.targets === 0 || checked === 0 ? "zero targets checked" : "",
  ].filter(Boolean).join(", ");
  return [
    `PolicyPeek watcher: ${what} (${run.run_id})`,
    "",
    `Run: ${run.run_id}`,
    `Started: ${run.started_at}`,
    `Finished: ${run.finished_at ?? "not recorded"}`,
    `Targets checked: ${checked} of ${run.targets}`,
    ...(errors.length ? ["", "Errors:", ...listLines(errors)] : []),
    ...(failed.length ? ["", "Failed targets:", ...listLines(failed.map((f) => `${f.tool_slug} (${f.policy_url}): ${f.reason ?? "no reason recorded"}`))] : []),
    "",
    "Details: R2 reports/<date>/changed-tools.md and the results table in policypeek-watcher.",
  ].join("\n");
}

/**
 * Called after each host finishes (and after a host's last attempt throws).
 * When every target in a cron run has a result, sends the failure email once,
 * or nothing if the run fully succeeded. Returns true if an email was sent.
 */
export async function alertIfRunFinished(env: AlertEnv, runId: string): Promise<boolean> {
  try {
    const run = await env.DB.prepare("SELECT run_id, started_at, finished_at, targets, source, errors, alert_sent_at FROM runs WHERE run_id = ?").bind(runId).first<RunRow>();
    if (!run || run.source !== "cron" || run.alert_sent_at) return false;
    const checked = (await env.DB.prepare("SELECT COUNT(*) AS n FROM results WHERE run_id = ?").bind(runId).first<{ n: number }>())?.n ?? 0;
    if (checked < run.targets) return false; // other hosts still running
    const failed = (await env.DB.prepare("SELECT tool_slug, policy_url, reason FROM results WHERE run_id = ? AND status = 'failed' ORDER BY tool_slug, policy_url").bind(runId).all<{ tool_slug: string; policy_url: string; reason: string | null }>()).results;
    const text = runAlertText(run, checked, failed);
    if (!text) return false;
    return claimAndSend(env, runId, text);
  } catch (e) {
    console.warn(JSON.stringify({ event: "alert_check_failed", run_id: runId, error: errorText(e).slice(0, 120) }));
    return false;
  }
}

/** Marks the run alerted (atomically, so two finishing hosts can't both send), then sends. */
export async function claimAndSend(env: AlertEnv, runId: string, text: string): Promise<boolean> {
  const claim = await env.DB.prepare("UPDATE runs SET alert_sent_at = ? WHERE run_id = ? AND alert_sent_at IS NULL").bind(new Date().toISOString(), runId).run();
  if (!claim.meta?.changes) return false;
  const sent = await sendAlert(env, text);
  if (!sent) await env.DB.prepare("UPDATE runs SET alert_sent_at = NULL WHERE run_id = ?").bind(runId).run();
  return sent;
}

/**
 * Start-of-run check. A successful run = every target got a result, at least
 * one target, and nothing threw. (Individual target failures are already
 * emailed for their own run, so they don't make the watcher look dead here.)
 * Returns the email text if none finished in the last 26 hours, else null.
 */
export async function staleRunText(env: AlertEnv, now: Date): Promise<string | null> {
  const okSql = "r.targets > 0 AND r.errors IS NULL AND r.finished_at IS NOT NULL AND (SELECT COUNT(*) FROM results x WHERE x.run_id = r.run_id) >= r.targets";
  const cutoff = new Date(now.getTime() - STALE_AFTER_MS).toISOString();
  const recent = await env.DB.prepare(`SELECT r.run_id FROM runs r WHERE ${okSql} AND r.finished_at >= ? LIMIT 1`).bind(cutoff).first();
  if (recent) return null;
  const lastOk = await env.DB.prepare(`SELECT r.run_id, r.finished_at FROM runs r WHERE ${okSql} ORDER BY r.finished_at DESC LIMIT 1`).first<{ run_id: string; finished_at: string }>();
  const latest = await env.DB.prepare("SELECT r.run_id, r.started_at, r.finished_at, r.targets, r.errors, (SELECT COUNT(*) FROM results x WHERE x.run_id = r.run_id) AS checked FROM runs r ORDER BY r.started_at DESC LIMIT 1").first<{ run_id: string; started_at: string; finished_at: string | null; targets: number; errors: string | null; checked: number }>();
  return [
    "PolicyPeek watcher: no successful run in the last 26 hours",
    "",
    `Checked at: ${now.toISOString()}`,
    `Last successful run: ${lastOk ? `${lastOk.run_id} (finished ${lastOk.finished_at})` : "none on record"}`,
    latest
      ? `Most recent run: ${latest.run_id}, started ${latest.started_at}, finished ${latest.finished_at ?? "not recorded"}, ${latest.checked} of ${latest.targets} targets checked${latest.errors ? `, errors: ${oneLine(latest.errors, 300)}` : ""}`
      : "Most recent run: none on record",
  ].join("\n");
}
