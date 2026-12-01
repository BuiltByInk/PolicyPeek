import { describe, it, expect, beforeEach } from "vitest";
import type { Env } from "./index";

// Clarification emails (clarify.ts). The two databases are the real schemas in
// in-memory SQLite (node:sqlite, as in submitFlow.e2e.test.ts): policypeek-db
// from schema.sql, and policypeek-outreach from the legacy-table fixture plus
// the new migration file. So the caps, UNIQUE/CHECK constraints and the claim
// statement are tested as SQL, not mocked. Only the email binding is fake.

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (p: URL, enc: "utf8") => string };
interface SqliteStmt {
  get(...a: unknown[]): unknown;
  all(...a: unknown[]): unknown[];
  run(...a: unknown[]): { changes: number | bigint };
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}
let DatabaseSync: (new (p: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (p: string) => SqliteDb });
} catch {
  // Node < 22.5: suite skipped
}

const here = (p: string) => new URL(p, (import.meta as unknown as { url: string }).url);
const SCHEMA = readFileSync(here("../schema.sql"), "utf8");
const LEGACY = readFileSync(here("../test-fixtures/outreach/legacy-schema.sql"), "utf8");
const MIGRATION = readFileSync(here("../migrations/outreach/2026-11-29-clarify-emails.sql"), "utf8");
const ROLLBACK = readFileSync(here("../rollbacks/outreach/2026-11-29-clarify-emails.rollback.sql"), "utf8");
const SEED = readFileSync(here("../migrations/outreach/2026-11-29-clarify-seed.sql"), "utf8");

function d1Over(db: SqliteDb, counter?: { n: number }): D1Database {
  return {
    prepare(sql: string) {
      if (counter) counter.n++;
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

const clarify = await import("./clarify");
const { runClarifySends, planDay, renderEmail, vetAddress, ineligibleReason, FOOTER, DAILY_CAP, AUDIT_FLAGGED_2026_11_10, substanceKey, withoutDates } = clarify;
const worker = (await import("./index")).default;

const ADMIN = "test-admin-token-0123456789abcdef";
const T0 = new Date("2026-12-01T10:00:00.000Z");
const days = (n: number) => new Date(T0.getTime() + n * 86_400_000);

let main: SqliteDb;
let outreach: SqliteDb;
let sent: { to: string; subject: string; text: string; replyTo: string; from: unknown }[];
let sendError: Error | null;
let env: Env;

function makeEnv(over: Partial<Env> = {}): Env {
  return {
    DB: d1Over(main),
    OUTREACH_DB: d1Over(outreach),
    ADMIN_TOKEN: ADMIN,
    OUTREACH_AUTOSEND: "on",
    CLARIFY_EMAIL: {
      async send(m: { to: string; subject: string; text: string; replyTo: string; from: unknown }) {
        if (sendError) throw sendError;
        sent.push(m);
        return { messageId: `<m${sent.length}@test>` };
      },
    } as unknown as SendEmail,
    ...over,
  } as Env;
}

let toolSeq = 0;
function tool(domain: string, status = "compliant_with_caveats", name = domain) {
  toolSeq++;
  main.prepare(
    `INSERT INTO tools (name, domain, compliance_status, verified, source_urls, created_at) VALUES (?, ?, ?, 1, '[]', ?)`
  ).run(name, domain, status, `2026-10-${String(10 + (toolSeq % 18)).padStart(2, "0")}T00:00:00.000Z`);
}
function setVerdict(domain: string, status: string) {
  main.prepare(`UPDATE tools SET compliance_status = ? WHERE domain = ?`).run(status, domain);
}

function queue(domain: string, over: Record<string, unknown> = {}): number {
  const row: Record<string, unknown> = {
    tool_name: domain.split(".")[0].replace(/^./, (c) => c.toUpperCase()),
    domain,
    role_address: `privacy@${domain}`,
    address_source_url: `https://${domain}/privacy`,
    address_verified_by: "Elliot",
    address_verified_at: "2026-11-29",
    summary_line: "Trains on customer content by default; an opt-out is offered in settings.",
    policy_quote: "We may use your content to train our models.",
    policy_source_url: `https://${domain}/privacy`,
    question_text: "Is customer content used to train models by default, and can users opt out?",
    verdict_at_queue: "compliant_with_caveats",
    policy_version: "2026-10-28",
    ...over,
  };
  const cols = Object.keys(row);
  const r = outreach
    .prepare(`INSERT INTO clarify_queue (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")}) RETURNING id`)
    .get(...cols.map((c) => row[c])) as { id: number };
  return r.id;
}
const qrow = (id: number) => outreach.prepare(`SELECT * FROM clarify_queue WHERE id = ?`).get(id) as Record<string, unknown>;
const liveLog = () => outreach.prepare(`SELECT * FROM clarify_send_log WHERE mode = 'live' ORDER BY id`).all() as Record<string, unknown>[];

function admin(path: string, init: RequestInit = {}) {
  return worker.fetch(
    new Request(`https://api.getpolicypeek.com${path}`, {
      ...init,
      headers: { "X-Admin-Token": ADMIN, "content-type": "application/json", ...(init.headers ?? {}) },
    }),
    env,
    { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext
  );
}

describe.skipIf(!DatabaseSync)("clarification emails", () => {
  beforeEach(() => {
    main = new DatabaseSync!(":memory:");
    main.exec(SCHEMA);
    outreach = new DatabaseSync!(":memory:");
    outreach.exec(LEGACY);
    outreach.exec(MIGRATION);
    sent = [];
    sendError = null;
    toolSeq = 0;
    env = makeEnv();
  });

  describe("kill switch", () => {
    for (const v of [undefined, "off", "OFF", "yes", "true", "1", ""]) {
      it(`OUTREACH_AUTOSEND=${JSON.stringify(v)} sends nothing and touches no database`, async () => {
        tool("acme.ai");
        queue("acme.ai");
        const touches = { n: 0 };
        const e = makeEnv({ OUTREACH_AUTOSEND: v, OUTREACH_DB: d1Over(outreach, touches), DB: d1Over(main, touches) });
        const r = await runClarifySends(e, T0);
        expect(r.mode).toBe("off");
        expect(sent).toHaveLength(0);
        expect(touches.n).toBe(0);
      });
    }

    it("the default in wrangler.toml is off", () => {
      const toml = readFileSync(here("../wrangler.toml"), "utf8");
      expect(toml).toMatch(/\[vars\]\s*\nOUTREACH_AUTOSEND = "off"/);
    });

    it("on without the send binding sends nothing", async () => {
      tool("acme.ai");
      queue("acme.ai");
      const r = await runClarifySends(makeEnv({ CLARIFY_EMAIL: undefined }), T0);
      expect(r.reason).toBe("no CLARIFY_EMAIL binding");
      expect(liveLog()).toHaveLength(0);
    });

    it("a failed read sends nothing (fail closed)", async () => {
      tool("acme.ai");
      queue("acme.ai");
      outreach.exec("DROP TABLE card_gate");
      const r = await runClarifySends(env, T0);
      expect(r.reason).toBe("read_failed");
      expect(sent).toHaveLength(0);
    });
  });

  describe("cap of 5 a UTC day", () => {
    it("sends 5 of 8 eligible, and a second run the same day sends none", async () => {
      for (let i = 1; i <= 8; i++) {
        tool(`tool${i}.ai`);
        queue(`tool${i}.ai`);
      }
      const r1 = await runClarifySends(env, T0);
      expect(r1.sent).toHaveLength(5);
      expect(r1.skipped!.filter((s) => s.reason === "daily_cap")).toHaveLength(3);
      const r2 = await runClarifySends(env, new Date(T0.getTime() + 3_600_000));
      expect(r2.sent).toHaveLength(0);
      expect(sent).toHaveLength(5);
      expect(liveLog().map((l) => l.slot)).toEqual([1, 2, 3, 4, 5]);
      // next UTC day: the other 3 go
      const r3 = await runClarifySends(env, days(1));
      expect(r3.sent).toHaveLength(3);
    });

    it("counts the policypeek-outreach Worker's sends today against the same 5", async () => {
      outreach.exec(`INSERT INTO outreach_contacts (id, tool_slug, tool_name, tool_domain, kind, contact_email, role, contact_source_url, policy_url, policy_label, question_text, vetted_by, vetted_at)
        VALUES (1, 'other.ai', 'Other', 'other.ai', 'held', 'privacy@other.ai', 'privacy', 'https://other.ai/p', 'https://other.ai/p', 'p', 'q', 'E', '2026-11-01')`);
      outreach.exec(`INSERT INTO outreach_sends (contact_id, tool_slug, contact_email, recipient_domain, kind, status, claimed_at)
        VALUES (1, 'other.ai', 'privacy@other.ai', 'other.ai', 'initial', 'sent', '2026-12-01T09:00:00.000Z'),
               (1, 'other.ai', 'privacy@other.ai', 'other.ai', 'followup', 'claimed', '2026-12-01T09:01:00.000Z')`);
      for (let i = 1; i <= 6; i++) {
        tool(`tool${i}.ai`);
        queue(`tool${i}.ai`);
      }
      const r = await runClarifySends(env, T0);
      expect(r.used_today_legacy_sender).toBe(2);
      expect(r.sent).toHaveLength(3);
    });

    it("the claim refuses a 6th even if the planner is wrong (database-level cap)", async () => {
      for (let i = 1; i <= 6; i++) {
        tool(`tool${i}.ai`);
        queue(`tool${i}.ai`);
      }
      await runClarifySends(env, T0);
      expect(() =>
        outreach.prepare(
          `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
           VALUES (6, 'tool6.ai', 'v', 'initial', 'live', 'claimed', '2026-12-01', 6, 'privacy@tool6.ai', 's', 'now')`
        ).run()
      ).toThrow(/CHECK/);
      expect(() =>
        outreach.prepare(
          `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
           VALUES (6, 'tool6.ai', 'v', 'initial', 'live', 'claimed', '2026-12-01', 3, 'privacy@tool6.ai', 's', 'now')`
        ).run()
      ).toThrow(/UNIQUE/);
    });

    it("the literals in the claim SQL match the exported caps", () => {
      const src = readFileSync(here("./clarify.ts"), "utf8");
      const claim = src.slice(src.indexOf("const Q_CLAIM"), src.indexOf("const Q_LOG_SENT"));
      expect(claim).toContain(`'sent')) < ${DAILY_CAP}`);
      expect(claim).toContain(`'sent')) < ${clarify.MAX_EMAILS_PER_VERSION}`);
      expect(MIGRATION).toContain(`slot BETWEEN 1 AND ${DAILY_CAP}`);
    });

    it("never emails one company twice in one run", async () => {
      tool("acme.ai");
      queue("acme.ai", { policy_version: "2026-10-01" });
      // A real policy change (different quote), so it isn't a date-only repeat.
      queue("acme.ai", { policy_version: "2026-11-01", policy_quote: "We train our models on your content unless you opt out." });
      const r = await runClarifySends(env, T0);
      expect(r.sent).toHaveLength(1);
      expect(r.skipped!.map((s) => s.reason)).toContain("one_email_per_company_per_day");
    });

    it("priority: most-viewed first, then newest tools", async () => {
      for (const d of ["a.ai", "b.ai", "c.ai", "d.ai", "e.ai", "f.ai", "g.ai"]) tool(d);
      main.exec(`UPDATE tools SET created_at = '2026-11-20T00:00:00.000Z' WHERE domain = 'g.ai'`);
      queue("a.ai");
      queue("b.ai", { view_rank: 2 });
      queue("c.ai");
      queue("d.ai", { view_rank: 1 });
      queue("e.ai");
      queue("f.ai");
      queue("g.ai");
      const { planned } = await planDay(env, T0);
      expect(planned.map((p) => p.domain).slice(0, 3)).toEqual(["d.ai", "b.ai", "g.ai"]);
      expect(planned).toHaveLength(5);
    });
  });

  describe("follow-up timing", () => {
    it("one follow-up at 14 days, threaded as Re:, then nothing more", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      await runClarifySends(env, T0);
      expect(qrow(id).status).toBe("sent");
      await runClarifySends(env, days(13));
      expect(sent).toHaveLength(1);
      const r = await runClarifySends(env, days(14));
      expect(r.sent).toEqual([expect.objectContaining({ queue_id: id, kind: "followup" })]);
      expect(sent[1].subject).toBe("Re: Quick question about Acme's AI training policy");
      expect(sent[1].text).toContain("following up once on my email of 1 December 2026");
      expect(qrow(id).status).toBe("followed_up");
      for (const n of [15, 30, 60]) await runClarifySends(env, days(n));
      expect(sent).toHaveLength(2);
    });

    it("no follow-up once Elliot marks it replied (via the admin endpoint)", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      await runClarifySends(env, T0);
      const res = await admin(`/v1/admin/clarify/queue/${id}/replied`, { method: "POST" });
      expect(res.status).toBe(200);
      await runClarifySends(env, days(14));
      expect(sent).toHaveLength(1);
      expect(qrow(id).status).toBe("replied");
    });

    it("never more than 2 emails per company per policy version, even across queue rows", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      await runClarifySends(env, T0);
      await runClarifySends(env, days(14));
      expect(() => queue("acme.ai", { role_address: "dpo@acme.ai" })).toThrow(/UNIQUE/);
      expect(() =>
        outreach.prepare(
          `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
           VALUES (?, 'acme.ai', '2026-10-28', 'followup', 'live', 'claimed', '2026-12-30', 1, 'privacy@acme.ai', 's', 'now')`
        ).run(id)
      ).toThrow(/UNIQUE/);
    });

    // Elliot, 1 Dec 2026: a policy whose only change is the date bump is not a change.
    describe("date-only changes are not a new policy version", () => {
      it("a re-queued row that differs only by policy_version (last-checked date) is never emailed", async () => {
        tool("acme.ai");
        const first = queue("acme.ai");
        await runClarifySends(env, T0);
        await runClarifySends(env, days(14));
        expect(sent).toHaveLength(2);
        const second = queue("acme.ai", { policy_version: "2026-12-10" });
        const r = await runClarifySends(env, days(30));
        expect(sent).toHaveLength(2);
        expect(r.skipped).toContainEqual(expect.objectContaining({ queue_id: second, reason: `date_only_change_of_row_${first}` }));
        await runClarifySends(env, days(44));
        expect(sent).toHaveLength(2);
      });

      it("still blocked when the earlier row was stopped or replied, not just sent", async () => {
        tool("acme.ai");
        const first = queue("acme.ai");
        outreach.prepare(`UPDATE clarify_queue SET status = 'stopped', stopped_at = 'x' WHERE id = ?`).run(first);
        outreach.prepare(`DELETE FROM suppressions`).run();
        queue("acme.ai", { policy_version: "2026-12-10" });
        await runClarifySends(env, T0);
        expect(sent).toHaveLength(0);
      });

      it("dates inside the quote, a trailing slash or #fragment on the source don't make a new version", async () => {
        tool("acme.ai");
        const first = queue("acme.ai", { policy_quote: "Last updated: 1 October 2026. We may use your content to train our models." });
        outreach.prepare(`UPDATE clarify_queue SET status = 'replied', sent_at = 'x', replied_at = 'x' WHERE id = ?`).run(first);
        const second = queue("acme.ai", {
          policy_version: "2026-12-10",
          policy_quote: "Last updated: November 30, 2026. We may use your content to train our models.",
          policy_source_url: "https://acme.ai/privacy/#training",
        });
        const r = await runClarifySends(env, T0);
        expect(sent).toHaveLength(0);
        expect(r.skipped).toContainEqual(expect.objectContaining({ queue_id: second, reason: `date_only_change_of_row_${first}` }));
      });

      it("a real change (new quote, new source page or new verdict) is a new version and can be emailed", async () => {
        tool("acme.ai");
        const first = queue("acme.ai");
        outreach.prepare(`UPDATE clarify_queue SET status = 'replied', sent_at = 'x', replied_at = 'x' WHERE id = ?`).run(first);
        queue("acme.ai", { policy_version: "2026-12-10", policy_quote: "We do not use your content to train our models unless you opt in." });
        await runClarifySends(env, T0);
        expect(sent).toHaveLength(1);
      });

      it("of two queued rows that differ only by date, only the earliest is ever sent", async () => {
        tool("acme.ai");
        const first = queue("acme.ai");
        const second = queue("acme.ai", { policy_version: "2026-12-10" });
        const r = await runClarifySends(env, T0);
        expect(r.sent.map((x) => x.queue_id)).toEqual([first]);
        expect(r.skipped).toContainEqual(expect.objectContaining({ queue_id: second, reason: `date_only_change_of_row_${first}` }));
      });

      it("the claim refuses it even if the planner is bypassed (exact-text database check)", async () => {
        tool("acme.ai");
        queue("acme.ai");
        const second = queue("acme.ai", { policy_version: "2026-12-10" });
        const claim = outreach.prepare(
          `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
           SELECT q.id, q.domain, q.policy_version, 'initial', 'live', 'claimed', '2026-12-01', 1, q.role_address, 's', 'now'
           FROM clarify_queue q WHERE q.id = ?
             AND NOT EXISTS (SELECT 1 FROM clarify_queue o WHERE o.domain = q.domain AND o.id < q.id AND o.policy_quote = q.policy_quote
               AND o.policy_source_url = q.policy_source_url AND o.verdict_at_queue = q.verdict_at_queue)`
        );
        expect(Number(claim.run(second).changes)).toBe(0);
        expect(clarify.__Q_CLAIM_FOR_TESTS).toContain("o.id < q.id AND o.policy_quote = q.policy_quote");
      });

      it("withoutDates / substanceKey", () => {
        expect(withoutDates("Effective from 8th September 2026. We train.")).toBe(withoutDates("Effective from 1 December 2026. We train."));
        expect(withoutDates("Updated 2026-11-30: we train")).toBe(withoutDates("Updated 30/11/2026: we train"));
        expect(withoutDates("We may use your content")).toBe("we may use your content");
        const base = { domain: "acme.ai", policy_quote: "We train.", policy_source_url: "https://acme.ai/p", verdict_at_queue: "compliant" };
        expect(substanceKey(base)).toBe(substanceKey({ ...base, policy_source_url: "https://www.acme.ai/p/#x" }));
        expect(substanceKey(base)).not.toBe(substanceKey({ ...base, verdict_at_queue: "not_compliant" }));
        expect(substanceKey(base)).not.toBe(substanceKey({ ...base, policy_quote: "We don't train." }));
        expect(substanceKey(base)).not.toBe(substanceKey({ ...base, domain: "other.ai" }));
      });
    });

    it("a send that errors is never retried and still counts", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      sendError = new Error("timeout");
      const r = await runClarifySends(env, T0);
      expect(r.failed).toHaveLength(1);
      sendError = null;
      await runClarifySends(env, days(1));
      expect(sent).toHaveLength(0);
      expect(liveLog()).toEqual([expect.objectContaining({ queue_id: id, status: "failed" })]);
    });

    it("a bounce stops the row and suppresses the address", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      sendError = new Error("recipient rejected: mailbox unavailable");
      await runClarifySends(env, T0);
      expect(qrow(id).status).toBe("stopped");
      expect(outreach.prepare(`SELECT reason FROM suppressions WHERE value = 'privacy@acme.ai'`).get()).toEqual({ reason: "bounce" });
    });
  });

  describe("suppression", () => {
    it("a suppressed address, tool domain or address domain is never emailed", async () => {
      tool("a.ai");
      tool("b.ai");
      tool("notion.so");
      queue("a.ai");
      queue("b.ai");
      queue("notion.so", { role_address: "privacy@makenotion.com", address_domain_exception: "Notion Labs' own address" });
      outreach.exec(`INSERT INTO suppressions (kind, value, reason) VALUES ('address', 'PRIVACY@a.ai', 'objection'), ('domain', 'b.ai', 'manual'), ('domain', 'makenotion.com', 'manual')`);
      const r = await runClarifySends(env, T0);
      expect(sent).toHaveLength(0);
      expect(r.skipped!.map((s) => s.reason)).toEqual(["suppressed", "suppressed", "suppressed"]);
    });

    it("the claim re-checks suppression at send time", async () => {
      tool("acme.ai");
      queue("acme.ai");
      const { planned } = await planDay(env, T0);
      expect(planned).toHaveLength(1);
      outreach.exec(`INSERT INTO suppressions (kind, value, reason) VALUES ('domain', 'acme.ai', 'objection')`);
      const r = await runClarifySends(env, T0);
      expect(r.sent).toHaveLength(0);
    });

    it("marking a row stopped suppresses address + domain, so a re-queued version is blocked too", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      await runClarifySends(env, T0);
      const res = await admin(`/v1/admin/clarify/queue/${id}/stopped`, { method: "POST" });
      expect(res.status).toBe(200);
      queue("acme.ai", { policy_version: "2026-12-05" });
      const r = await runClarifySends(env, days(20));
      expect(sent).toHaveLength(1);
      expect(r.skipped!.every((s) => s.reason === "suppressed")).toBe(true);
    });

    it("skips companies the policypeek-outreach Worker already has", async () => {
      tool("calendly.com");
      queue("calendly.com");
      outreach.exec(`INSERT INTO outreach_contacts (tool_slug, tool_name, tool_domain, kind, contact_email, role, contact_source_url, policy_url, policy_label, question_text, vetted_by, vetted_at)
        VALUES ('calendly.com', 'Calendly', 'calendly.com', 'held', 'privacy@calendly.com', 'privacy', 'https://calendly.com/p', 'https://calendly.com/p', 'p', 'q', 'E', '2026-11-01')`);
      const r = await runClarifySends(env, T0);
      expect(r.skipped).toEqual([expect.objectContaining({ reason: "already_in_policypeek_outreach" })]);
    });
  });

  describe("dry run", () => {
    it("logs what it would send, sends nothing, and doesn't use up the cap", async () => {
      for (let i = 1; i <= 6; i++) {
        tool(`tool${i}.ai`);
        queue(`tool${i}.ai`);
      }
      const r = await runClarifySends(makeEnv({ OUTREACH_AUTOSEND: "dry_run" }), T0);
      expect(r.mode).toBe("dry_run");
      expect(r.planned).toHaveLength(5);
      expect(sent).toHaveLength(0);
      const dry = outreach.prepare(`SELECT slot, status FROM clarify_send_log WHERE mode = 'dry_run'`).all();
      expect(dry).toHaveLength(5);
      expect(dry.every((d) => (d as { slot: null }).slot === null)).toBe(true);
      expect(outreach.prepare(`SELECT COUNT(*) AS n FROM clarify_queue WHERE status = 'queued'`).get()).toEqual({ n: 6 });
      const live = await runClarifySends(env, T0);
      expect(live.sent).toHaveLength(5);
    });

    it("the preview endpoint writes nothing", async () => {
      tool("acme.ai");
      queue("acme.ai");
      const res = await admin("/v1/admin/clarify/preview");
      const body = (await res.json()) as { planned: unknown[] };
      expect(body.planned).toHaveLength(1);
      expect(outreach.prepare(`SELECT COUNT(*) AS n FROM clarify_send_log`).get()).toEqual({ n: 0 });
      expect(qrow(1).last_skip_reason).toBeNull();
    });
  });

  describe("audit-flagged cards", () => {
    it("ChatGPT, Notion, HeyGen, Perplexity and Intercom are on the 10 Nov list", () => {
      for (const d of ["openai.com", "notion.com", "heygen.com", "perplexity.ai", "intercom.com"]) {
        expect(AUDIT_FLAGGED_2026_11_10.has(d), d).toBe(true);
      }
      expect(AUDIT_FLAGGED_2026_11_10.has("deepseek.com")).toBe(false);
    });

    it("excluded until Elliot re-approves the current verdict; a later verdict change excludes it again", async () => {
      tool("openai.com", "compliant_with_caveats", "ChatGPT");
      const id = queue("openai.com", { tool_name: "ChatGPT" });
      let plan = await planDay(env, T0);
      expect(plan.skipped).toEqual([expect.objectContaining({ queue_id: id, reason: "audit_flagged_awaiting_reapproval" })]);

      const bad = await admin("/v1/admin/clarify/reapprovals", { method: "POST", body: JSON.stringify({ domain: "openai.com", verdict: "compliant" }) });
      expect(bad.status).toBe(409);
      const ok = await admin("/v1/admin/clarify/reapprovals", { method: "POST", body: JSON.stringify({ domain: "openai.com", verdict: "compliant_with_caveats" }) });
      expect(ok.status).toBe(200);
      plan = await planDay(env, T0);
      expect(plan.planned.map((p) => p.queue_id)).toEqual([id]);

      setVerdict("openai.com", "not_compliant");
      plan = await planDay(env, T0);
      expect(plan.planned).toHaveLength(0);
      expect(plan.skipped[0].reason).toMatch(/^verdict_changed_since_queued/);
    });

    it("a card flagged in OUTREACH_DB card_gate is excluded even if not on the static list", async () => {
      tool("newtool.ai");
      queue("newtool.ai");
      outreach.exec(`INSERT INTO card_gate (tool_slug, flagged, passes, gate_reason, flag_source) VALUES ('newtool.ai#feature', 1, 0, 'x', 'audit')`);
      const plan = await planDay(env, T0);
      expect(plan.skipped[0].reason).toBe("audit_flagged_awaiting_reapproval");
    });

    it("shared-domain and not-an-AI-tool cards are never emailed", async () => {
      tool("example-shared.com", "shared_domain_unverified");
      queue("example-shared.com", { verdict_at_queue: "shared_domain_unverified" });
      const plan = await planDay(env, T0);
      expect(plan.skipped[0].reason).toBe("verdict_shared_domain_unverified");
    });

    it("a tool that isn't in the published catalog is never emailed", async () => {
      queue("ghost.ai");
      const plan = await planDay(env, T0);
      expect(plan.skipped[0].reason).toBe("not_in_published_catalog");
    });
  });

  describe("recipient rules", () => {
    const base = {
      domain: "acme.ai",
      address_source_url: "https://acme.ai/privacy",
      address_verified_by: "Elliot",
      address_verified_at: "2026-11-29",
      address_domain_exception: null,
      support_fallback: 0,
    };
    it.each([
      ["privacy@acme.ai", true],
      ["dpo@acme.ai", true],
      ["dataprotection@acme.ai", true],
      ["legal@acme.ai", true],
      ["compliance@acme.ai", true],
      ["jane.smith@acme.ai", false],
      ["jane@acme.ai", false],
      ["data@acme.ai", false],
      ["support@acme.ai", false],
      ["privacy@gmail.com", false],
      ["privacy@acme.ai\r\nBcc: x@y.z", false],
      ["Privacy <privacy@acme.ai>", false],
    ])("%s -> %s", (addr, ok) => {
      expect(vetAddress({ ...base, role_address: addr }).ok).toBe(ok);
    });
    it("support@ only with support_fallback = 1", () => {
      expect(vetAddress({ ...base, role_address: "support@acme.ai", support_fallback: 1 }).ok).toBe(true);
    });
    it("unverified address is refused", () => {
      expect(vetAddress({ ...base, role_address: "privacy@acme.ai", address_verified_by: null })).toEqual({ ok: false, reason: "address_not_verified" });
    });
    it("address on another domain needs a recorded exception; source must be the company's own site", () => {
      expect(vetAddress({ ...base, role_address: "privacy@acmeinc.com" }).ok).toBe(false);
      expect(vetAddress({ ...base, role_address: "privacy@acmeinc.com", address_domain_exception: "parent company" }).ok).toBe(true);
      expect(vetAddress({ ...base, role_address: "privacy@acme.ai", address_source_url: "https://rocketreach.co/acme" })).toEqual({
        ok: false,
        reason: "address_source_not_company_site",
      });
      expect(vetAddress({ ...base, role_address: "privacy@acme.ai", address_source_url: "http://acme.ai/privacy" }).ok).toBe(false);
    });
  });

  describe("template", () => {
    beforeEach(() => tool("acme.ai"));
    const row = () => qrow(queue("acme.ai", { tool_name: "Acme" })) as unknown as Parameters<typeof renderEmail>[0];

    it("subject, body shape, footer, Reply-To and From", async () => {
      queue("acme.ai", { tool_name: "Acme" });
      await runClarifySends(env, T0);
      const m = sent[0];
      expect(m.subject).toBe("Quick question about Acme's AI training policy");
      expect(m.replyTo).toBe("elliotink@pm.me");
      expect(m.from).toEqual({ email: "privacy@mail.getpolicypeek.com", name: "Elliot Inkley, PolicyPeek" });
      expect(m.to).toBe("privacy@acme.ai");
      expect(m.text).toContain('Your policy says: "We may use your content to train our models."');
      expect(m.text).toContain("Source: https://acme.ai/privacy");
      expect(m.text).toContain("Our entry: https://getpolicypeek.com/tools/acme.ai/");
      expect(m.text).toContain("Our question: Is customer content used to train models by default, and can users opt out?");
      expect(m.text.endsWith(FOOTER)).toBe(true);
      expect(FOOTER).toBe("Sent by Elliot Inkley, PolicyPeek (getpolicypeek.com). Reply 'stop' and we won't email again.");
      expect(m.text.split(/\s+/).length).toBeLessThan(160);
    });

    it("only links to the card and the company's own policy page", () => {
      const links = renderEmail(row(), "initial").text.match(/https?:\/\/\S+/g);
      expect(links).toEqual(["https://acme.ai/privacy", "https://getpolicypeek.com/tools/acme.ai/"]);
    });

    it.each([
      ["question_text", "Would you like our £495 review?"],
      ["question_text", "Is this a GDPR breach?"],
      ["summary_line", "See https://inkllm.co.uk/ for more"],
      ["summary_line", "Acme is not compliant."],
      ["question_text", "Can we book a call?"],
      ["policy_source_url", "https://evil.example/privacy"],
      ["question_text", "Fill {placeholder}"],
    ])("refuses %s = %s", (field, value) => {
      const r = { ...row(), [field]: value };
      expect(() => renderEmail(r, "initial")).toThrow(clarify.TemplateError);
    });

    it("never truncates a long quote: the row is skipped instead", async () => {
      const id = queue("acme.ai", { policy_version: "v2", policy_quote: "x ".repeat(400) });
      const { skipped } = await planDay(env, T0);
      expect(skipped.find((s) => s.queue_id === id)?.reason).toBe("template: policy_quote_too_long");
    });

    it("UK English in the fixed copy", () => {
      const t = renderEmail(row(), "initial").text.toLowerCase();
      for (const us of ["color", "organization", "analyze", "behavior"]) expect(t).not.toContain(us);
    });
  });

  describe("admin endpoints", () => {
    it("need the admin token", async () => {
      const res = await worker.fetch(
        new Request("https://api.getpolicypeek.com/v1/admin/clarify/preview"),
        env,
        { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext
      );
      expect(res.status).toBe(401);
    });

    it("records a confirmation with Elliot's approval flag", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      const quote = "  We do not train on customer content. Users can't opt in.  ";
      const res = await admin("/v1/admin/clarify/confirmations", {
        method: "POST",
        body: JSON.stringify({ domain: "acme.ai", company: "Acme Ltd", confirmed_on: "2026-12-03", quote, queue_id: id }),
      });
      expect(res.status).toBe(201);
      const { id: cid } = (await res.json()) as { id: number };
      expect(outreach.prepare(`SELECT quote, approved FROM clarify_confirmations WHERE id = ?`).get(cid)).toEqual({ quote, approved: 0 });
      const ap = await admin(`/v1/admin/clarify/confirmations/${cid}/approve`, { method: "POST" });
      expect(ap.status).toBe(200);
      expect(outreach.prepare(`SELECT approved FROM clarify_confirmations WHERE id = ?`).get(cid)).toEqual({ approved: 1 });
    });

    it("rejects a confirmation without a date or quote", async () => {
      const res = await admin("/v1/admin/clarify/confirmations", {
        method: "POST",
        body: JSON.stringify({ domain: "acme.ai", company: "Acme", confirmed_on: "3 Dec", quote: "x" }),
      });
      expect(res.status).toBe(400);
    });

    it("can't mark a never-sent row replied", async () => {
      tool("acme.ai");
      const id = queue("acme.ai");
      const res = await admin(`/v1/admin/clarify/queue/${id}/replied`, { method: "POST" });
      expect(res.status).toBe(409);
    });
  });

  describe("cron wiring", () => {
    it("runs only on the 10:00 UTC tick of the */15 trigger", async () => {
      tool("acme.ai");
      queue("acme.ai");
      const waits: Promise<unknown>[] = [];
      const ctx = { waitUntil: (p: Promise<unknown>) => waits.push(p), passThroughOnException() {} } as unknown as ExecutionContext;
      for (const t of ["2026-12-01T09:45:00Z", "2026-12-01T10:15:00Z", "2026-12-01T04:00:00Z"]) {
        await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.parse(t) } as ScheduledController, env, ctx);
      }
      await Promise.allSettled(waits);
      expect(sent).toHaveLength(0);
      await worker.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.parse("2026-12-01T10:00:00Z") } as ScheduledController, env, ctx);
      await Promise.allSettled(waits);
      expect(sent).toHaveLength(1);
    });
  });

  describe("migration and seed files", () => {
    it("rollback removes only clarify_* and keeps suppressions", () => {
      outreach.exec(`INSERT INTO suppressions (kind, value, reason) VALUES ('domain', 'x.ai', 'manual')`);
      outreach.exec(ROLLBACK);
      const names = (outreach.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as { name: string }[]).map((n) => n.name);
      expect(names.filter((n) => n.startsWith("clarify_"))).toEqual([]);
      expect(names).toContain("suppressions");
      expect(outreach.prepare(`SELECT COUNT(*) AS n FROM suppressions`).get()).toEqual({ n: 1 });
    });

    it("the migration is a no-op on the existing suppressions table", () => {
      const fresh = new DatabaseSync!(":memory:");
      fresh.exec(LEGACY);
      fresh.exec(`INSERT INTO suppressions (kind, value, reason) VALUES ('domain', 'asana.com', 'objection')`);
      fresh.exec(MIGRATION);
      expect(fresh.prepare(`SELECT COUNT(*) AS n FROM suppressions`).get()).toEqual({ n: 1 });
    });

    it("the seed loads, every address is a role address on a company page, and none is pre-verified", () => {
      outreach.exec(SEED);
      const rows = outreach.prepare(`SELECT * FROM clarify_queue ORDER BY id`).all() as Record<string, unknown>[];
      expect(rows).toHaveLength(15);
      expect(rows.slice(0, 6).map((r) => r.domain)).toEqual(["openai.com", "deepseek.com", "notion.com", "heygen.com", "perplexity.ai", "intercom.com"]);
      for (const r of rows) {
        expect(r.address_verified_by, String(r.domain)).toBeNull();
        expect(vetAddress({ ...(r as Record<string, unknown>), address_verified_by: "x", address_verified_at: "x" } as never).ok, String(r.domain)).toBe(true);
        expect(() => renderEmail(r as never, "initial"), String(r.domain)).not.toThrow();
      }
    });

    it("Granola uses privacy@granola.so from its own privacy policy, with a domain exception", () => {
      outreach.exec(SEED);
      const g = outreach.prepare(`SELECT * FROM clarify_queue WHERE domain = 'granola.ai'`).get() as Record<string, unknown>;
      expect(g.role_address).toBe("privacy@granola.so");
      expect(g.address_source_url).toBe("https://docs.granola.ai/help-center/policies/privacy-policy");
      expect(String(g.address_domain_exception ?? "")).toMatch(/granola\.so/);
      const ok = vetAddress({ ...(g as Record<string, unknown>), address_verified_by: "x", address_verified_at: "x" } as never);
      expect(ok).toEqual({ ok: true, address: "privacy@granola.so", addressDomain: "granola.so" });
      expect(vetAddress({ ...(g as Record<string, unknown>), address_domain_exception: null, address_verified_by: "x", address_verified_at: "x" } as never))
        .toEqual({ ok: false, reason: "address_domain_mismatch" });
    });

    it("the rollback file sits in backend/rollbacks/, not under migrations/", () => {
      expect(() => readFileSync(here("../migrations/outreach/2026-11-29-clarify-emails.rollback.sql"), "utf8")).toThrow();
      expect(ROLLBACK).toMatch(/DROP TABLE IF EXISTS clarify_queue/);
    });
  });

  it("ineligibleReason is pure (no DB) for a well-formed row", () => {
    const ctx = {
      tools: new Map([["acme.ai", { domain: "acme.ai", name: "Acme", compliance_status: "compliant", created_at: "" }]]),
      flagged: new Set<string>(),
      reapprovals: new Map(),
      suppressedAddresses: new Set<string>(),
      suppressedDomains: new Set<string>(),
      legacyDomains: new Set<string>(),
      legacyAddresses: new Set<string>(),
      liveLog: [],
    };
    tool("acme.ai", "compliant");
    const r = qrow(queue("acme.ai", { verdict_at_queue: "compliant" })) as never;
    expect(ineligibleReason(r, "initial", ctx, T0)).toBeNull();
  });
});
