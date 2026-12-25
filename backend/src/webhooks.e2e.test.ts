import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "./auth";
import worker, { type Env } from "./index";
import { dispatchWatchlistChangeAlerts, sendMonthlyAllClearAttestations } from "./watchlistAlerts";
import { sendWebhook, signWebhookBody, validateWebhookUrl, webhookPayload, webhookTarget, type WebhookMessage, type WebhookType } from "./webhooks";

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const NODE_CRYPTO: string = "node:crypto";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (path: URL, enc: "utf8") => string };
const { createHmac } = (await import(NODE_CRYPTO)) as { createHmac: (alg: string, key: string) => { update(s: string): { digest(enc: "hex"): string } } };

interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): { get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[]; run(...a: unknown[]): { changes: number | bigint } };
}
let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb });
} catch {
  // Node older than 22.5 has no node:sqlite.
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
        first: async () => db.prepare(sql).get(...args) ?? null,
        all: async () => ({ results: db.prepare(sql).all(...args), success: true, meta: {} }),
        run: async () => ({ success: true, meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
      };
      return st;
    },
  } as unknown as D1Database;
}

const read = (path: string) => readFileSync(new URL(path, (import.meta as unknown as { url: string }).url), "utf8");
const MIGRATION = read("../migrations/2026-12-25-add-watchlist-webhooks.sql");
const ROLLBACK = read("../rollbacks/2026-12-25-add-watchlist-webhooks.rollback.sql");

// Joined so no line looks like a real webhook address to a secret scanner.
const URLS: Record<WebhookType, string> = {
  slack: ["https://hooks.slack.com", "services", "T00000001", "B00000001", "testtoken0000000001"].join("/"),
  teams: ["https://default0123.ab.environment.api.powerplatform.com", "powerautomate/automations/direct/workflows/abc123/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=test-sig"].join("/"),
  discord: ["https://discord.com", "api", "webhooks", "123456789012345678", "t".repeat(68)].join("/"),
  generic: "https://hooks.example.com/policypeek?team=1",
};
const RAW_CODE = /\b(?:not_)?compliant|unrated|shared_domain|not_ai_tool/;
const ADMIN_NOTE = "secret admin note";
const ORIGIN = "https://getpolicypeek.com";
const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;

interface Sent {
  url: string;
  body: string;
  init: RequestInit;
}
let sent: Sent[];
/** What each hostname resolves to. Anything else is public. */
let dns: Record<string, string>;
let reply: (url: string) => Response | Promise<Response>;

beforeEach(() => {
  sent = [];
  dns = {};
  reply = () => new Response(null, { status: 202 });
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "cloudflare-dns.com") {
      const data = dns[url.searchParams.get("name")!] ?? "93.184.216.34";
      if (data === "fail") return new Response(null, { status: 500 });
      return Response.json({ Answer: [{ type: url.searchParams.get("type") === "A" ? 1 : 28, data }] });
    }
    sent.push({ url: url.href, body: String(init.body), init });
    return reply(url.href);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const headersOf = (s: Sent) => new Headers(s.init.headers);

describe("webhook addresses", () => {
  it("accepts each service's own address and nothing that only looks like it", () => {
    for (const [type, url] of Object.entries(URLS)) expect(validateWebhookUrl(type as WebhookType, url), type).toBe(url);
    const older = ["https://prod-12.westeurope.logic.azure.com:443", "workflows/abc/triggers/manual/paths/invoke?api-version=2016-06-01&sig=x"].join("/");
    expect(validateWebhookUrl("teams", older)).toBe(older.replace(":443", ""));
    expect(validateWebhookUrl("discord", URLS.discord.replace("discord.com", "ptb.discord.com"))).toBe(URLS.discord);

    const bad: [WebhookType, string][] = [
      ["slack", URLS.discord],
      ["teams", URLS.teams.replace("powerplatform.com", "powerplatform.com.evil.example")],
      ["teams", URLS.teams.replace(".environment.api", "-environment.api")],
      ["teams", URLS.teams.replace("&sig=test-sig", "")],
      ["teams", "https://acme.webhook.office.com/webhookb2/abc/IncomingWebhook/def/ghi"],
      ["discord", URLS.discord.replace("discord.com", "discord.com.evil.example")],
      ["discord", URLS.discord.replace("discord.com", "evildiscord.com")],
      ["discord", `${URLS.discord}/../../../users/@me`],
      ["discord", `${URLS.discord}?wait=true`],
    ];
    for (const [type, url] of bad) expect(validateWebhookUrl(type, url), url).toBeNull();
    for (const type of Object.keys(URLS) as WebhookType[]) {
      const url = URLS[type];
      for (const u of [url.replace("https:", "http:"), url.replace("https://", "https://user:pass@"), url.replace(/^(https:\/\/[^/]+)/, "$1:8443"), `${url}#x`, "", "javascript:alert(1)"]) {
        expect(validateWebhookUrl(type, u), u).toBeNull();
      }
    }
    for (const u of ["https://intranet/hook", "https://db.internal/", "https://nas.local/", `https://a.example/${"x".repeat(2000)}`]) expect(validateWebhookUrl("generic", u), u).toBeNull();
  });

  it("reads rows from before webhook_type existed as Slack, and never signs anything but generic", () => {
    const none = { slack_webhook_url: null, webhook_type: null, webhook_url: null, webhook_secret: null };
    expect(webhookTarget(none)).toBeNull();
    expect(webhookTarget({ ...none, slack_webhook_url: URLS.slack })).toEqual({ type: "slack", url: URLS.slack, secret: null });
    expect(webhookTarget({ ...none, webhook_type: "teams", webhook_url: URLS.teams, webhook_secret: "x" })?.secret).toBeNull();
    expect(webhookTarget({ ...none, webhook_type: "discord", webhook_url: "https://evil.example/" })).toBeNull();
  });
});

const base = { id: "1:changelog:9", subject: "Subject", watchlist: { id: 1, name: "Acme @everyone" }, baseUrl: ORIGIN };
const change = { tool_name: "OpenAI", domain: "openai.com", old_status: "compliant_with_caveats", new_status: "not_compliant", changed_at: "2026-12-20T10:00:00.000Z" };
const changed: WebhookMessage = { ...base, event: "verdict_changed", change, last_checked_at: "2026-12-20T09:00:00Z", source_url: "https://openai.com/policies" };
const monthly = (n: number): WebhookMessage => ({
  ...base, event: "monthly_summary", month: "2026-12", checked: 1,
  tools: [{ tool_name: "OpenAI", domain: "openai.com", compliance_status: "not_compliant", last_checked_at: null, source_url: null }],
  changes: Array.from({ length: n }, () => change),
});

describe("sending", () => {
  const target = { type: "generic" as const, url: URLS.generic, secret: null };

  it.each([
    "http://hooks.example.com/", "https://127.0.0.1/", "https://10.0.0.1/", "https://192.168.1.1/", "https://172.16.0.1/", "https://169.254.169.254/latest/meta-data/",
    "https://100.64.0.1/", "https://2130706433/", "https://0x7f.1/", "https://[::1]/", "https://[::ffff:169.254.169.254]/", "https://[fd00::1]/", "https://[fe80::1]/",
    "https://localhost/", "https://localhost./", "https://metadata.google.internal/computeMetadata/v1/",
  ])("never contacts %s", async (url) => {
    expect(await sendWebhook({ ...target, url }, changed)).toMatchObject({ ok: false });
    expect(sent).toEqual([]);
  });

  it.each(["127.0.0.1", "169.254.169.254", "10.1.2.3", "::1", "fd00::1", "fail"])("never contacts a public name that resolves to %s", async (address) => {
    dns["hooks.example.com"] = address;
    expect(await sendWebhook(target, changed)).toEqual({ ok: false, error: "Webhook: address not allowed or not found" });
    expect(sent).toEqual([]);
  });

  it.each([301, 302, 303, 307, 308])("treats a %i redirect as a failure and doesn't follow it", async (status) => {
    reply = () => new Response(null, { status, headers: { location: "https://169.254.169.254/" } });
    expect(await sendWebhook(target, changed)).toMatchObject({ ok: false, error: expect.stringContaining("redirected") });
    expect(sent).toHaveLength(1);
    expect(sent[0].init).toMatchObject({ method: "POST", redirect: "manual" });
  });

  it("gives up after 5 seconds, and errors never contain the address", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", (input: string, init: RequestInit) =>
      String(input).includes("cloudflare-dns")
        ? Promise.resolve(Response.json({}))
        : new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))));
    let done: unknown;
    void sendWebhook(target, changed).then((r) => (done = r));
    await vi.advanceTimersByTimeAsync(4_900);
    expect(done).toBeUndefined();
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toEqual({ ok: false, error: "Webhook: timed out" });
  });

  it("hides connection details", async () => {
    reply = () => Promise.reject(new Error(`could not reach ${URLS.generic}`));
    expect(await sendWebhook(target, changed)).toEqual({ ok: false, error: "Webhook: connection failed" });
  });

  it("signs the exact body of a generic webhook, and only when there is a secret", async () => {
    const secret = `ppwh_${"s".repeat(43)}`;
    await sendWebhook({ ...target, secret }, changed);
    const expected = `sha256=${createHmac("sha256", secret).update(sent[0].body).digest("hex")}`;
    expect(headersOf(sent[0]).get("X-PolicyPeek-Signature-256")).toBe(expected);
    expect(await signWebhookBody(`${sent[0].body} `, secret)).not.toBe(expected);
    expect(sent[0].body).not.toContain(secret);

    await sendWebhook(target, changed);
    await sendWebhook({ type: "discord", url: URLS.discord, secret }, changed);
    for (const s of sent.slice(1)) expect(headersOf(s).has("X-PolicyPeek-Signature-256")).toBe(false);
  });
});

describe("payloads", () => {
  it("Teams: an Adaptive Card in a message envelope", () => {
    const p = webhookPayload("teams", changed) as { type: string; attachments: { contentType: string; content: { type: string; body: { type: string; facts?: unknown }[]; actions: unknown } }[] };
    expect(p.type).toBe("message");
    expect(p.attachments).toHaveLength(1);
    expect(p.attachments[0].contentType).toBe("application/vnd.microsoft.card.adaptive");
    expect(p.attachments[0].content.type).toBe("AdaptiveCard");
    expect(p.attachments[0].content.body.find((b) => b.type === "FactSet")!.facts).toEqual([
      { title: "Tool", value: "OpenAI (openai.com)" },
      { title: "Previous verdict", value: "Trains by default, you can opt out" },
      { title: "New verdict", value: "Trains on your data, no opt-out" },
      { title: "Recorded", value: "2026-12-20" },
      { title: "Last checked", value: "2026-12-20" },
      { title: "Watchlist", value: "Acme @everyone" },
    ]);
    expect(p.attachments[0].content.actions).toEqual([{ type: "Action.OpenUrl", title: "Open tool report", url: `${ORIGIN}/tools/openai.com/` }]);
  });

  it("Discord: one embed inside Discord's limits that can't ping anyone", () => {
    type Discord = { allowed_mentions: unknown; content?: string; embeds: { title: string; url: string; description?: string; fields: { name: string; value: string }[] }[] };
    const p = webhookPayload("discord", changed) as Discord;
    expect(p.allowed_mentions).toEqual({ parse: [] });
    expect(p.content).toBeUndefined();
    expect(p.embeds[0]).toMatchObject({ title: "OpenAI: published verdict changed", url: `${ORIGIN}/tools/openai.com/` });
    expect(p.embeds[0].fields).toContainEqual({ name: "New verdict", value: "Trains on your data, no opt-out" });

    const long = webhookPayload("discord", { ...monthly(75), changes: Array.from({ length: 75 }, () => ({ ...change, tool_name: "x".repeat(500) })) } as WebhookMessage) as Discord;
    expect(long.embeds[0].description!.length).toBeLessThanOrEqual(4096);
    expect(JSON.stringify(long.embeds[0]).length).toBeLessThan(6000);
    expect(long.embeds[0].description).toContain("and 65 more");
  });

  it("generic: versioned JSON for each event", () => {
    const at = "2026-12-25T00:00:00.000Z";
    expect(webhookPayload("generic", changed, at)).toEqual({
      version: 1, event: "verdict_changed", id: "1:changelog:9", sent_at: at, watchlist: { id: 1, name: "Acme @everyone" },
      data: {
        tool_name: "OpenAI", domain: "openai.com",
        verdict: "Trains on your data, no opt-out", status_code: "not_compliant",
        previous_verdict: "Trains by default, you can opt out", previous_status_code: "compliant_with_caveats",
        changed_at: "2026-12-20T10:00:00.000Z", last_checked_at: "2026-12-20T09:00:00Z",
        source_url: "https://openai.com/policies", report_url: `${ORIGIN}/tools/openai.com/`,
      },
    });
    expect(webhookPayload("generic", monthly(1), at)).toMatchObject({
      version: 1, event: "monthly_summary",
      data: { month: "2026-12", monitored_tools: 1, checked_tools: 1, changes: [{ domain: "openai.com", verdict: "Trains on your data, no opt-out" }], tools: [{ domain: "openai.com", last_checked_at: null }] },
    });
    // A test must not look like a real change to code that acts on one.
    expect(webhookPayload("generic", { ...base, event: "test" }, at)).toMatchObject({ event: "test" });
  });

  it("no message a person reads contains a raw status code", () => {
    for (const type of ["slack", "teams", "discord"] as const) {
      for (const m of [changed, monthly(0), monthly(12), { ...base, event: "test" } as WebhookMessage]) expect(JSON.stringify(webhookPayload(type, m)), type).not.toMatch(RAW_CODE);
    }
  });
});

describe.skipIf(!DatabaseSync)("watchlist webhooks end to end", () => {
  let db: SqliteDb;
  let env: Env;
  const TOKENS = { 1: "starter-session-token-0001", 2: "other-session-token-000002", 3: "lapsed-session-token-00003" };

  beforeEach(async () => {
    db = new DatabaseSync!(":memory:");
    db.exec(read("../schema.sql"));
    env = { DB: d1Over(db) };
    db.exec(`INSERT INTO tools (name, domain, compliance_status, verified, source_urls, last_checked_at) VALUES ('OpenAI', 'openai.com', 'compliant_with_caveats', 1, '["https://openai.com/policies"]', '2026-12-20T00:00:00Z');
      INSERT INTO users (email, plan, subscription_status) VALUES ('a@acme.io', 'starter', 'active'), ('b@acme.io', 'pro', 'active'), ('c@acme.io', 'starter', 'canceled');
      INSERT INTO watchlists (user_id, name) VALUES (1, 'A'), (2, 'B1'), (3, 'C'), (2, 'B2');
      INSERT INTO watchlist_items (watchlist_id, domain) VALUES (1, 'openai.com');`);
    for (const [id, token] of Object.entries(TOKENS)) db.prepare("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, '2099-01-01')").run(Number(id), await sha256Hex(token));
  });

  type Json = { error?: string; message?: string; webhook_secret?: string; watchlist: Record<string, unknown>; watchlists: Record<string, unknown>[] };
  async function call(method: string, path: string, body?: unknown, user: 1 | 2 | 3 | null = 1, origin = ORIGIN) {
    const headers: Record<string, string> = { Origin: origin, "Content-Type": "application/json" };
    if (user) headers.Authorization = `Bearer ${TOKENS[user]}`;
    const res = await worker.fetch(new Request(`https://api.getpolicypeek.com${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env, ctx);
    return { status: res.status, headers: res.headers, json: (await res.json()) as Json };
  }
  const row = (id = 1) => ({ ...(db.prepare("SELECT slack_webhook_url, webhook_type, webhook_url, webhook_secret FROM watchlists WHERE id = ?").get(id) as Record<string, string | null>) });
  const save = (type: WebhookType, extra = {}) => call("PUT", "/v1/watchlist/1", { webhook_type: type, webhook_url: URLS[type], ...extra });
  const changeVerdict = () => db.prepare("UPDATE tools SET compliance_status = 'not_compliant' WHERE id = 1").run();

  it("saves one webhook at a time, and the older slack_webhook_url field still works", async () => {
    expect((await call("PUT", "/v1/watchlist/1", { slack_webhook_url: URLS.slack })).json.watchlist).toMatchObject({ slack_webhook_url: URLS.slack, webhook_type: "slack", webhook_url: URLS.slack });
    expect((await save("teams")).json.watchlist).toMatchObject({ slack_webhook_url: null, webhook_type: "teams", webhook_url: URLS.teams });
    // An old copy of the page sends null for an empty Slack field. That must not remove Teams.
    expect((await call("PUT", "/v1/watchlist/1", { name: "A2", slack_webhook_url: null })).json.watchlist).toMatchObject({ name: "A2", webhook_type: "teams" });
    expect((await call("PUT", "/v1/watchlist/1", { name: "A3" })).json.watchlist).toMatchObject({ webhook_type: "teams" });
    await save("slack");
    expect(row()).toEqual({ slack_webhook_url: URLS.slack, webhook_type: "slack", webhook_url: null, webhook_secret: null });
    await call("PUT", "/v1/watchlist/1", { webhook_type: null, webhook_url: null });
    expect(row()).toEqual({ slack_webhook_url: null, webhook_type: null, webhook_url: null, webhook_secret: null });

    const made = await call("POST", "/v1/watchlist", { name: "B3", webhook_type: "discord", webhook_url: URLS.discord }, 2);
    expect([made.status, made.json.watchlist.webhook_type]).toEqual([201, "discord"]);
  });

  it("refuses unsafe or wrong addresses when saving, without contacting them", async () => {
    dns["rebind.example.com"] = "169.254.169.254";
    for (const url of ["http://hooks.example.com/", "https://127.0.0.1/", "https://[::1]/", "https://metadata.google.internal/", "https://rebind.example.com/", 5]) {
      expect((await call("PUT", "/v1/watchlist/1", { webhook_type: "generic", webhook_url: url })).json.error, String(url)).toBe("invalid_webhook_url");
    }
    expect((await call("PUT", "/v1/watchlist/1", { webhook_type: "teams", webhook_url: URLS.discord })).json.error).toBe("invalid_webhook_url");
    expect((await call("PUT", "/v1/watchlist/1", { webhook_type: "email", webhook_url: URLS.generic })).json.error).toBe("invalid_webhook_type");
    expect((await call("PUT", "/v1/watchlist/1", { webhook_url: URLS.generic })).json.error).toBe("invalid_webhook_type");
    expect(row().webhook_url).toBeNull();
    expect(sent).toEqual([]);
  });

  it("needs an active plan for a new webhook, but a lapsed customer can still save other settings or remove it", async () => {
    const body = { webhook_type: "generic", webhook_url: URLS.generic };
    expect((await call("PUT", "/v1/watchlist/3", body, 3)).status).toBe(403);
    db.prepare("UPDATE watchlists SET webhook_type = 'generic', webhook_url = ? WHERE id = 3").run(URLS.generic);
    expect((await call("PUT", "/v1/watchlist/3", { ...body, name: "New" }, 3)).json.watchlist).toMatchObject({ name: "New", webhook_type: "generic" });
    expect((await call("PUT", "/v1/watchlist/3", { ...body, webhook_secret_action: "generate" }, 3)).status).toBe(403);
    expect((await call("POST", "/v1/watchlist/3/test-webhook", undefined, 3)).status).toBe(403);
    expect((await call("PUT", "/v1/watchlist/3", { webhook_type: null }, 3)).json.watchlist.webhook_type).toBeNull();
  });

  it("shows a signing secret once, and drops it when the channel changes", async () => {
    expect((await save("teams", { webhook_secret_action: "generate" })).json.error).toBe("signing_needs_generic_webhook");
    const made = await save("generic", { webhook_secret_action: "generate" });
    const secret = made.json.webhook_secret!;
    expect(secret).toMatch(/^ppwh_[A-Za-z0-9_-]{43}$/);
    expect(row().webhook_secret).toBe(secret);
    expect(made.json.watchlist.webhook_has_secret).toBe(true);

    const again = await save("generic");
    const list = await call("GET", "/v1/watchlist");
    expect(JSON.stringify([again.json, list.json])).not.toContain(secret);
    expect(list.json.watchlists[0]).toMatchObject({ webhook_has_secret: true });
    expect(list.json.watchlists[0]).not.toHaveProperty("webhook_secret");

    expect((await save("generic", { webhook_secret_action: "generate" })).json.webhook_secret).not.toBe(secret);
    expect((await save("generic", { webhook_secret_action: "remove" })).json.watchlist.webhook_has_secret).toBe(false);
    await save("generic", { webhook_secret_action: "generate" });
    await save("discord");
    expect(row().webhook_secret).toBeNull();
  });

  it.each(["teams", "discord", "generic"] as const)("%s: alerts once, leaves out admin notes, and retries a failure", async (type) => {
    await save(type);
    changeVerdict();
    db.prepare("INSERT INTO compliance_changelog (tool_id, old_status, new_status, note) VALUES (1, 'compliant_with_caveats', 'not_compliant', ?)").run(ADMIN_NOTE);
    db.prepare("UPDATE compliance_changelog SET note = ?").run(ADMIN_NOTE);

    reply = () => new Response(null, { status: 500 });
    expect(await dispatchWatchlistChangeAlerts(env)).toEqual({ checked: 1, emailSent: 0, slackSent: 0, webhookSent: 0, failed: 1 });
    expect(db.prepare("SELECT channel, status, error_note FROM webhook_deliveries").all().map((r) => ({ ...(r as object) }))).toEqual([{ channel: type, status: "failed", error_note: expect.stringMatching(/: HTTP 500$/) }]);

    reply = () => new Response(null, { status: 204 });
    const runs = await Promise.all([dispatchWatchlistChangeAlerts(env), dispatchWatchlistChangeAlerts(env)]);
    expect(runs.map((r) => r.webhookSent).sort()).toEqual([0, 1]);
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ webhookSent: 0, failed: 0 });
    expect(sent).toHaveLength(2);
    expect(sent[1].url).toBe(URLS[type]);
    expect(sent[1].body).toContain("Trains on your data, no opt-out");
    expect(sent[1].body).not.toContain(ADMIN_NOTE);
    if (type === "generic") {
      expect(JSON.parse(sent[0].body).id).toBe(JSON.parse(sent[1].body).id);
      expect(JSON.parse(sent[1].body).data).toMatchObject({ source_url: "https://openai.com/policies", last_checked_at: "2026-12-20T00:00:00Z" });
    }

    const monthlyRun = () => sendMonthlyAllClearAttestations(env, new Date("2027-01-01T08:00:00Z"));
    expect(await monthlyRun()).toMatchObject({ webhookSent: 1, failed: 0 });
    expect(await monthlyRun()).toMatchObject({ webhookSent: 0, failed: 0 });
    expect(sent).toHaveLength(3);
  });

  it("checks the address again on delivery, and stops waiting on a dead server after one timeout", async () => {
    await save("generic");
    changeVerdict();
    db.prepare("UPDATE tools SET compliance_status = 'compliant' WHERE id = 1").run();
    dns["hooks.example.com"] = "10.0.0.1";
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ checked: 2, webhookSent: 0, failed: 2 });
    expect(sent).toEqual([]);

    dns = {};
    reply = () => Promise.reject(new DOMException("aborted", "AbortError"));
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ checked: 2, failed: 1 });
    expect(sent).toHaveLength(1);
    reply = () => new Response(null, { status: 200 });
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ webhookSent: 2, failed: 0 });
  });

  it("test alert: owner only, signed, limited to one per account at a time", async () => {
    const path = "/v1/watchlist/1/test-webhook";
    expect((await call("POST", path, undefined, null)).status).toBe(401);
    expect((await call("POST", path, undefined, 2)).status).toBe(404);
    expect((await call("POST", path, undefined, 1, "https://evil.example")).json.error).toBe("forbidden_origin");
    expect((await call("POST", path)).json.error).toBe("no_webhook");

    const secret = (await save("generic", { webhook_secret_action: "generate" })).json.webhook_secret!;
    const ok = await call("POST", path);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(JSON.parse(sent[0].body)).toMatchObject({ version: 1, event: "test" });
    expect(headersOf(sent[0]).get("X-PolicyPeek-Signature-256")).toBe(await signWebhookBody(sent[0].body, secret));

    const limited = await call("POST", path);
    expect([limited.status, limited.headers.get("Retry-After")]).toEqual([429, "30"]);
    expect(sent).toHaveLength(1);

    // The limit is per account: a second watchlist doesn't get around it, even in parallel.
    db.prepare("UPDATE watchlists SET webhook_type = 'discord', webhook_url = ? WHERE user_id = 2").run(URLS.discord);
    const both = await Promise.all([2, 4].map((id) => call("POST", `/v1/watchlist/${id}/test-webhook`, undefined, 2)));
    expect(both.map((r) => r.status).sort()).toEqual([200, 429]);

    db.prepare("UPDATE watchlists SET webhook_tested_at = '2026-01-01T00:00:00.000Z'").run();
    reply = () => new Response("private detail", { status: 404 });
    const failed = await call("POST", path);
    expect([failed.status, failed.json]).toEqual([502, { error: "webhook_test_failed", message: "The test was not accepted. Webhook: HTTP 404." }]);
    // Tests never use up a real alert's slot.
    expect(db.prepare("SELECT * FROM webhook_deliveries").all()).toEqual([]);
  });

  it("migration and rollback keep existing Slack settings and their delivery log", async () => {
    db.exec(ROLLBACK);
    db.prepare("UPDATE watchlists SET slack_webhook_url = ? WHERE id = 1").run(URLS.slack);
    db.exec("INSERT INTO alert_deliveries (watchlist_id, alert_type, ref_key, channel, status) VALUES (1, 'change_alert', 'changelog:2', 'slack', 'sent')");
    const before = JSON.stringify([db.prepare("SELECT * FROM watchlists").all(), db.prepare("SELECT * FROM alert_deliveries").all()]);

    db.exec(MIGRATION);
    changeVerdict(); // changelog row 2, which Slack already got
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ checked: 1, slackSent: 0 });
    db.prepare("UPDATE tools SET compliance_status = 'compliant' WHERE id = 1").run();
    expect(await dispatchWatchlistChangeAlerts(env)).toMatchObject({ checked: 2, slackSent: 1 });
    expect(() => db.exec("UPDATE watchlists SET webhook_type = 'sms'")).toThrow(/CHECK/);
    expect(() => db.exec("UPDATE watchlists SET webhook_url = 'http://a.example/'")).toThrow(/CHECK/);

    db.exec("DELETE FROM alert_deliveries WHERE ref_key <> 'changelog:2'");
    db.exec(ROLLBACK);
    expect(JSON.stringify([db.prepare("SELECT * FROM watchlists").all(), db.prepare("SELECT * FROM alert_deliveries").all()])).toBe(before);
  });
});
