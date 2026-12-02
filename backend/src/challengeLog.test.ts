import { describe, it, expect } from "vitest";
import worker from "./index";
import type { Env } from "./index";
import { validateChallenge, parseCsv, challengeFormCsp, CHALLENGE_FORM_PATH } from "./admin";
import { SECURITY_HEADERS } from "./securityHeaders";

// Challenge log (2 Dec 2026): private, admin-only, entered by Elliot himself.
// Runs the real routes against the real schema.sql in node:sqlite (same
// approach as admin.keepApprovedText.test.ts), so the CHECK constraints and
// the all-or-nothing CSV import are exercised as SQL.

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync, readdirSync } = (await import(NODE_FS)) as {
  readFileSync: (path: URL, enc: "utf8") => string;
  readdirSync: (path: URL) => string[];
};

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
  // Node older than 22.5: the DB-backed suites below are skipped.
}

const HERE = (import.meta as unknown as { url: string }).url;
const SCHEMA = readFileSync(new URL("../schema.sql", HERE), "utf8");
const MIGRATION = readFileSync(new URL("../migrations/2026-12-02-add-challenge-log.sql", HERE), "utf8");
const TOKEN = "test-admin-token-0123456789";

function d1Over(db: SqliteDb): D1Database {
  const stmt = (sql: string) => {
    let args: unknown[] = [];
    const st = {
      sql,
      get args() {
        return args;
      },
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
  };
  return {
    prepare: stmt,
    // D1 runs a batch as one transaction.
    async batch(list: ReturnType<typeof stmt>[]) {
      db.exec("BEGIN");
      try {
        const out = list.map((s) => db.prepare(s.sql).run(...s.args));
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  } as unknown as D1Database;
}

function setup() {
  const db = new DatabaseSync!(":memory:");
  db.exec(SCHEMA);
  const env = { DB: d1Over(db), ADMIN_TOKEN: TOKEN } as unknown as Env;
  const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
  const call = (path: string, init: RequestInit & { token?: string | null } = {}) => {
    const headers = new Headers(init.headers);
    if (init.token !== null) headers.set("X-Admin-Token", init.token ?? TOKEN);
    return worker.fetch(new Request(`https://api.getpolicypeek.com${path}`, { ...init, headers }), env, ctx);
  };
  const json = (path: string, body: unknown, token?: string | null) =>
    call(path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" }, token });
  const csv = (path: string, body: string) => call(path, { method: "POST", body, headers: { "content-type": "text/csv" } });
  const rows = () => db.prepare("SELECT * FROM challenge_log ORDER BY id").all() as Record<string, unknown>[];
  return { db, call, json, csv, rows };
}

const entry = {
  tool_key: "v0.app",
  date_raised: "2026-12-01",
  question: "Does the Free plan opt-out also cover v0 chats?",
  contacted_role_address: "privacy@vercel.com",
};

describe("validateChallenge", () => {
  it("accepts a minimal entry and defaults outcome to no_reply", () => {
    const { value, errors } = validateChallenge({ tool_key: " V0.App ", date_raised: "2026-12-01", question: "  Q?  " });
    expect(errors).toEqual([]);
    expect(value).toEqual({
      tool_key: "v0.app", date_raised: "2026-12-01", question: "Q?", contacted_role_address: null,
      outcome: "no_reply", outcome_date: null, change_made: null, notes: null,
    });
  });

  it("rejects bad keys, dates, outcomes and addresses, listing every problem", () => {
    const { value, errors } = validateChallenge({
      tool_key: "https://v0.app/", date_raised: "2026-02-30", question: "", outcome: "maybe", contacted_role_address: "Jane <jane@x.com>",
    });
    expect(value).toBeNull();
    expect(errors.join("\n")).toMatch(/tool_key/);
    expect(errors.join("\n")).toMatch(/date_raised/);
    expect(errors.join("\n")).toMatch(/question is required/);
    expect(errors.join("\n")).toMatch(/outcome must be one of confirmed, corrected, disputed, no_reply/);
    expect(errors.join("\n")).toMatch(/contacted_role_address/);
  });

  it("needs an outcome_date for any answer, and not before the date raised", () => {
    for (const outcome of ["confirmed", "corrected", "disputed"]) {
      expect(validateChallenge({ ...entry, outcome }).errors).toEqual([`outcome "${outcome}" needs an outcome_date`]);
    }
    expect(validateChallenge({ ...entry, outcome: "confirmed", outcome_date: "2026-11-30" }).errors).toEqual(["outcome_date is before date_raised"]);
    expect(validateChallenge({ ...entry, outcome: "confirmed", outcome_date: "2026-12-02" }).errors).toEqual([]);
  });

  it("caps free text", () => {
    expect(validateChallenge({ ...entry, notes: "x".repeat(4001) }).errors).toEqual(["notes is longer than 4000 characters"]);
    expect(validateChallenge({ ...entry, question: "x".repeat(2001) }).errors).toEqual(["question is longer than 2000 characters"]);
  });
});

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas, CRLF, a BOM and a trailing newline", () => {
    expect(parseCsv('﻿a,b\r\n"x, ""y""",2\n\n')).toEqual([["a", "b"], ['x, "y"', "2"]]);
    expect(parseCsv('a\n"multi\nline"')).toEqual([["a"], ["multi\nline"]]);
    expect(() => parseCsv('a\n"open')).toThrow(/unterminated/);
  });
});

describe.skipIf(!DatabaseSync)("challenge log routes (real schema in node:sqlite)", () => {
  it("every data route needs the admin token", async () => {
    const { call, json, rows } = setup();
    for (const [path, method] of [
      ["/v1/admin/challenges", "GET"],
      ["/v1/admin/challenges", "POST"],
      ["/v1/admin/challenges/1", "POST"],
      ["/v1/admin/challenges/import", "POST"],
    ] as const) {
      expect((await call(path, { method, token: null, body: method === "POST" ? "{}" : undefined })).status, `${method} ${path}`).toBe(401);
      expect((await call(path, { method, token: "wrong", body: method === "POST" ? "{}" : undefined })).status, `${method} ${path} wrong token`).toBe(401);
    }
    expect((await json("/v1/admin/challenges", entry, null)).status).toBe(401);
    expect(rows()).toEqual([]);
  });

  it("adds, lists, filters and updates an entry", async () => {
    const { call, json, rows } = setup();
    const created = await json("/v1/admin/challenges", entry);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };
    await json("/v1/admin/challenges", { tool_key: "bolt.new", date_raised: "2026-11-20", question: "Q2" });

    const all = (await (await call("/v1/admin/challenges")).json()) as { challenges: { tool_key: string }[] };
    expect(all.challenges.map((c) => c.tool_key)).toEqual(["v0.app", "bolt.new"]); // newest raised first
    const one = (await (await call("/v1/admin/challenges?tool_key=V0.APP")).json()) as { challenges: unknown[] };
    expect(one.challenges).toHaveLength(1);

    const upd = await json(`/v1/admin/challenges/${id}`, { outcome: "corrected", outcome_date: "2026-12-02", change_made: "Opt-out availability set to free" });
    expect(upd.status).toBe(200);
    const row = rows().find((r) => r.id === id)!;
    expect(row).toMatchObject({ ...entry, outcome: "corrected", outcome_date: "2026-12-02", change_made: "Opt-out availability set to free" });

    expect((await json(`/v1/admin/challenges/${id}`, { outcome: "confirmed", outcome_date: null })).status).toBe(400);
    expect((await json(`/v1/admin/challenges/${id}`, { verdict: "compliant" })).status).toBe(400); // unknown field
    expect((await json("/v1/admin/challenges/999", { notes: "x" })).status).toBe(404);
    expect(rows().find((r) => r.id === id)!.outcome).toBe("corrected"); // failed updates wrote nothing
  });

  it("CSV import: dry run writes nothing; inserts and id-updates go in together", async () => {
    const { json, csv, rows } = setup();
    await json("/v1/admin/challenges", entry);
    const file = [
      "id,tool_key,date_raised,question,outcome,outcome_date,notes",
      `1,v0.app,2026-12-01,"Does the Free plan opt-out also cover v0 chats?",confirmed,2026-12-03,"Reply said ""yes, all plans"""`,
      ",kimi.com,2026-11-28,Which plans does the email opt-out cover?,,,",
    ].join("\r\n");

    const dry = await csv("/v1/admin/challenges/import?dry_run=1", file);
    expect(dry.status).toBe(200);
    expect(await dry.json()).toMatchObject({ dry_run: true, inserted: 1, updated: 1 });
    expect(rows()).toHaveLength(1);
    expect(rows()[0].outcome).toBe("no_reply");

    const real = await csv("/v1/admin/challenges/import", file);
    expect(await real.json()).toEqual({ dry_run: false, inserted: 1, updated: 1 });
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toMatchObject({ outcome: "confirmed", outcome_date: "2026-12-03", notes: 'Reply said "yes, all plans"', contacted_role_address: "privacy@vercel.com" }); // column not in the file is kept
    expect(rows()[1]).toMatchObject({ tool_key: "kimi.com", outcome: "no_reply", outcome_date: null });
  });

  it("CSV import is all or nothing: one bad row, an unknown column or an unknown id writes nothing", async () => {
    const { csv, rows } = setup();
    const bad = await csv("/v1/admin/challenges/import", "tool_key,date_raised,question,outcome\nv0.app,2026-12-01,Q,no_reply\nbolt.new,2026-12-01,Q,confirmed\n");
    expect(bad.status).toBe(400);
    const body = (await bad.json()) as { details: string[]; written: number };
    expect(body.details).toEqual(['line 3: outcome "confirmed" needs an outcome_date']);
    expect(body.written).toBe(0);
    expect((await csv("/v1/admin/challenges/import", "tool_key,date_raised,question,verdict\nv0.app,2026-12-01,Q,compliant\n")).status).toBe(400);
    expect((await csv("/v1/admin/challenges/import", "id,notes\n7,x\n")).status).toBe(400);
    expect((await csv("/v1/admin/challenges/import", "tool_key,date_raised\nv0.app,2026-12-01\n")).status).toBe(400);
    expect((await csv("/v1/admin/challenges/import", 'tool_key,date_raised,question\nv0.app,2026-12-01,"open\n')).status).toBe(400);
    expect(rows()).toEqual([]);
  });

  it("the table's own CHECKs back up the validation", () => {
    const { db } = setup();
    const ins = (outcome: string, date: string | null) =>
      db.prepare("INSERT INTO challenge_log (tool_key, date_raised, question, outcome, outcome_date) VALUES ('a.com', '2026-12-01', 'q', ?, ?)").run(outcome, date);
    expect(() => ins("maybe", null)).toThrow();
    expect(() => ins("confirmed", null)).toThrow();
    expect(() => ins("confirmed", "1 Dec")).toThrow();
    expect(() => ins("no_reply", null)).not.toThrow();
  });

  it("the migration creates the same table as schema.sql and applies to a database that already has the other tables", () => {
    const createIn = (sql: string) => sql.slice(sql.indexOf("CREATE TABLE IF NOT EXISTS challenge_log"), sql.indexOf("idx_challenge_log_tool_key ON challenge_log (tool_key);"));
    expect(createIn(MIGRATION)).toBe(createIn(SCHEMA));
    const db = new DatabaseSync!(":memory:");
    db.exec(SCHEMA.replace(/CREATE TABLE IF NOT EXISTS challenge_log[\s\S]*?idx_challenge_log_tool_key ON challenge_log \(tool_key\);/, ""));
    db.exec(MIGRATION);
    db.exec(MIGRATION); // IF NOT EXISTS: safe to run twice
    expect(db.prepare("SELECT count(*) AS n FROM challenge_log").get()).toEqual({ n: 0 });
  });
});

describe("challenge log form page", () => {
  const env = { DB: {} as D1Database, ADMIN_TOKEN: TOKEN } as unknown as Env;
  const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
  const get = (path: string) => worker.fetch(new Request(`https://api.getpolicypeek.com${path}`), env, ctx);

  it("is a static page with a per-response nonce CSP, no data and no token in it", async () => {
    const res = await get(CHALLENGE_FORM_PATH);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/html/);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const csp = res.headers.get("Content-Security-Policy")!;
    const nonce = csp.match(/'nonce-([A-Za-z0-9+/=]+)'/)![1];
    expect(csp).toBe(challengeFormCsp(nonce));
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    const html = await res.text();
    expect(html).not.toContain(TOKEN);
    expect(html).toContain(`<script nonce="${nonce}">`);
    expect(html).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage/);
    expect(html).not.toMatch(/\sstyle="/); // inline style attributes would be blocked by the CSP
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    const again = (await get(CHALLENGE_FORM_PATH)).headers.get("Content-Security-Policy");
    expect(again).not.toBe(csp); // fresh nonce each time
  });

  it("every other response keeps the lock-down CSP, including the challenge data routes", async () => {
    for (const path of ["/health", "/v1/admin/challenges", "/v1/admin/challenges/form/x", "/nope"]) {
      expect((await get(path)).headers.get("Content-Security-Policy"), path).toBe(SECURITY_HEADERS["Content-Security-Policy"]);
    }
    const post = await worker.fetch(new Request(`https://api.getpolicypeek.com${CHALLENGE_FORM_PATH}`, { method: "POST" }), env, ctx);
    expect(post.headers.get("Content-Security-Policy")).toBe(SECURITY_HEADERS["Content-Security-Policy"]);
  });
});

describe("challenge_log stays private and hand-entered (source scan)", () => {
  const SRC = new URL("./", HERE);
  const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const files = readdirSync(SRC).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !f.endsWith(".d.ts"));

  it("only admin.ts touches the table, and only index.ts routes to its handlers", () => {
    for (const f of files) {
      const src = code(readFileSync(new URL(f, SRC), "utf8"));
      if (f !== "admin.ts") expect(src, f).not.toMatch(/challenge_log/);
      if (f !== "admin.ts" && f !== "index.ts") expect(src, f).not.toMatch(/Challenge(s)?\b|CHALLENGE_/);
    }
  });

  it("the challenge code in admin.ts never calls out, uses the AI key or the outreach DB", () => {
    const admin = readFileSync(new URL("admin.ts", SRC), "utf8");
    const section = code(admin.slice(admin.indexOf("// Challenge log (2 Dec 2026")));
    expect(section).not.toMatch(/OUTREACH_DB|ANTHROPIC|ALERT_EMAIL|safeFetch|runExtraction/);
    // fetch( appears only inside the static page's own script (same-origin calls to these routes)
    const serverSide = section.slice(0, section.indexOf("function challengeFormHtml"));
    expect(serverSide).not.toMatch(/\bfetch\s*\(/);
    expect(section).toMatch(/env\.DB\./);
  });

  it("nothing in the public site, the dataset scripts or the extension reads the table", () => {
    const REPO = new URL("../../", HERE);
    const allowed = new Set(["scripts/tools-json-rows.mjs", "scripts/generate-tools-json.mjs"]); // optional, off-by-default vendor_feedback line
    const walk = (dir: string): string[] =>
      readdirSync(new URL(dir, REPO)).flatMap((name) => {
        const p = `${dir}/${name}`;
        if (/node_modules|dist|\.astro$/.test(name)) return [];
        if (!/\.[a-z]+$/.test(name)) {
          try {
            return walk(p);
          } catch {
            return [];
          }
        }
        return /\.(ts|mjs|js|astro|json|csv|txt)$/.test(name) ? [p] : [];
      });
    const scanned = ["scripts", "frontend/src", "frontend/public", "frontend/data", "extension"].flatMap(walk);
    expect(scanned.length).toBeGreaterThan(50);
    expect(scanned).toContain("frontend/data/tools.json");
    const offenders = scanned
      .filter((p) => !allowed.has(p) && /challenge_log|contacted_role_address/.test(readFileSync(new URL(p, REPO), "utf8")));
    expect(offenders).toEqual([]);
  });
});
