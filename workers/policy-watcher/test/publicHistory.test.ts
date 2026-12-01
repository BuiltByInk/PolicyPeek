// 0004_public_change_history (PR #80): applied on top of 0001–0003, the
// unchanged gate still writes change_log, and nothing reaches the public view
// until Elliot runs the SQL printed by scripts/approve-policy-change.mjs.
// Wording-only changes the gate marks publishable=1 need that approval too.
import { describe, expect, it, vi, beforeEach } from "vitest";
import { execFileSync } from "node:child_process";
import { makeDb } from "../../test-utils/d1shim";
import { evaluateChanged, type CardSnapshot } from "../src/evaluateChange";
import type { ModelClient } from "../src/verdict";

const mig = (f: string) => new URL(`../migrations/${f}`, import.meta.url).pathname;
const MIGS = ["0001_watcher.sql", "0002_gate_and_queue.sql", "0003_exact_hosts_idempotency_verdicts.sql", "0004_public_change_history.sql"].map(mig);
const APPROVE = new URL("../../../scripts/approve-policy-change.mjs", import.meta.url).pathname;

const text = "We do not use your content to train models. You can also read the terms.";
const quote = "We do not use your content to train models.";
const card: CardSnapshot = { toolSlug: "example.com", toolName: "Example", policyUrl: "https://example.com/privacy", oldDirection: "doesnt_train", oldQuote: quote };
const model = (direction: string, quotes: string[] = [quote]): ModelClient => vi.fn(async () => JSON.stringify({ direction, quotes }));
const approveSql = (args: string[]) => execFileSync(process.execPath, [APPROVE, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

describe("0004 public change history on top of 0001–0003", () => {
  let env: { DB: D1Database; raw: any };
  const view = () => env.raw.prepare("SELECT id FROM v_public_change_history ORDER BY id").all().map((r: { id: number }) => r.id);
  beforeEach(() => {
    const db = makeDb(...MIGS);
    env = { DB: db.d1, raw: db.raw };
  });

  it("a gate-passed wording-only change is NOT public until Elliot's one-command approval", async () => {
    const r = await evaluateChanged(env, card, text, "- old\n+ new", model("doesnt_train"), model("doesnt_train"), new Date("2026-12-01T12:00:00Z"));
    expect(r.publish).toBe(true);
    const row = env.raw.prepare("SELECT id, publishable, approved_at, old_excerpt FROM change_log").get();
    expect(row).toMatchObject({ publishable: 1, approved_at: null, old_excerpt: null });
    expect(view()).toEqual([]);
    env.raw.exec(approveSql(["--id", String(row.id), "--old", "We do not use your data.", "--new", quote, "--before", "doesnt_train", "--after", "doesnt_train"]));
    expect(view()).toEqual([row.id]);
  });

  it("a direction change stays private even with approved_at, until elliot_approved is set by the approve step", async () => {
    await evaluateChanged(env, card, text.replace("do not use", "use") + " You can opt out in settings.", undefined,
      model("trains_opt_out", ["You can opt out in settings."]), model("trains_opt_out", ["You can opt out in settings."]), new Date("2026-12-01T12:00:00Z"));
    const id = env.raw.prepare("SELECT id FROM change_log").get().id;
    env.raw.prepare("UPDATE change_log SET publishable = 1, approved_at = '2026-12-02T00:00:00Z' WHERE id = ?").run(id);
    expect(view()).toEqual([]);
    // Wording-only approval SQL can't publish a direction change (WHERE verdict_direction_changed = 0).
    env.raw.exec(approveSql(["--id", String(id), "--old", "a", "--new", "b", "--before", "doesnt_train", "--after", "doesnt_train"]));
    expect(view()).toEqual([]);
    env.raw.exec(approveSql(["--id", String(id), "--old", "We do not use your content", "--new", "You can opt out in settings.", "--before", "doesnt_train", "--after", "trains_opt_out", "--direction-changed"]));
    expect(view()).toEqual([id]);
  });

  it("excerpt length and verdict names are enforced by the table itself", () => {
    env.raw.prepare("INSERT INTO change_log (detected_at, tool_slug, policy_url, summary) VALUES ('2026-12-01', 'x.com', 'https://x.com/p', 's')").run();
    expect(() => env.raw.prepare("UPDATE change_log SET old_excerpt = ? WHERE id = 1").run("x".repeat(301))).toThrow(/CHECK/);
    expect(() => env.raw.prepare("UPDATE change_log SET verdict_after = 'compliant' WHERE id = 1").run()).toThrow(/CHECK/);
  });
});
