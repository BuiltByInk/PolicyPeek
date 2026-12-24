// Test helper: the real router over the real schema.sql in node:sqlite.
import type { ToolTierFacts } from "../../../packages/core/src/types.ts";
import { sha256Hex } from "../auth";
import worker from "../index";
import type { Env } from "../index";

const HERE = (import.meta as unknown as { url: string }).url;
const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (path: URL, enc: "utf8") => string };

interface SqliteStmt {
  get(...a: unknown[]): unknown;
  all(...a: unknown[]): unknown[];
  run(...a: unknown[]): { changes: number | bigint };
}
export interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}
const { DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb };

export const readRepo = (path: string) => readFileSync(new URL(`../../../${path}`, HERE), "utf8");

/** `log` collects every statement, so a test can prove what was (not) read. */
export function d1Over(db: SqliteDb, log: string[] = []): D1Database {
  return {
    prepare(sql: string) {
      log.push(sql);
      let args: unknown[] = [];
      const st = {
        bind(...a: unknown[]) {
          if (a.length > 100) throw new Error("D1_ERROR: too many SQL variables");
          args = a;
          return st;
        },
        async first<T>() {
          return (db.prepare(sql).get(...args) as T | undefined) ?? null;
        },
        async all<T>() {
          return { results: db.prepare(sql).all(...args) as T[], success: true, meta: {} };
        },
        async run() {
          return { success: true, meta: { changes: Number(db.prepare(sql).run(...args).changes) } };
        },
      };
      return st;
    },
  } as unknown as D1Database;
}

interface SeedTool {
  status: string;
  trains?: 0 | 1 | null;
  optOut?: 0 | 1 | null;
  shared?: 0 | 1;
}
const TOOLS: Record<string, SeedTool> = {
  "openai.com": { status: "compliant_with_caveats", trains: 1, optOut: 1 },
  "claude.com": { status: "compliant", trains: 0 },
  "ahrefs.com": { status: "not_compliant", trains: 1, optOut: 0 },
  "google.com": { status: "shared_domain_unverified", shared: 1 },
  "vague.ai": { status: "unrated" },
};

export async function setup(opts: { env?: Partial<Env>; schema?: (sql: string) => string } = {}) {
  const db = new DatabaseSync(":memory:");
  const schema = readRepo("backend/schema.sql");
  db.exec(opts.schema ? opts.schema(schema) : schema);
  for (const [domain, t] of Object.entries(TOOLS)) {
    db.prepare(
      `INSERT INTO tools (name, domain, compliance_status, trains_on_user_data, opt_out_available, shared_domain, verified, source_urls, summary, last_checked_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, 'Summary.', '2026-12-20T00:00:00.000Z')`,
    ).run(domain.split(".")[0], domain, t.status, t.trains ?? null, t.optOut ?? null, t.shared ?? 0, JSON.stringify([`https://${domain}/privacy`]));
  }
  for (const [key, tier] of [["free-key", "free"], ["paid-key", "paid"]]) {
    db.prepare("INSERT INTO api_keys (key_hash, tier) VALUES (?, ?)").run(await sha256Hex(key), tier);
  }
  const log: string[] = [];
  const env = { DB: d1Over(db, log), ...opts.env } as Env;
  const pending: Promise<unknown>[] = [];
  /** Waits for the work handed to ctx.waitUntil. */
  const settle = () => Promise.all(pending.splice(0));
  const ctx = { waitUntil: (p: Promise<unknown>) => void pending.push(p), passThroughOnException() {} } as unknown as ExecutionContext;
  const call = (path: string, init: RequestInit = {}) =>
    worker.fetch(new Request(`https://api.getpolicypeek.com${path}`, init), env, ctx) as Promise<Response>;
  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    call(path, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
  return { db, env, ctx, log, call, post, settle };
}

export function seedTier(db: SqliteDb, domain: string, tier: ToolTierFacts["tier"], over: Partial<ToolTierFacts> = {}) {
  const url = `https://${domain}/api-terms`;
  const evidence = { trains_by_default: { quote: "We do not train on API data.", url: [url], checked: "2026-12-01" } };
  db.prepare(
    `INSERT INTO tool_tier_facts (tool_id, tier, trains_by_default, opt_out_available, dpa_available, source_url, last_verified_at, evidence)
     SELECT id, ?, ?, ?, ?, ?, '2026-12-01', ? FROM tools WHERE domain = ?`,
  ).run(tier, over.trains_by_default ?? "no", over.opt_out_available ?? "not_applicable", over.dpa_available ?? "yes", url, JSON.stringify(evidence), domain);
}

export const json = async <T = Record<string, never>>(res: Response) => (await res.json()) as T;
