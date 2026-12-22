// Policy watcher Worker. Cron (production block only) enqueues one message per
// host; the queue consumer (max_concurrency 6, batch 1) processes that host
// sequentially. Manual run: POST /admin/run with X-Admin-Token (constant-time
// check, Worker-only secret WATCHER_ADMIN_TOKEN).
// Failure alerts (alert.ts): a cron run that throws, has a failed target, or
// checks zero targets sends one plain-text email via the ALERT_EMAIL
// send_email binding to the ALERT_EMAIL_TO secret; so does a cron start with
// no successful run in the last 26 h. Nothing is sent when the run succeeded.
// After each host, any change detected in this run gets the Task 3 verdict
// step (two independent model calls + gate) -> proposed_publishes/change_log
// or elliot_queue, all in this Worker's own DB. Without ANTHROPIC_API_KEY,
// changes are queued for Elliot with reason no_model_configured (no calls).
import { evaluatePendingChanges, type VerdictModels } from "./evaluatePending";
import { anthropicClient, geminiClient, GEMINI_VERDICT_MODEL } from "./model";
import { alertIfRunFinished, errorText, sendAlert, staleRunText, type AlertEnv } from "./alert";
import { defaultDeps, finishRun, groupByHost, processHost, TARGET_COLUMNS, type Deps, type Target, type WatchEnv } from "./watch";

export interface Env extends WatchEnv, AlertEnv {
  WATCH_QUEUE: Queue<HostJob>;
  WATCHER_ADMIN_TOKEN?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
}

// wrangler.jsonc consumers: max_retries 1, so a message gets 2 attempts in total.
export const MAX_ATTEMPTS = 2;

export function modelsFromEnv(env: Env): VerdictModels | null {
  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || GEMINI_VERDICT_MODEL;
    // Two separate clients/calls; the second never sees the first's output (verdict.ts).
    return {
      first: geminiClient(env.GEMINI_API_KEY, fetch, model),
      second: geminiClient(env.GEMINI_API_KEY, fetch, model),
    };
  }
  if (!env.ANTHROPIC_API_KEY) return null;
  // Two separate clients/calls; the second never sees the first's output (verdict.ts).
  return { first: anthropicClient(env.ANTHROPIC_API_KEY), second: anthropicClient(env.ANTHROPIC_API_KEY) };
}
export interface HostJob { run_id: string; host: string; targets: Target[]; last?: boolean }

async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = (await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))])).map((d) => new Uint8Array(d));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function enqueueRun(env: Env, now = new Date(), source: "cron" | "manual" = "manual"): Promise<{ run_id: string; hosts: number; targets: number }> {
  const run_id = `run-${now.toISOString().replace(/[:.]/g, "-")}`;
  const targets = (await env.DB.prepare(`SELECT ${TARGET_COLUMNS} FROM watch_targets WHERE active = 1 ORDER BY id`).all<Target>()).results;
  await env.DB.prepare("INSERT INTO runs (run_id, started_at, targets, source) VALUES (?, ?, ?, ?)").bind(run_id, now.toISOString(), targets.length, source).run();
  // Retention: change records and per-run results kept 24 months.
  const cut = new Date(now.getTime() - 730 * 86_400_000).toISOString();
  await env.DB.batch([env.DB.prepare("DELETE FROM changes WHERE detected_at < ?").bind(cut), env.DB.prepare("DELETE FROM results WHERE checked_at < ?").bind(cut)]);
  const jobs = [...groupByHost(targets)].map(([host, ts]) => ({ body: { run_id, host, targets: ts } }));
  for (let i = 0; i < jobs.length; i += 100) await env.WATCH_QUEUE.sendBatch(jobs.slice(i, i + 100));
  return { run_id, hosts: jobs.length, targets: targets.length };
}

// Cron entry point. Staleness check first (never blocks the run), then enqueue.
export async function runScheduled(env: Env, now = new Date()): Promise<void> {
  try {
    const stale = await staleRunText(env, now);
    if (stale) await sendAlert(env, stale);
  } catch (e) {
    console.warn(JSON.stringify({ event: "stale_check_failed", error: errorText(e).slice(0, 120) }));
  }
  let r: { run_id: string; hosts: number; targets: number };
  try {
    r = await enqueueRun(env, now, "cron");
  } catch (e) {
    console.warn(JSON.stringify({ event: "enqueue_failed" }));
    await sendAlert(env, [`PolicyPeek watcher: run threw before any target was checked`, "", `Run time: ${now.toISOString()}`, `Error: ${errorText(e)}`, "Targets checked: 0"].join("\n"));
    return;
  }
  console.log(JSON.stringify({ event: "enqueued", ...r }));
  // Zero targets means no queue messages, so nothing else would check this run.
  if (r.targets === 0) await alertIfRunFinished(env, r.run_id);
}

// One queue message = one host. On the last attempt a throw is recorded (each
// target without a result gets status failed with the error, plus the error on
// the run row) so the run still finishes and the failure email names it.
export async function handleHostMessage(env: Env, m: Message<HostJob>, deps: Deps = defaultDeps): Promise<void> {
  const { run_id, targets } = m.body;
  try {
    await processHost(env, run_id, targets, deps);
    await evaluatePendingChanges(env, run_id, targets, modelsFromEnv(env), deps.now());
  } catch (e) {
    if (m.attempts < MAX_ATTEMPTS) {
      m.retry();
      return;
    }
    const err = errorText(e);
    console.warn(JSON.stringify({ event: "host_failed", run_id, host: m.body.host, error: err.slice(0, 120) }));
    const at = deps.now().toISOString();
    await env.DB.batch([
      env.DB.prepare("UPDATE runs SET errors = COALESCE(errors || char(10), '') || ? WHERE run_id = ?").bind(`${m.body.host}: ${err}`, run_id),
      ...targets.map((t) => env.DB.prepare("INSERT INTO results (run_id, tool_slug, policy_url, status, reason, checked_at) VALUES (?, ?, ?, 'failed', ?, ?) ON CONFLICT (run_id, tool_slug, policy_url) DO NOTHING").bind(run_id, t.tool_slug, t.policy_url, `worker_error: ${err}`, at)),
    ]);
  }
  // Refresh the daily report after each host (cheap; last writer wins). A
  // failed report write (R2 down) is recorded on the run, and never stops the
  // failure email below.
  try {
    await finishRun(env, run_id, deps.now());
  } catch (e) {
    const err = errorText(e);
    console.warn(JSON.stringify({ event: "report_failed", run_id, error: err.slice(0, 120) }));
    await env.DB.prepare("UPDATE runs SET finished_at = ?, errors = COALESCE(errors || char(10), '') || ? WHERE run_id = ?").bind(deps.now().toISOString(), `report: ${err}`, run_id).run();
  }
  await alertIfRunFinished(env, run_id);
  m.ack();
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method !== "POST" || url.pathname !== "/admin/run") return new Response("Not found", { status: 404 });
    const tok = req.headers.get("X-Admin-Token");
    if (!env.WATCHER_ADMIN_TOKEN || env.WATCHER_ADMIN_TOKEN.length < 32 || !tok || !(await timingSafeEqual(tok, env.WATCHER_ADMIN_TOKEN))) return new Response("Unauthorized", { status: 401 });
    return Response.json(await enqueueRun(env, new Date(), "manual"));
  },
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduled(env, new Date()));
  },
  async queue(batch: MessageBatch<HostJob>, env: Env): Promise<void> {
    for (const m of batch.messages) await handleHostMessage(env, m);
  },
} satisfies ExportedHandler<Env, HostJob>;
