import { describe, it, expect } from "vitest";
import worker from "./index";
import type { Env } from "./index";
import { validateChallenge, validateCsv, parseCsv, toCsv, checkRoleAddress, sameOrigin, CSV_COLUMNS, type ChallengeRow } from "./challengeLog";
import { ADMIN_FORM_CSP, SECURITY_HEADERS } from "./securityHeaders";

// Challenge log (2 Dec 2026). Runs against the real schema.sql in node:sqlite,
// through the real router, so auth, CSP and the SQL guards are exercised.

const HERE = (import.meta as unknown as { url: string }).url;
const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync, readdirSync } = (await import(NODE_FS)) as {
  readFileSync: (path: URL | string, enc: "utf8") => string;
  readdirSync: (path: URL | string) => string[];
};

interface SqliteStmt { get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[]; run(...a: unknown[]): { changes: number | bigint } }
interface SqliteDb { exec(sql: string): void; prepare(sql: string): SqliteStmt }
let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb });
} catch {
  // Node < 22.5: the database suites below are skipped.
}

function d1Over(db: SqliteDb): D1Database {
  const stmt = (sql: string) => {
    let args: unknown[] = [];
    const st = {
      bind(...a: unknown[]) { args = a; return st; },
      async first<T>() { return ((db.prepare(sql).get(...args) as T | undefined) ?? null) as T | null; },
      async all<T>() { return { results: db.prepare(sql).all(...args) as T[], success: true, meta: {} }; },
      async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
      _exec() { return db.prepare(sql).run(...args); },
    };
    return st;
  };
  return {
    prepare: stmt,
    // D1 batch is a transaction: all statements land or none do.
    async batch(list: { _exec(): unknown }[]) {
      db.exec("BEGIN");
      try { for (const s of list) s._exec(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
      return list.map(() => ({ success: true, meta: {} }));
    },
  } as unknown as D1Database;
}

const SCHEMA = readFileSync(new URL("../schema.sql", HERE), "utf8");
const TOKEN = "test-admin-token-0123456789";
const ORIGIN = "https://api.getpolicypeek.com";

function setup() {
  const db = new DatabaseSync!(":memory:");
  db.exec(SCHEMA);
  for (const d of ["jasper.ai", "canva.com"]) db.prepare("INSERT INTO tools (name, domain, compliance_status, verified, source_urls) VALUES (?, ?, 'unrated', 1, '[]')").run(d, d);
  const env = { DB: d1Over(db), ADMIN_TOKEN: TOKEN } as unknown as Env;
  const rows = () => db.prepare("SELECT * FROM challenge_log ORDER BY id").all() as Record<string, unknown>[];
  return { env, rows };
}
const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;
const call = (env: Env, path: string, init: RequestInit = {}) => worker.fetch(new Request(`${ORIGIN}${path}`, init), env, ctx);
const api = (env: Env, path: string, init: RequestInit = {}) =>
  call(env, path, { ...init, headers: { "X-Admin-Token": TOKEN, ...(init.headers as Record<string, string> | undefined) } });
const basic = (pw: string) => `Basic ${btoa(`elliot:${pw}`)}`;
const good = { tool_key: "jasper.ai", date_raised: "2026-12-01", question: "Does the UK/EU objection right cover Pro?", contacted_role_address: "legal@jasper.ai" };

describe("validation", () => {
  it("accepts a well-formed open challenge and a closed one", () => {
    expect(validateChallenge(good, "2026-12-02")).toHaveProperty("row");
    expect(validateChallenge({ ...good, outcome: "confirmed", outcome_date: "2026-12-02" }, "2026-12-02")).toHaveProperty("row");
  });
  it("role addresses only, never a named person", () => {
    expect(checkRoleAddress("privacy@vendor.com")).toBeNull();
    expect(checkRoleAddress("DPO@vendor.co.uk")).toBeNull();
    expect(checkRoleAddress("jane.smith@vendor.com")).toMatch(/role address/);
    expect(checkRoleAddress("not-an-email")).toMatch(/not an email/);
  });
  it("rejects bad dates, unknown outcomes, half an outcome, and an outcome before the question", () => {
    const errs = (r: Record<string, unknown>) => ("errors" in validateChallenge(r, "2026-12-02") ? (validateChallenge(r, "2026-12-02") as { errors: string[] }).errors : []);
    expect(errs({ ...good, date_raised: "2026-02-30" })).toContain("date_raised must be a real date, YYYY-MM-DD");
    expect(errs({ ...good, date_raised: "2027-01-01" })).toContain("date_raised is in the future");
    expect(errs({ ...good, outcome: "maybe", outcome_date: "2026-12-02" })[0]).toMatch(/outcome must be one of/);
    expect(errs({ ...good, outcome: "confirmed" })).toContain("outcome and outcome_date go together: give both or neither");
    expect(errs({ ...good, outcome: "confirmed", outcome_date: "2026-11-30" })).toContain("outcome_date is before date_raised");
    expect(errs({ ...good, tool_key: "not a domain" })[0]).toMatch(/tool_key/);
    expect(errs({ ...good, question: "" })).toContain("question is required");
  });
  it("CSV: exact header, all rows valid or nothing", () => {
    const head = CSV_COLUMNS.join(",");
    expect(validateCsv("a,b\n1,2")).toEqual({ errors: [`the header must be exactly: ${head}`] });
    const ok = validateCsv(`${head}\njasper.ai,2026-12-01,"Q, with comma",privacy@jasper.ai,,,,\n`, "2026-12-02");
    expect("rows" in ok && ok.rows[0].question).toBe("Q, with comma");
    const bad = validateCsv(`${head}\njasper.ai,2026-12-01,Q1,,,,,\njasper.ai,2026-12-01,Q2,ceo.name@jasper.ai,,,,\n`, "2026-12-02");
    expect("errors" in bad && bad.errors[0]).toMatch(/^row 3: contacted_role_address must be a role address/);
    expect(parseCsv('a,"b ""q"" c"\r\n1,2')).toEqual([["a", 'b "q" c'], ["1", "2"]]);
  });
  it("CSV export defuses spreadsheet formulas", () => {
    const csv = toCsv([{ id: 1, tool_key: "x.ai", date_raised: "2026-12-01", question: "=HYPERLINK(\"bad\")", contacted_role_address: null, outcome: null, outcome_date: null, change_made: null, notes: "+1", created_at: "t", updated_at: "t" } as ChallengeRow]);
    expect(csv).toContain(`"'=HYPERLINK(""bad"")"`);
    expect(csv).toContain(",'+1,");
  });
});

describe.skipIf(!DatabaseSync)("admin JSON API (X-Admin-Token)", () => {
  it("refuses without the admin token", async () => {
    const { env } = setup();
    expect((await call(env, "/v1/admin/challenge-log")).status).toBe(401);
    expect((await call(env, "/v1/admin/challenge-log", { method: "POST", body: JSON.stringify(good) })).status).toBe(401);
    expect((await call(env, "/v1/admin/challenge-log", { headers: { "X-Admin-Token": "wrong" } })).status).toBe(401);
  });
  it("adds a row, records an outcome, lists and exports", async () => {
    const { env, rows } = setup();
    const add = await api(env, "/v1/admin/challenge-log", { method: "POST", body: JSON.stringify(good) });
    expect(add.status).toBe(201);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toMatchObject({ tool_key: "jasper.ai", outcome: null, contacted_role_address: "legal@jasper.ai" });
    const today = new Date().toISOString().slice(0, 10);
    const out = await api(env, "/v1/admin/challenge-log/1/outcome", { method: "POST", body: JSON.stringify({ outcome: "corrected", outcome_date: today, change_made: "Opt-out wording updated" }) });
    expect(out.status).toBe(200);
    expect(rows()[0]).toMatchObject({ outcome: "corrected", outcome_date: today, change_made: "Opt-out wording updated" });
    const list = (await (await api(env, "/v1/admin/challenge-log")).json()) as { rows: unknown[] };
    expect(list.rows).toHaveLength(1);
    const csv = await api(env, "/v1/admin/challenge-log?format=csv");
    expect(csv.headers.get("Content-Type")).toMatch(/text\/csv/);
    expect(await csv.text()).toMatch(/^id,tool_key,date_raised,question/);
    expect(csv.headers.get("Cache-Control")).toBe("no-store");
  });
  it("refuses a card that isn't in the catalogue, and a named-person address", async () => {
    const { env, rows } = setup();
    const r1 = await api(env, "/v1/admin/challenge-log", { method: "POST", body: JSON.stringify({ ...good, tool_key: "unknown.ai" }) });
    expect(r1.status).toBe(400);
    const r2 = await api(env, "/v1/admin/challenge-log", { method: "POST", body: JSON.stringify({ ...good, contacted_role_address: "jane@jasper.ai" }) });
    expect(r2.status).toBe(400);
    expect(rows()).toHaveLength(0);
  });
  it("CSV import is all-or-nothing", async () => {
    const { env, rows } = setup();
    const head = CSV_COLUMNS.join(",");
    const badTool = `${head}\njasper.ai,2026-12-01,Q1,,,,,\nunknown.ai,2026-12-01,Q2,,,,,\n`;
    expect((await api(env, "/v1/admin/challenge-log/import", { method: "POST", body: badTool })).status).toBe(400);
    expect(rows()).toHaveLength(0);
    const ok = `${head}\njasper.ai,2026-12-01,Q1,privacy@jasper.ai,,,,\ncanva.com,2026-11-20,Q2,privacy@canva.com,no_reply,2026-12-01,,chased once\n`;
    const r = await api(env, "/v1/admin/challenge-log/import", { method: "POST", body: ok });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ added: 2 });
    expect(rows().map((x) => x.outcome)).toEqual([null, "no_reply"]);
  });
  it("the database itself refuses an outcome without a date", () => {
    const { env } = setup();
    const db = (env.DB as unknown as { prepare(s: string): { bind(...a: unknown[]): { run(): Promise<unknown> } } });
    return expect(db.prepare("INSERT INTO challenge_log (tool_key, date_raised, question, outcome) VALUES ('jasper.ai','2026-12-01','q','confirmed')").bind().run()).rejects.toThrow();
  });
});

describe.skipIf(!DatabaseSync)("admin form (Basic auth, no JavaScript)", () => {
  it("asks for a login, and refuses a wrong password", async () => {
    const { env } = setup();
    const r = await call(env, "/v1/admin/challenge-log/form");
    expect(r.status).toBe(401);
    expect(r.headers.get("WWW-Authenticate")).toMatch(/^Basic realm=/);
    expect((await call(env, "/v1/admin/challenge-log/form", { headers: { Authorization: basic("wrong") } })).status).toBe(401);
    // The form login doesn't open the JSON API, and the API token doesn't open the form.
    expect((await call(env, "/v1/admin/challenge-log", { headers: { Authorization: basic(TOKEN) } })).status).toBe(401);
    expect((await call(env, "/v1/admin/challenge-log/form", { headers: { "X-Admin-Token": TOKEN } })).status).toBe(401);
  });
  it("serves the form with a CSP that allows only same-origin form posts, no scripts", async () => {
    const { env } = setup();
    const r = await call(env, "/v1/admin/challenge-log/form", { headers: { Authorization: basic(TOKEN) } });
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Security-Policy")).toBe(ADMIN_FORM_CSP);
    expect(ADMIN_FORM_CSP).not.toMatch(/script-src|unsafe/);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(r.headers.get("X-Frame-Options")).toBe("DENY");
    const h = await r.text();
    expect(h).not.toMatch(/<script/i);
    expect(h).toContain('name="robots" content="noindex,nofollow"');
    // Every other route keeps the strict API CSP.
    const other = await call(env, "/v1/admin/challenge-log", { headers: { "X-Admin-Token": TOKEN } });
    expect(other.headers.get("Content-Security-Policy")).toBe(SECURITY_HEADERS["Content-Security-Policy"]);
  });
  it("saves a same-origin form post and escapes what it shows back", async () => {
    const { env, rows } = setup();
    const body = new URLSearchParams({ action: "add", ...good, question: "<img src=x onerror=alert(1)>" });
    const r = await call(env, "/v1/admin/challenge-log/form", { method: "POST", body, headers: { Authorization: basic(TOKEN), Origin: ORIGIN, "Sec-Fetch-Site": "same-origin" } });
    expect(r.status).toBe(201);
    expect(rows()).toHaveLength(1);
    const h = await r.text();
    expect(h).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(h).not.toContain("<img src=x");
  });
  it("refuses a cross-site form post (CSRF), even with the login cached", async () => {
    const { env, rows } = setup();
    const body = new URLSearchParams({ action: "add", ...good });
    const r1 = await call(env, "/v1/admin/challenge-log/form", { method: "POST", body, headers: { Authorization: basic(TOKEN), Origin: "https://evil.example" } });
    expect(r1.status).toBe(403);
    const r2 = await call(env, "/v1/admin/challenge-log/form", { method: "POST", body: new URLSearchParams({ action: "add", ...good }), headers: { Authorization: basic(TOKEN), "Sec-Fetch-Site": "cross-site" } });
    expect(r2.status).toBe(403);
    expect(rows()).toHaveLength(0);
    expect(sameOrigin(new Request(`${ORIGIN}/x`, { method: "POST" }))).toBe(false); // no Origin, no Sec-Fetch-Site
  });
});

describe("private, human-entered only", () => {
  const src = (f: string) => readFileSync(new URL(`./${f}`, HERE), "utf8");
  const files = readdirSync(new URL("./", HERE)).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  it("only challengeLog.ts touches challenge_log; no cron, check, recheck or outreach code does", () => {
    const users = files.filter((f) => /challenge_log/.test(src(f)));
    expect(users).toEqual(["challengeLog.ts"]);
    const importers = files.filter((f) => /from "\.\/challengeLog"/.test(src(f)));
    expect(importers).toEqual(["index.ts"]);
  });
  it("uses only policypeek-db, never the outreach database", () => {
    expect(src("challengeLog.ts")).not.toMatch(/OUTREACH_DB/);
  });
  it("the migration is additive and has its rollback outside migrations/", () => {
    const m = readFileSync(new URL("../migrations/2026-12-02-add-challenge-log.sql", HERE), "utf8");
    expect(m).toMatch(/CREATE TABLE IF NOT EXISTS challenge_log/);
    expect(m).not.toMatch(/\b(DROP|DELETE|UPDATE|ALTER)\b/i);
    expect(readFileSync(new URL("../rollbacks/2026-12-02-add-challenge-log.rollback.sql", HERE), "utf8")).toMatch(/DROP TABLE IF EXISTS challenge_log/);
  });
});
