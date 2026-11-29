import { describe, it, expect } from "vitest";
import { tryAutoPublishAtomic } from "./admin";
import type { Env } from "./index";

// Regression tests, 2026-11-29 (Elliot's ruling; drift report in
// data-updates/2026-11-29-d1-drift/): a recheck that auto-publishes an
// unchanged verdict must not overwrite steward-approved summary or
// data_retention, must not re-mark a human-approved row as auto-published,
// and must not swap an approved shared-domain summary for the generic line.
//
// Runs against the real schema.sql in Node's built-in node:sqlite (same
// approach as submitFlow.e2e.test.ts), so the UPDATE's CASE/COALESCE logic is
// exercised as SQL, not string-matched.

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (path: URL, enc: "utf8") => string };

interface SqliteStmt {
  get(...args: unknown[]): unknown;
  all(...args: unknown[]): unknown[];
  run(...args: unknown[]): { changes: number | bigint };
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}

let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb });
} catch {
  // Node older than 22.5 has no node:sqlite; the suite below is skipped.
}

function d1Over(db: SqliteDb): D1Database {
  return {
    prepare(sql: string) {
      let args: unknown[] = [];
      const st = {
        bind(...a: unknown[]) {
          args = a;
          return st;
        },
        async first<T>() {
          return ((db.prepare(sql).get(...args) as T | undefined) ?? null) as T | null;
        },
        async all<T>() {
          return { results: db.prepare(sql).all(...args) as T[], success: true, meta: {} };
        },
        async run() {
          const r = db.prepare(sql).run(...args);
          return { success: true, meta: { changes: Number(r.changes) } };
        },
      };
      return st;
    },
  } as unknown as D1Database;
}

const SCHEMA = readFileSync(new URL("../schema.sql", (import.meta as unknown as { url: string }).url), "utf8");
const GENERIC = "Policy text is shared across multiple company products — not verified as specific to this tool.";
const OLD_CHECK = "2026-09-01T00:00:00.000Z";

interface ToolDbRow {
  id: number;
  compliance_status: string;
  summary: string | null;
  data_retention: string | null;
  trains_on_user_data: number | null;
  opt_out_available: number | null;
  auto_published: number;
  shared_domain: number;
  last_checked_at: string | null;
}

function setup() {
  const db = new DatabaseSync!(":memory:");
  db.exec(SCHEMA);
  const env = { DB: d1Over(db) } as unknown as Env;
  const insert = (r: {
    domain: string;
    status: string;
    summary: string | null;
    retention: string | null;
    auto: 0 | 1;
    shared?: 0 | 1;
    trains?: 0 | 1;
    optOut?: 0 | 1 | null;
  }) => {
    db.prepare(
      `INSERT INTO tools (name, domain, compliance_status, summary, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, auto_published, shared_domain, last_checked_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, '["https://example.com/privacy"]', 1, ?, ?, ?)`
    ).run(r.domain, r.domain, r.status, r.summary, r.retention, r.trains ?? 1, r.optOut ?? 0, r.auto, r.shared ?? 0, OLD_CHECK);
    return db.prepare("SELECT id, compliance_status FROM tools WHERE domain = ?").get(r.domain) as { id: number; compliance_status: string };
  };
  const row = (domain: string) => db.prepare("SELECT * FROM tools WHERE domain = ?").get(domain) as ToolDbRow;
  return { env, insert, row };
}

const pending = (
  domain: string,
  facts: { trains: boolean | null; optOut: boolean | null; retention: string | null; clause?: string },
  shared = 0
) => ({
  id: 900,
  domain,
  name: domain,
  is_recheck: 1,
  status: "extracted",
  source_url: `https://${domain}/privacy`,
  extracted_facts: JSON.stringify({
    trains_on_user_data: facts.trains,
    opt_out_available: facts.optOut,
    gdpr_mentioned: true,
    data_retention: facts.retention,
    relevant_clauses: facts.clause ? [facts.clause] : [],
  }),
  shared_domain: shared,
  sourced_from_archive: 0,
});

describe.skipIf(!DatabaseSync)("tryAutoPublishAtomic keeps steward-approved text on a recheck", () => {
  it("human-approved row: summary, a deliberate NULL data_retention and auto_published = 0 all survive", async () => {
    const { env, insert, row } = setup();
    const fresh = insert({ domain: "lumalabs.ai", status: "not_compliant", summary: "Approved summary.", retention: null, auto: 0, optOut: 0 });

    const result = await tryAutoPublishAtomic(
      env,
      pending("lumalabs.ai", { trains: true, optOut: false, retention: "We take measures to delete… Followi…", clause: "Fresh clause" }),
      fresh
    );

    expect(result.published).toBe(true);
    const r = row("lumalabs.ai");
    expect(r.compliance_status).toBe("not_compliant");
    expect(r.summary).toBe("Approved summary.");
    expect(r.data_retention).toBeNull();
    expect(r.auto_published).toBe(0);
    // The check itself still counts: last_checked_at advances.
    expect(r.last_checked_at).not.toBe(OLD_CHECK);
  });

  it("human-approved row with retention text keeps it rather than taking the fresh extraction", async () => {
    const { env, insert, row } = setup();
    const fresh = insert({ domain: "a.example", status: "compliant", summary: "S.", retention: "30 days", auto: 0, trains: 0, optOut: null });
    await tryAutoPublishAtomic(env, pending("a.example", { trains: false, optOut: null, retention: "Something else", clause: "C" }), fresh);
    const r = row("a.example");
    expect(r.data_retention).toBe("30 days");
    expect(r.summary).toBe("S.");
    expect(r.auto_published).toBe(0);
  });

  it("shared-domain row keeps its approved summary instead of the generic line", async () => {
    const { env, insert, row } = setup();
    const approved = "Company-wide policy, not product-verified — Vercel's general Privacy Notice was never scoped to v0.";
    const fresh = insert({ domain: "vercel.com", status: "shared_domain_unverified", summary: approved, retention: null, auto: 1, shared: 1, optOut: 1 });

    const result = await tryAutoPublishAtomic(env, pending("vercel.com", { trains: true, optOut: true, retention: null, clause: "x" }, 1), fresh);

    expect(result.published).toBe(true);
    const r = row("vercel.com");
    expect(r.summary).toBe(approved);
    expect(r.summary).not.toBe(GENERIC);
    expect(r.auto_published).toBe(1);
  });

  it("auto-published row keeps existing retention text (kagi.com / you.com case)", async () => {
    const { env, insert, row } = setup();
    const kagi = "Load Balancer Logs: 7 days; Sentry: 90 days; Web page summaries: max 1 day";
    const fresh = insert({ domain: "kagi.com", status: "compliant", summary: "Kagi summary.", retention: kagi, auto: 1, trains: 0, optOut: 0 });
    await tryAutoPublishAtomic(env, pending("kagi.com", { trains: false, optOut: false, retention: "Sentry: 90 days (sampled)", clause: "New clause" }), fresh);
    const r = row("kagi.com");
    expect(r.data_retention).toBe(kagi);
    expect(r.summary).toBe("Kagi summary.");
    expect(r.auto_published).toBe(1);
  });

  it("auto-published row with NULL text gets it filled from the recheck", async () => {
    const { env, insert, row } = setup();
    const fresh = insert({ domain: "b.example", status: "not_compliant", summary: null, retention: null, auto: 1, optOut: 0 });
    await tryAutoPublishAtomic(env, pending("b.example", { trains: true, optOut: false, retention: "90 days", clause: "We train on content." }), fresh);
    const r = row("b.example");
    expect(r.summary).toBe("We train on content.");
    expect(r.data_retention).toBe("90 days");
  });

  it("facts still refresh on an unchanged verdict (opt_out_available, trains_on_user_data)", async () => {
    const { env, insert, row } = setup();
    const fresh = insert({ domain: "c.example", status: "compliant_with_caveats", summary: "S.", retention: null, auto: 0, optOut: null });
    await tryAutoPublishAtomic(env, pending("c.example", { trains: true, optOut: true, retention: null, clause: "C" }), fresh);
    const r = row("c.example");
    expect(r.opt_out_available).toBe(1);
    expect(r.trains_on_user_data).toBe(1);
  });

  it("a brand-new domain is still inserted as auto-published with its extracted text", async () => {
    const { env, row } = setup();
    const result = await tryAutoPublishAtomic(env, pending("new.example", { trains: false, optOut: null, retention: "7 days", clause: "We don't train." }), null);
    expect(result.published).toBe(true);
    const r = row("new.example");
    expect(r.auto_published).toBe(1);
    expect(r.summary).toBe("We don't train.");
    expect(r.data_retention).toBe("7 days");
  });

  it("the compare-and-swap still backs off when the stored verdict moved", async () => {
    const { env, insert, row } = setup();
    const fresh = insert({ domain: "d.example", status: "not_compliant", summary: "S.", retention: null, auto: 0, optOut: 0 });
    const stale = { ...fresh, compliance_status: "compliant" };
    const result = await tryAutoPublishAtomic(env, pending("d.example", { trains: false, optOut: null, retention: null, clause: "C" }), stale);
    expect(result.published).toBe(false);
    expect(row("d.example").compliance_status).toBe("not_compliant");
  });
});
