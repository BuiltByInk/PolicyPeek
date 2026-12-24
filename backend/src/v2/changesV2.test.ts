import { describe, expect, it } from "vitest";
import type { ChangesV2Response } from "../../../packages/core/src/types.ts";
import { d1Over, json, readRepo, setup, type SqliteDb } from "./testDb";

const { DatabaseSync } = (await import("node:sqlite" as string)) as { DatabaseSync: new (p: string) => SqliteDb };

function watcher() {
  const db = new DatabaseSync(":memory:");
  for (const m of ["0001_watcher", "0002_gate_and_queue", "0003_exact_hosts_idempotency_verdicts", "0004_public_change_history"]) {
    db.exec(readRepo(`workers/policy-watcher/migrations/${m}.sql`));
  }
  return db;
}
const columns = (db: SqliteDb) =>
  (db.prepare("SELECT name, type, \"notnull\" AS required, dflt_value FROM pragma_table_info('change_log')").all() as {
    name: string; type: string; required: number; dflt_value: string | null;
  }[]);

/** Fills whatever else change_log requires, so the test only names what matters. */
function addChange(db: SqliteDb, row: Record<string, string | number | null>) {
  const full: Record<string, string | number | null> = {
    detected_at: "2026-12-10T00:00:00.000Z",
    tool_slug: "openai.com",
    tool_name: "ChatGPT",
    policy_url: "https://openai.com/policies",
    verdict_direction_changed: 0,
    ...row,
  };
  for (const c of columns(db)) {
    if (c.required && c.dflt_value === null && !(c.name in full) && c.name !== "id") full[c.name] = c.type === "INTEGER" ? 0 : "x";
  }
  const keys = Object.keys(full);
  db.prepare(`INSERT INTO change_log (${keys.join(",")}) VALUES (${keys.map(() => "?").join(",")})`).run(...Object.values(full));
}
const get = async (call: (p: string) => Promise<Response>, q = "") => json<ChangesV2Response>(await call(`/v2/changes${q}`));

describe("GET /v2/changes", () => {
  it("serves live verdict changes once each, without internal notes", async () => {
    const { db, call } = await setup();
    db.prepare("UPDATE tools SET compliance_status = 'unrated' WHERE domain = 'openai.com'").run(); // the trigger logs it
    db.exec(`INSERT INTO compliance_changelog (tool_id, old_status, new_status, note)
             SELECT id, 'compliant_with_caveats', 'unrated', 'demoted by admin: secret reason' FROM tools WHERE domain = 'openai.com'`);
    const res = await call("/v2/changes?domain=openai.com");
    const text = await res.text();
    expect(text).not.toMatch(/secret reason|trigger|pending_check/);
    const body = JSON.parse(text) as ChangesV2Response;
    expect(body.changes.map((c) => [c.old_status, c.new_status])).toEqual([
      ["compliant_with_caveats", "unrated"],
      [null, "compliant_with_caveats"],
    ]);
    expect(body.total).toBe(2);
  });

  it("leaves out not_ai_tool noise", async () => {
    const { db, call } = await setup();
    db.prepare("UPDATE tools SET compliance_status = 'not_ai_tool' WHERE domain = 'vague.ai'").run();
    const { changes } = await get(call, "?domain=vague.ai");
    expect(changes.map((c) => c.new_status)).toEqual(["unrated"]);
  });

  it("shows approved watcher changes and never an unapproved one", async () => {
    const w = watcher();
    const approved = "2099-01-02T00:00:00.000Z";
    addChange(w, { summary: "PUBLISHED wording", publishable: 1, elliot_approved: 1, approved_at: approved, old_excerpt: "old", new_excerpt: "new" });
    addChange(w, { summary: "LEAK never approved", publishable: 1, elliot_approved: 0, approved_at: null });
    addChange(w, { summary: "LEAK not publishable", publishable: 0, elliot_approved: 0, approved_at: approved });
    addChange(w, { summary: "LEAK direction change without sign-off", publishable: 1, elliot_approved: 0, approved_at: approved, verdict_direction_changed: 1, verdict_before: "doesnt_train", verdict_after: "trains_opt_out" });
    addChange(w, { summary: "not in catalog", tool_slug: "gone.example", publishable: 1, elliot_approved: 1, approved_at: approved });
    const log: string[] = [];
    const { call } = await setup({ env: { WATCHER_DB: d1Over(w, log) } });
    const body = await get(call, "?domain=openai.com");
    expect(JSON.stringify(body)).not.toContain("LEAK");
    expect(body.changes[0]).toMatchObject({
      source: "watcher_approved", note: "PUBLISHED wording", old_excerpt: "old", new_excerpt: "new",
      old_status: "compliant_with_caveats", new_status: "compliant_with_caveats", source_url: "https://openai.com/policies",
    });
    expect(JSON.stringify(await get(call))).not.toMatch(/LEAK|gone\.example/);
    for (const sql of log) {
      expect(sql).toMatch(/FROM v_public_change_history/);
      expect(sql).not.toMatch(/change_log\b|proposed_publishes|elliot_queue|INSERT|UPDATE|DELETE/);
    }
  });

  it("still answers when WATCHER_DB is missing or has no view", async () => {
    const without = await setup();
    const empty = await setup({ env: { WATCHER_DB: d1Over(new DatabaseSync(":memory:")) } });
    expect((await get(without.call)).total).toBe(5);
    expect((await get(empty.call)).total).toBe(5);
  });

  it("filters by date, limits, and validates its parameters", async () => {
    const { call } = await setup();
    expect((await get(call, "?since=2099-01-01")).changes).toEqual([]);
    const limited = await get(call, "?limit=2");
    expect([limited.changes.length, limited.total]).toEqual([2, 5]);
    for (const q of ["?limit=0", "?limit=101", "?limit=x", "?since=yesterday", "?since=2026-13-45", "?domain=bad"]) {
      expect((await call(`/v2/changes${q}`)).status).toBe(400);
    }
  });
});
