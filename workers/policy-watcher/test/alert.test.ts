import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDb, makeR2 } from "../../test-utils/d1shim";
import { handleHostMessage, runScheduled, type HostJob } from "../src/index";
import { alertIfRunFinished, sendAlert, staleRunText } from "../src/alert";
import type { Deps, Target } from "../src/watch";

const mig = (f: string) => new URL(`../migrations/${f}`, import.meta.url).pathname;
const MIGS = ["0001_watcher.sql", "0002_gate_and_queue.sql", "0003_exact_hosts_idempotency_verdicts.sql", "0004_public_change_history.sql", "0005_snapshot_raw_copy.sql", "0006_run_alerts.sql"].map(mig);
const POLICY = "<html><body><main><h1>Privacy Policy</h1>" + "<p>Section text that is long enough to count as real content for the thin-content check.</p>".repeat(4) + "</main></body></html>";
const NOW = new Date("2026-12-03T02:00:00Z");

let env: any, deps: Deps, pageStatus: Record<string, number>;
beforeEach(() => {
  const db = makeDb(...MIGS);
  env = { DB: db.d1, raw: db.raw, SNAPSHOTS: makeR2(), WATCH_QUEUE: { sendBatch: vi.fn(async () => {}) }, ALERT_EMAIL: { send: vi.fn(async () => ({})) }, ALERT_EMAIL_TO: "alerts@example.invalid" };
  pageStatus = {};
  deps = {
    fetch: vi.fn(async (url: string) => {
      const u = new URL(url);
      if (u.pathname === "/robots.txt") return { status: 404, bytes: new Uint8Array(), finalUrl: url, contentType: "text/plain", truncated: false };
      const status = pageStatus[u.hostname] ?? 200;
      return { status, bytes: new TextEncoder().encode(status === 200 ? POLICY : "err"), finalUrl: url, contentType: "text/html", truncated: false };
    }) as any,
    sleep: async () => {},
    now: () => NOW,
  };
});

function addTarget(slug: string) {
  env.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host, active) VALUES (?, ?, ?, 1)").run(slug, `https://${slug}/privacy`, slug);
}
// A successful run yesterday, so the start-of-run staleness check stays quiet.
function seedYesterdayOk() {
  env.raw.prepare("INSERT INTO runs (run_id, started_at, finished_at, targets, source) VALUES ('run-y', '2026-12-02T02:00:00.000Z', '2026-12-02T02:10:00.000Z', 1, 'cron')").run();
  env.raw.prepare("INSERT INTO results (run_id, tool_slug, policy_url, status, checked_at) VALUES ('run-y', 'y.example', 'https://y.example/privacy', 'ok_unchanged', '2026-12-02T02:05:00.000Z')").run();
}
async function startCronRun(): Promise<{ run_id: string; jobs: HostJob[] }> {
  seedYesterdayOk();
  await runScheduled(env, NOW);
  const jobs = (env.WATCH_QUEUE.sendBatch.mock.calls.flatMap((c: any[]) => c[0]) as { body: HostJob }[]).map((j) => j.body);
  const run_id = env.raw.prepare("SELECT run_id FROM runs ORDER BY started_at DESC LIMIT 1").get().run_id;
  return { run_id, jobs };
}
const msg = (body: HostJob, attempts = 1) => ({ body, attempts, id: "m", timestamp: NOW, ack: vi.fn(), retry: vi.fn() }) as any;
const sent = () => env.ALERT_EMAIL.send.mock.calls.map((c: any[]) => c[0]);

describe("failure alerts", () => {
  it("all targets succeed -> no email, and the next day's staleness check stays quiet", async () => {
    addTarget("a.example");
    addTarget("b.example");
    const { jobs } = await startCronRun();
    expect(jobs).toHaveLength(2);
    for (const j of jobs) await handleHostMessage(env, msg(j), deps);
    expect(env.ALERT_EMAIL.send).not.toHaveBeenCalled();
    expect(await staleRunText(env, new Date(NOW.getTime() + 24 * 3_600_000))).toBeNull();
  });

  it("partial target failure -> one email naming the failed target and error, sent once the whole run finished", async () => {
    addTarget("a.example");
    addTarget("b.example");
    pageStatus["b.example"] = 500;
    const { run_id, jobs } = await startCronRun();
    const [ja, jb] = [jobs.find((j) => j.host === "a.example")!, jobs.find((j) => j.host === "b.example")!];
    await handleHostMessage(env, msg(jb), deps);
    expect(env.ALERT_EMAIL.send).not.toHaveBeenCalled(); // a.example not checked yet
    await handleHostMessage(env, msg(ja), deps);
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
    const m = sent()[0];
    expect(m.to).toBe("alerts@example.invalid");
    expect(m.subject).toContain("1 target failed");
    expect(m.text).toContain(`Run: ${run_id}`);
    expect(m.text).toContain("Started: 2026-12-03T02:00:00.000Z");
    expect(m.text).toContain("b.example (https://b.example/privacy): http_500");
    expect(m.text).not.toContain("a.example (");
    expect(typeof m.text).toBe("string");
    expect(m.html).toBeUndefined();
    // A late duplicate check never sends a second email.
    expect(await alertIfRunFinished(env, run_id)).toBe(false);
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
  });

  it("run error (save throws) -> retried first, then one email with target names and the error message", async () => {
    addTarget("a.example");
    const { run_id, jobs } = await startCronRun();
    env.SNAPSHOTS.put = vi.fn(async () => { throw new Error("R2 put failed: internal error"); });
    const first = msg(jobs[0], 1);
    await handleHostMessage(env, first, deps);
    expect(first.retry).toHaveBeenCalled();
    expect(env.ALERT_EMAIL.send).not.toHaveBeenCalled();
    const last = msg(jobs[0], 2);
    await handleHostMessage(env, last, deps);
    expect(last.ack).toHaveBeenCalled();
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
    const m = sent()[0];
    expect(m.subject).toContain("run threw");
    expect(m.text).toContain(`Run: ${run_id}`);
    expect(m.text).toContain("a.example: Error: R2 put failed: internal error");
    expect(m.text).toContain("report: Error: R2 put failed: internal error"); // the daily report couldn't be saved either
    expect(m.text).toContain("a.example (https://a.example/privacy): worker_error: Error: R2 put failed: internal error");
    // A run that threw is not a successful run.
    expect(await staleRunText(env, new Date(NOW.getTime() + 25 * 3_600_000))).toContain("no successful run in the last 26 hours");
  });

  it("run error before any target (enqueue throws) -> email with the error and run time", async () => {
    const prepare = env.DB.prepare;
    seedYesterdayOk();
    env.DB.prepare = (sql: string) => (sql.includes("FROM watch_targets") ? { all: async () => { throw new Error("D1_ERROR: no such table"); } } : prepare(sql));
    await runScheduled(env, NOW);
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
    const err = sent()[0].text;
    expect(sent()[0].subject).toContain("run threw before any target was checked");
    expect(err).toContain("Run time: 2026-12-03T02:00:00.000Z");
    expect(err).toContain("Error: Error: D1_ERROR: no such table");
  });

  it("zero targets checked -> email", async () => {
    await startCronRun();
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
    expect(sent()[0].text).toContain("zero targets checked");
    expect(sent()[0].text).toContain("Targets checked: 0 of 0");
  });

  it("no successful run in 26 h -> email at the start of the run; a recent success -> none", async () => {
    addTarget("a.example");
    env.raw.prepare("INSERT INTO runs (run_id, started_at, finished_at, targets, source) VALUES ('run-old', '2026-12-01T02:00:00.000Z', '2026-12-01T02:10:00.000Z', 1, 'cron')").run();
    env.raw.prepare("INSERT INTO results (run_id, tool_slug, policy_url, status, checked_at) VALUES ('run-old', 'a.example', 'https://a.example/privacy', 'ok_unchanged', '2026-12-01T02:05:00.000Z')").run();
    await runScheduled(env, NOW);
    expect(env.ALERT_EMAIL.send).toHaveBeenCalledTimes(1);
    expect(sent()[0].text).toContain("Last successful run: run-old (finished 2026-12-01T02:10:00.000Z)");
    env.ALERT_EMAIL.send.mockClear();
    expect(await staleRunText(env, new Date("2026-12-02T03:00:00Z"))).toBeNull(); // run-old is 25 h old then
  });

  it("manual runs never email on completion; no destination configured -> nothing sent", async () => {
    addTarget("a.example");
    pageStatus["a.example"] = 500;
    env.raw.prepare("INSERT INTO runs (run_id, started_at, targets, source) VALUES ('run-m', '2026-12-03T01:00:00.000Z', 1, 'manual')").run();
    await handleHostMessage(env, msg({ run_id: "run-m", host: "a.example", targets: [{ id: 1, tool_slug: "a.example", policy_url: "https://a.example/privacy", pinned_host: "a.example" } as Target] }), deps);
    expect(env.ALERT_EMAIL.send).not.toHaveBeenCalled();
    expect(await sendAlert({ ...env, ALERT_EMAIL_TO: undefined }, "x")).toBe(false);
    expect(env.ALERT_EMAIL.send).not.toHaveBeenCalled();
  });
});
