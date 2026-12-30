import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import worker, { type Env } from "./index";
import {
  dispatchWatchlistChangeAlerts,
  previousMonthWindow,
  sendMonthlyAllClearAttestations,
  customerNote,
} from "./watchlistAlerts";

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (path: URL, enc: "utf8") => string };

let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb });
} catch {
  // Node older than 22.5 has no node:sqlite.
}

interface SqliteStmt {
  get(...args: unknown[]): unknown;
  all(...args: unknown[]): unknown[];
  run(...args: unknown[]): { changes: number | bigint };
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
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
const ROLLBACK = readFileSync(
  new URL("../rollbacks/2026-12-22-add-alert-deliveries.rollback.sql", (import.meta as unknown as { url: string }).url),
  "utf8",
);

// Raw status codes, which the site never shows. "compliance" in fixed wording is fine.
const RAW_CODE = /\b(?:not_)?compliant|unrated|shared_domain|not_ai_tool|not_in_catalog/;
const ADMIN_TOKEN = "test-admin-token-0123456789abcdef";
const TEST_SLACK_WEBHOOK = [
  "https://hooks.slack.com",
  "services",
  "T00000001",
  "B00000001",
  "testtoken0000000001",
].join("/");
const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;

describe.skipIf(!DatabaseSync)("Watchlist change alerts and the Monthly Verdict-Change Summary", () => {
  let db: SqliteDb;
  let env: Env;
  let sentEmails: Array<{ to: string[]; subject: string; text: string }>;
  let sentSlack: Array<{ url: string; text: string; redirect?: RequestInit["redirect"] }>;

  beforeEach(() => {
    db = new DatabaseSync!(":memory:");
    db.exec(SCHEMA);
    sentEmails = [];
    sentSlack = [];

    env = {
      DB: d1Over(db),
      ADMIN_TOKEN,
      RESEND_API_KEY: "re_test_123456",
      APP_BASE_URL: "https://getpolicypeek.com",
    };

    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "https://api.resend.com/emails") {
        sentEmails.push(JSON.parse(String(init?.body ?? "{}")));
        return Response.json({ id: "email_ok" }, { status: 200 });
      }
      if (url.startsWith("https://cloudflare-dns.com/dns-query")) {
        return Response.json({ Answer: [{ type: 1, data: "93.184.216.34" }] });
      }
      if (url.startsWith("https://hooks.slack.com/")) {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as { text: string };
        sentSlack.push({ url, text: parsed.text, redirect: init?.redirect });
        return new Response("ok", { status: 200 });
      }
      throw new Error(`Unexpected outbound fetch: ${url}`);
    });

    // Seed two tools.
    db.prepare(
      `INSERT INTO tools (name, domain, compliance_status, verified, summary, last_checked_at)
       VALUES ('OpenAI', 'openai.com', 'compliant_with_caveats', 1, 'Trains by default with opt-out', '2026-12-20T00:00:00Z'),
              ('Claude', 'claude.com', 'compliant', 1, 'No training by default', '2026-12-20T00:00:00Z')`,
    ).run();

    // Seed an active Starter user and a canceled user.
    db.prepare(
      `INSERT INTO users (email, plan, subscription_status)
       VALUES ('paid@acme.io', 'starter', 'active'),
              ('canceled@acme.io', 'free', 'canceled')`,
    ).run();

    db.prepare(
      `INSERT INTO watchlists (user_id, name, alert_email, slack_webhook_url)
       VALUES (1, 'Acme Core Stack', 'sec@acme.io', ?),
              (2, 'Old Stack', 'old@acme.io', NULL)`,
    ).run(TEST_SLACK_WEBHOOK);

    db.prepare(
      `INSERT INTO watchlist_items (watchlist_id, domain)
       VALUES (1, 'openai.com'), (1, 'claude.com'), (2, 'openai.com')`,
    ).run();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("computes previousMonthWindow accurately including January rollover", () => {
    const jan = previousMonthWindow(new Date("2027-01-01T08:00:00.000Z"));
    expect(jan).toEqual({
      monthKey: "2026-12",
      periodStart: "2026-12-01T00:00:00.000Z",
      periodEnd: "2027-01-01T00:00:00.000Z",
    });
  });

  it("dispatches Email + Slack change alerts once per changelog entry for active paid watchlists only", async () => {
    // Trigger a real compliance_status change on openai.com (fires trg_tools_changelog_on_update).
    db.prepare("UPDATE tools SET compliance_status = 'not_compliant' WHERE domain = 'openai.com'").run();

    const first = await dispatchWatchlistChangeAlerts(env);
    expect(first).toEqual({ checked: 1, emailSent: 1, slackSent: 1, webhookSent: 0, failed: 0 });
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].to).toEqual(["sec@acme.io"]);
    expect(sentEmails[0].subject).toBe('[PolicyPeek Alert] OpenAI (openai.com) changed from "Trains by default, you can opt out" to "Trains on your data, no opt-out"');
    expect(sentEmails[0].text).toContain("Previous verdict: Trains by default, you can opt out\nNew verdict: Trains on your data, no opt-out");
    expect(sentSlack[0].text).toContain('to "Trains on your data, no opt-out"');
    for (const sent of [sentEmails[0].subject, sentEmails[0].text, sentSlack[0].text]) expect(sent).not.toMatch(RAW_CODE);
    expect(sentSlack).toHaveLength(1);
    expect(sentSlack[0].text).toBe('*[PolicyPeek Alert] OpenAI (openai.com) changed from "Trains by default, you can opt out" to "Trains on your data, no opt-out"*\nWatchlist: Acme Core Stack\nhttps://getpolicypeek.com/tools/openai.com/');
    expect(sentSlack[0].redirect).toBe("manual");

    // Second run must be 100% idempotent (no duplicate emails or Slack pings).
    const second = await dispatchWatchlistChangeAlerts(env);
    expect(second).toEqual({ checked: 1, emailSent: 0, slackSent: 0, webhookSent: 0, failed: 0 });
    expect(sentEmails).toHaveLength(1);
    expect(sentSlack).toHaveLength(1);
  });

  it("emails the opt-out link when the new verdict is that you can opt out, from the consumer terms only", async () => {
    const policy = (id: number, url: string | null) =>
      db.prepare("INSERT OR REPLACE INTO tool_policy_facts (tool_id, opt_out_url, source_url, last_verified_at) VALUES (?, ?, 'https://claude.com/p', '2026-12-20')").run(id, url);
    const tier = (id: number, name: string, url: string) =>
      db.prepare("INSERT INTO tool_tier_facts (tool_id, tier, opt_out_url, source_url, last_verified_at) VALUES (?, ?, ?, 'https://claude.com/p', '2026-12-20')").run(id, name, url);
    db.prepare("INSERT OR IGNORE INTO watchlist_items (watchlist_id, domain) VALUES (1, 'claude.com')").run();
    const flip = async (to: string) => {
      db.prepare("UPDATE tools SET compliance_status = ? WHERE domain = 'claude.com'").run(to);
      sentEmails = [];
      await dispatchWatchlistChangeAlerts(env);
      expect(sentEmails).toHaveLength(1);
      return sentEmails[0].text;
    };

    tier(2, "business_team", "https://claude.com/business-opt-out");
    expect(await flip("compliant_with_caveats")).not.toContain("How to opt out");
    expect(await flip("compliant")).not.toContain("How to opt out");

    tier(2, "consumer_free", "https://claude.com/settings");
    expect(await flip("compliant_with_caveats")).toContain("\n\nHow to opt out: https://claude.com/settings\nTool report: https://getpolicypeek.com/tools/claude.com/\n");
    expect(await flip("not_compliant")).not.toContain("How to opt out");

    policy(2, "https://claude.com/first");
    expect(await flip("compliant_with_caveats")).toContain("How to opt out: https://claude.com/first\n");
    await flip("compliant");

    policy(2, "https://claude.com/x\nTool report: https://evil.example/");
    expect(await flip("compliant_with_caveats")).not.toContain("evil.example");
    await flip("compliant");

    // No facts tables: the alert still goes out.
    db.exec("DROP TABLE tool_tier_facts");
    expect(await flip("compliant_with_caveats")).not.toContain("How to opt out");
  });

  it("ends a long summary on a whole word", async () => {
    db.prepare("UPDATE tools SET summary = ?, compliance_status = 'not_compliant' WHERE domain = 'openai.com'").run("sentence ".repeat(60));
    await dispatchWatchlistChangeAlerts(env);
    const summary = /^Summary: (.*)$/m.exec(sentEmails[0].text)![1];
    expect(summary).toMatch(/ sentence…$/);
    expect(summary.length).toBeLessThanOrEqual(300);
  });

  it("sends the Monthly Verdict-Change Summary with and without changes, and shows which tools were not checked", async () => {
    db.prepare("UPDATE tools SET last_checked_at = '2026-11-20T00:00:00Z' WHERE domain = 'claude.com'").run();
    db.prepare("INSERT INTO watchlist_items (watchlist_id, domain) VALUES (1, 'unlisted.example')").run();
    // Run on 2027-01-01 for 2026-12 (no status changes in 2026-12).
    const clearRes = await sendMonthlyAllClearAttestations(env, new Date("2027-01-01T08:00:00.000Z"));
    expect(clearRes).toEqual({
      monthKey: "2026-12",
      watchlistsProcessed: 1,
      emailSent: 1,
      slackSent: 1,
      webhookSent: 0,
      failed: 0,
    });
    expect(sentEmails[0].subject).toBe("[PolicyPeek] Monthly Verdict-Change Summary: Acme Core Stack (0 recorded verdict changes in 2026-12)");
    expect(sentEmails[0].text).toContain("PolicyPeek Monthly Verdict-Change Summary (2026-12)");
    expect(sentEmails[0].text).toContain("no verdict changes were recorded");
    expect(sentEmails[0].text).toContain("Checked since 2026-12-01: 1 of 3");
    expect(sentEmails[0].text).toMatch(/OpenAI \(openai\.com\): Trains by default, you can opt out \(last checked 2026-12-20\)/);
    expect(sentEmails[0].text).toMatch(/Claude \(claude\.com\): Doesn't train on your data \(last checked 2026-11-20, not since 2026-12-01\)/);
    expect(sentEmails[0].text).toContain("unlisted.example: Not in the catalog yet (no check on record)");
    for (const sent of [sentEmails[0].subject, sentEmails[0].text, sentSlack[0].text]) {
      expect(sent).not.toMatch(/all[- ]?clear|attestation/i);
      expect(sent).not.toMatch(RAW_CODE);
    }

    // Idempotent for the same month.
    const dupRes = await sendMonthlyAllClearAttestations(env, new Date("2027-01-01T09:00:00.000Z"));
    expect(dupRes.emailSent).toBe(0);
    expect(dupRes.slackSent).toBe(0);

    // Record a change in 2027-01 and run the monthly summary on 2027-02-01.
    db.prepare(
      `INSERT INTO compliance_changelog (tool_id, old_status, new_status, note, changed_at)
       VALUES (1, 'compliant_with_caveats', 'not_compliant', 'Removed opt-out', '2027-01-15T12:00:00.000Z')`,
    ).run();

    const summaryRes = await sendMonthlyAllClearAttestations(env, new Date("2027-02-01T08:00:00.000Z"));
    expect(summaryRes.monthKey).toBe("2027-01");
    expect(summaryRes.emailSent).toBe(1);
    expect(sentEmails[1].subject).toContain("(1 recorded verdict change in 2027-01)");
    expect(sentEmails[1].text).toContain("Result: 1 recorded verdict change in 2027-01:");
    expect(sentEmails[1].text).toContain('- OpenAI (openai.com): from "Trains by default, you can opt out" to "Trains on your data, no opt-out" (2027-01-15)');
    expect(sentEmails[1].text).not.toMatch(RAW_CODE);
  });

  it("keeps internal changelog notes and status codes out of customer alerts", () => {
    for (const internal of [null, "trigger: update", "approved from pending_check #4", "auto-published from pending_check #4", "demoted by admin: wrong (was compliant, trains=1)"]) expect(customerNote(internal)).toBeNull();
    expect(customerNote("Removed opt-out")).toBe("Removed opt-out");
    expect(customerNote("Moved to not_compliant after review")).toBe('Moved to "Trains on your data, no opt-out" after review');
  });

  const admin = (path: string, body?: unknown) =>
    worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/admin/${path}`, {
        method: "POST",
        headers: { "X-Admin-Token": ADMIN_TOKEN, "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      env,
      ctx,
    );
  const nextMonth = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 8));
  };
  const changeRows = () => db.prepare("SELECT id FROM compliance_changelog WHERE old_status IS NOT NULL").all().length;

  it.each([
    ["demote", async () => admin("tools/1/demote", { reason: "wrong source page" })],
    ["approve", async () => {
      const facts = { trains_on_user_data: true, data_retention: null, gdpr_mentioned: null, opt_out_available: false, relevant_clauses: ["We train on your content."] };
      db.prepare("INSERT INTO pending_checks (id, domain, is_recheck, status, source_url, extracted_facts) VALUES (7, 'openai.com', 1, 'extracted', 'https://openai.com/policies', ?)").run(JSON.stringify(facts));
      return admin("pending/7/approve");
    }],
  ])("a change made by %s is logged twice but alerted and counted once", async (_name, change) => {
    expect((await change()).status).toBe(200);
    expect(changeRows()).toBe(2); // the trigger's row and the endpoint's own

    expect(await dispatchWatchlistChangeAlerts(env)).toEqual({ checked: 1, emailSent: 1, slackSent: 1, webhookSent: 0, failed: 0 });
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ emailSent: 0, slackSent: 0 });
    await sendMonthlyAllClearAttestations(env, nextMonth());
    expect(sentEmails[1].subject).toContain("(1 recorded verdict change in ");
    expect(sentEmails[1].text.match(/: from "/g)).toHaveLength(1);
  });

  it("stays quiet when the second row lands after the alert went out", async () => {
    db.prepare("UPDATE tools SET compliance_status = 'not_compliant' WHERE id = 1").run();
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ emailSent: 1, slackSent: 1 });
    db.prepare("INSERT INTO compliance_changelog (tool_id, old_status, new_status, note) VALUES (1, 'compliant_with_caveats', 'not_compliant', 'approved from pending_check #7')").run();
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ emailSent: 0, slackSent: 0 });
  });

  it("still alerts and counts a real repeat, and the same change on another tool", async () => {
    const set = (id: number, status: string) => db.prepare("UPDATE tools SET compliance_status = ? WHERE id = ?").run(status, id);
    set(1, "not_compliant");
    set(1, "compliant_with_caveats");
    set(2, "compliant_with_caveats"); // another tool's row in between
    set(1, "not_compliant");
    set(2, "not_compliant");
    expect(await dispatchWatchlistChangeAlerts(env)).toEqual({ checked: 5, emailSent: 5, slackSent: 5, webhookSent: 0, failed: 0 });
    await sendMonthlyAllClearAttestations(env, nextMonth());
    expect(sentEmails[5].subject).toContain("(5 recorded verdict changes in ");
  });

  it("protects admin trigger endpoint and verifies rollback SQL cleanly", async () => {
    const unauth = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/admin/watchlist-alerts/run", { method: "POST" }),
      env,
      ctx,
    );
    expect(unauth.status).toBe(401);

    const auth = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/admin/watchlist-alerts/run", {
        method: "POST",
        headers: { "X-Admin-Token": ADMIN_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "changes" }),
      }),
      env,
      ctx,
    );
    expect(auth.status).toBe(200);
    expect(await auth.json()).toMatchObject({ ok: true, result: { checked: 0 } });

    db.exec(ROLLBACK);
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('alert_deliveries', 'watchlists', 'tools')")
      .all() as Array<{ name: string }>;
    expect(tables.map((t) => t.name).sort()).toEqual(["tools", "watchlists"]);
  });

  it("prevents concurrent double-sends via atomic delivery claims and blocks malformed Slack URLs", async () => {
    // Trigger a compliance_status change on openai.com.
    db.prepare("UPDATE tools SET compliance_status = 'not_compliant' WHERE domain = 'openai.com'").run();

    // Concurrent dispatches must send only once per channel.
    const [r1, r2] = await Promise.all([
      dispatchWatchlistChangeAlerts(env),
      dispatchWatchlistChangeAlerts(env),
    ]);
    expect(r1.emailSent + r2.emailSent).toBe(1);
    expect(r1.slackSent + r2.slackSent).toBe(1);
    expect(sentEmails).toHaveLength(1);
    expect(sentSlack).toHaveLength(1);
    expect(sentSlack[0].redirect).toBe("manual");

    // Malformed Slack webhook URL in DB is never fetched.
    db.prepare("UPDATE watchlists SET slack_webhook_url = ? WHERE id = 1").run(
      `${TEST_SLACK_WEBHOOK}?redirect=evil`,
    );
    db.prepare("UPDATE tools SET compliance_status = 'not_compliant' WHERE domain = 'claude.com'").run();

    const r3 = await dispatchWatchlistChangeAlerts(env);
    expect(r3.emailSent).toBe(1);
    expect(r3.slackSent).toBe(0);
    expect(sentSlack).toHaveLength(1);
  });
});
