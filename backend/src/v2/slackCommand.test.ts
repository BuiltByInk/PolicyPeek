import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_SLACK_BODY_BYTES, escapeMrkdwn, parseCommand, slackSignature } from "./slackCommand";
import { json, seedTier, setup, type SqliteDb } from "./testDb";

const SECRET = "test-signing-secret";
const PATH = "/v2/slack/command";

interface Text { type: string; text: string; verbatim?: boolean }
interface Block { type: string; text?: Text; fields?: Text[]; elements?: Text[] }
interface Message { response_type: string; text: string; blocks: Block[] }

const nowSeconds = () => Math.floor(Date.now() / 1000);

async function signed(body: string, over: { ts?: string; secret?: string } = {}): Promise<RequestInit> {
  const ts = over.ts ?? String(nowSeconds());
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Slack-Request-Timestamp": ts,
      "X-Slack-Signature": await slackSignature(ts, body, over.secret ?? SECRET),
    },
    body,
  };
}

const form = (text: string, team = "T0001") => new URLSearchParams({ command: "/policypeek", team_id: team, user_id: "U1", text }).toString();

async function slack(env: Parameters<typeof setup>[0] = {}) {
  const s = await setup({ ...env, env: { SLACK_SIGNING_SECRET: SECRET, ...env.env } });
  const ask = async (text: string, team?: string) => {
    const res = await s.call(PATH, await signed(form(text, team)));
    expect(res.status).toBe(200);
    return json<Message>(res);
  };
  return { ...s, ask };
}

const texts = (m: Message) => m.blocks.flatMap((b) => [...(b.text ? [b.text] : []), ...(b.fields ?? []), ...(b.elements ?? [])]);
const all = (m: Message) => texts(m).map((t) => t.text).join("\n");
const fields = (m: Message) =>
  Object.fromEntries(m.blocks.flatMap((b) => b.fields ?? []).map((f) => f.text.replace(/\*/g, "").split("\n") as [string, string]));

const setPolicyFacts = (db: SqliteDb, domain: string, quote: string, url: string) =>
  db.prepare(
    `INSERT INTO tool_policy_facts (tool_id, trains_by_default, opt_out_available_on, zero_data_retention_offered, business_plan_differs, source_url, last_verified_at, evidence)
     SELECT id, 'yes', 'free', 'unclear', 'unclear', ?, '2026-12-05', ? FROM tools WHERE domain = ?`,
  ).run(url, JSON.stringify({ trains_by_default: { quote, url: [url], checked: "2026-12-05" } }), domain);

afterEach(() => vi.restoreAllMocks());

describe("signature", () => {
  it("matches the worked example in Slack's documentation", async () => {
    const body =
      "token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c";
    expect(await slackSignature("1531420618", body, "8f742231b10e8888abcd99yyyzzz85a5")).toBe(
      "v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503",
    );
  });

  it("answers 503 when the secret is unset, whatever was sent", async () => {
    for (const unset of [undefined, ""]) {
      const { call, log } = await setup({ env: { SLACK_SIGNING_SECRET: unset } });
      expect((await call(PATH, await signed(form("openai.com")))).status).toBe(503);
      expect((await call(PATH, { method: "POST" })).status).toBe(503);
      expect(log).toEqual([]);
    }
  });

  it("answers 401 to a missing or wrong signature, without touching D1 or the limiter", async () => {
    const limit = vi.fn(async () => ({ success: true }));
    const { call, log } = await slack({ env: { RL_V2_LOOKUP: { limit } } });
    const good = await signed(form("openai.com"));
    const headers = good.headers as Record<string, string>;
    const sig = headers["X-Slack-Signature"];
    const { "X-Slack-Signature": _s, ...noSignature } = headers;
    const { "X-Slack-Request-Timestamp": _t, ...noTimestamp } = headers;
    const bad: RequestInit[] = [
      { ...good, headers: {} },
      { ...good, headers: noSignature },
      { ...good, headers: noTimestamp },
      { ...good, body: form("claude.com") },
      await signed(form("openai.com"), { secret: "another-secret" }),
      ...["", "v0=", sig.slice(3), sig.replace("v0=", "v1="), sig.slice(0, -1), `${sig}0`, `v0=${"0".repeat(64)}`].map((s) => ({
        ...good,
        headers: { ...headers, "X-Slack-Signature": s },
      })),
      // Signed for one time, sent with another that is also fresh.
      { ...good, headers: { ...headers, "X-Slack-Request-Timestamp": String(Number(headers["X-Slack-Request-Timestamp"]) - 5) } },
    ];
    for (const init of bad) {
      const res = await call(PATH, init);
      expect(res.status).toBe(401);
      expect(await json(res)).toEqual({ error: "invalid_signature" });
    }
    expect(limit).not.toHaveBeenCalled();
    expect(log).toEqual([]);
  });

  it("refuses a correctly signed request more than five minutes old, or from the future", async () => {
    const now = 1_800_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    const { call } = await slack();
    const status = async (ts: string) => (await call(PATH, await signed(form("help"), { ts }))).status;
    expect(await status(String(now))).toBe(200);
    expect(await status(String(now - 300))).toBe(200);
    expect(await status(String(now - 301))).toBe(401);
    expect(await status(String(now + 301))).toBe(401);
    for (const junk of ["", "abc", "-5", "1e9", `${now}.5`, "NaN", `${now}000`]) expect(await status(junk)).toBe(401);
  });

  it("caps the body", async () => {
    const { call } = await slack();
    const pad = (n: number) => `text=help&x=${"a".repeat(n - 12)}`;
    expect((await call(PATH, await signed(pad(MAX_SLACK_BODY_BYTES)))).status).toBe(200);
    expect((await call(PATH, await signed(pad(MAX_SLACK_BODY_BYTES + 1)))).status).toBe(413);
  });

  it("is POST only and has no CORS", async () => {
    const { call } = await slack();
    expect((await call(PATH)).status).toBe(404);
    expect((await call(PATH, { method: "OPTIONS" })).status).toBe(404);
    const res = await call(PATH, await signed(form("help")));
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("parseCommand", () => {
  it("reads the domain, plan and share in any order after the domain", () => {
    const lookup = (host: string, context: string, share = false) => ({ kind: "lookup", host, context, share });
    expect(parseCommand("openai.com")).toEqual(lookup("openai.com", "consumer_free"));
    expect(parseCommand("  OpenAI.com   FREE ")).toEqual(lookup("openai.com", "consumer_free"));
    expect(parseCommand("openai.com paid")).toEqual(lookup("openai.com", "paid_personal"));
    expect(parseCommand("openai.com business share")).toEqual(lookup("openai.com", "business_team", true));
    expect(parseCommand("openai.com share api")).toEqual(lookup("openai.com", "api_sdk", true));
    expect(parseCommand("https://openai.com/policies?a=b api")).toEqual(lookup("openai.com", "api_sdk"));
    expect(parseCommand("<https://openai.com|openai.com> api")).toEqual(lookup("openai.com", "api_sdk"));
    expect(parseCommand("<http://openai.com>")).toEqual(lookup("openai.com", "consumer_free"));
  });

  it("shows help for nothing or help", () => {
    for (const t of ["", "  ", "help", "HELP"]) expect(parseCommand(t)).toEqual({ kind: "help" });
  });

  it("refuses what it doesn't understand instead of guessing", () => {
    for (const t of ["openai", "share", "api", "openai.com enterprise", "openai.com api paid", "openai.com constructor", "<!channel>"]) {
      expect(parseCommand(t).kind, t).toBe("error");
    }
  });
});

describe("answers", () => {
  it("shows each of the six verdicts in the site's words", async () => {
    const { db, ask } = await slack();
    db.exec("INSERT INTO tools (name, domain, compliance_status, source_urls) VALUES ('shop', 'shop.com', 'not_ai_tool', '[]')");
    const cases: [string, string, string, string][] = [
      ["claude.com", "Doesn't train on your data", "No", "Not applicable"],
      ["openai.com", "Trains by default, you can opt out", "Yes", "Yes"],
      ["ahrefs.com", "Trains on your data, no opt-out", "Yes", "No"],
      ["vague.ai", "Policy unclear", "Unclear", "Unclear"],
      ["google.com", "Company-wide policy", "Unclear", "Unclear"],
      ["shop.com", "Not an AI tool", "Not applicable", "Not applicable"],
    ];
    for (const [domain, Verdict, trains, optOut] of cases) {
      const m = await ask(domain);
      expect(fields(m)).toMatchObject({ Plan: "Consumer / free", Verdict, "Trains by default": trains, "Opt-out": optOut });
      expect(m.text).toContain(Verdict);
      expect(all(m)).toContain(`<https://getpolicypeek.com/tools/${domain}/>`);
    }
    // No plan can narrow either of these two down.
    for (const [domain, Verdict] of [["google.com", "Company-wide policy"], ["shop.com", "Not an AI tool"]]) {
      expect(fields(await ask(`${domain} api`))).toMatchObject({ Plan: "API / SDK", Verdict });
    }
  });

  it("shows a checked plan's own facts, quote, source and date", async () => {
    const { db, ask } = await slack();
    seedTier(db, "openai.com", "api_sdk");
    const m = await ask("openai.com api");
    expect(m.response_type).toBe("ephemeral");
    expect(fields(m)).toEqual({ Plan: "API / SDK", Verdict: "Doesn't train on your data", "Trains by default": "No", "Opt-out": "Not applicable", DPA: "Yes" });
    expect(all(m)).toContain('>"We do not train on API data."');
    expect(all(m)).toContain("*Source:* <https://openai.com/api-terms>\n*Last checked:* 2026-12-01");
    expect(all(m)).toContain("Want automatic alerts in this channel when vendors change terms? <https://getpolicypeek.com/pricing/|getpolicypeek.com/pricing>");
  });

  it("says a plan was not checked, and never puts the free verdict under its name", async () => {
    const { db, ask } = await slack();
    seedTier(db, "openai.com", "api_sdk");
    for (const [plan, label] of [["paid", "Paid personal"], ["business", "Business / team"]]) {
      const m = await ask(`openai.com ${plan}`);
      const none = "Not checked separately";
      expect(fields(m)).toEqual({ Plan: label, Verdict: "Plan not checked separately", "Trains by default": none, "Opt-out": none, DPA: none });
      expect(m.text).toBe(`openai, ${label}: Plan not checked separately`);
      expect(all(m)).toContain("the free plan's verdict is: Trains by default, you can opt out.");
      expect(all(m)).toContain("*Free plan source:* <https://openai.com/privacy>");
    }
  });

  it("finds aliases and subdomains, and says which entry answered", async () => {
    const { ask } = await slack();
    for (const [asked, domain] of [["chatgpt.com", "openai.com"], ["claude.ai", "claude.com"], ["www.chatgpt.com", "openai.com"], ["platform.openai.com", "openai.com"]]) {
      const m = await ask(asked);
      expect(all(m)).toContain(`${asked} is covered by the ${domain} entry.`);
      expect(all(m)).toContain(`<https://getpolicypeek.com/tools/${domain}/>`);
    }
    expect(all(await ask("openai.com"))).not.toContain("is covered by");
  });

  it("prefers an entry of its own over an alias", async () => {
    const { db, ask } = await slack();
    db.exec("INSERT INTO tools (name, domain, compliance_status, source_urls) VALUES ('ChatGPT', 'chatgpt.com', 'unrated', '[]')");
    expect(fields(await ask("chatgpt.com")).Verdict).toBe("Policy unclear");
  });

  it("gives an unknown tool no verdict, privately, and writes nothing", async () => {
    const { ask, log, settle } = await slack();
    const m = await ask("nobody-knows.example.com api share");
    await settle();
    expect(m.response_type).toBe("ephemeral");
    expect(all(m)).toContain("isn't in the PolicyPeek catalog yet");
    expect(m.blocks.flatMap((b) => b.fields ?? [])).toEqual([]);
    expect(log.length).toBeGreaterThan(0);
    for (const sql of log) expect(sql.trim()).toMatch(/^SELECT/);
  });

  it("posts to the channel only for a card asked for with share", async () => {
    const { ask } = await slack();
    expect((await ask("openai.com share")).response_type).toBe("in_channel");
    for (const t of ["openai.com", "help share", "", "openai share", "openai.com nonsense share"]) expect((await ask(t)).response_type, t).toBe("ephemeral");
  });

  it("answers help and mistakes without reading D1", async () => {
    const { ask, log } = await slack();
    expect(all(await ask("help"))).toContain("/policypeek claude.com api");
    expect(all(await ask("openai.com entreprise"))).toContain("I didn't understand `entreprise`");
    expect(log).toEqual([]);
  });

  it("still answers when D1 fails, and logs no details", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { ask } = await slack({ env: { DB: { prepare() { throw new Error("secret detail"); } } as unknown as D1Database } });
    expect(all(await ask("openai.com"))).toContain("couldn't look that up");
    expect(JSON.stringify(error.mock.calls)).not.toContain("secret detail");
  });
});

describe("mrkdwn escaping", () => {
  it("escapes the three special characters once", () => {
    expect(escapeMrkdwn("a & b <c> &lt;")).toBe("a &amp; b &lt;c&gt; &amp;lt;");
  });

  /** Every <...> left in the message must be a plain web link: no mention, no other scheme. */
  function expectOnlyWebLinks(m: Message) {
    for (const t of [...texts(m), { type: "mrkdwn", text: m.text, verbatim: true }]) {
      expect(t).toMatchObject({ type: "mrkdwn", verbatim: true });
      const rest = t.text.replace(/<https?:\/\/[^<>|\s]+(\|[^<>|]+)?>/g, "").replace(/^>"/, "");
      expect(rest).not.toMatch(/[<>]/);
      expect(rest.replace(/&(amp|lt|gt);/g, "")).not.toContain("&");
    }
  }

  it("holds for hostile names, quotes and links from D1", async () => {
    const { db, ask } = await slack();
    db.prepare("UPDATE tools SET name = ? WHERE domain = 'openai.com'").run("A&B <!channel>\n<https://evil.example|x>\u202e");
    setPolicyFacts(db, "openai.com", "We <@U1> train & \n> learn <!here>", "https://openai.com/p?a=1&b=<x>|y");
    const m = await ask("openai.com");
    expectOnlyWebLinks(m);
    expect(all(m)).toContain("*A&amp;B &lt;!channel&gt; &lt;https://evil.example|x&gt;* (openai.com)");
    expect(all(m)).toContain('>"We &lt;@U1&gt; train &amp; &gt; learn &lt;!here&gt;"');
    expect(all(m)).toContain("<https://openai.com/p?a=1&amp;b=%3Cx%3E%7Cy>");

    db.exec(`UPDATE tools SET source_urls = '["javascript:alert(1)"]' WHERE domain = 'vague.ai'`);
    expect(all(await ask("vague.ai"))).toContain("*Source:* Not on file");
  });

  it("holds for what the user typed", async () => {
    const { ask } = await slack();
    for (const t of ["<!channel>", "a&b`<x>", "openai.com <!here>", "openai.com `<@U1>`&"]) expectOnlyWebLinks(await ask(t));
  });

  it("stays inside Block Kit's length limits", async () => {
    const { db, ask } = await slack();
    db.prepare("UPDATE tools SET name = ? WHERE domain = 'openai.com'").run("&".repeat(5000));
    setPolicyFacts(db, "openai.com", "<".repeat(9000), `https://openai.com/${"&".repeat(5000)}`);
    const m = await ask("openai.com");
    for (const b of m.blocks) {
      if (b.text) expect(b.text.text.length).toBeLessThanOrEqual(3000);
      for (const f of b.fields ?? []) expect(f.text.length).toBeLessThanOrEqual(2000);
    }
    expectOnlyWebLinks(m);
  });

  it("counts a link's length after escaping", async () => {
    const { db, ask } = await slack();
    // 970 characters as stored, over 4,000 once each & is escaped.
    setPolicyFacts(db, "openai.com", "We train.", `https://openai.com/${"&".repeat(951)}`);
    const m = await ask("openai.com");
    for (const t of texts(m)) expect(t.text.length).toBeLessThanOrEqual(2000);
    expect(all(m)).not.toContain("&amp;&amp;");
    expectOnlyWebLinks(m);
  });

  it("leaves out a link that hides its real host behind a username", async () => {
    const { db, ask } = await slack();
    for (const url of ["https://openai.com@evil.example/", "https://openai.com:x@evil.example/", "https://:x@evil.example/"]) {
      db.prepare("UPDATE tools SET source_urls = ? WHERE domain = 'vague.ai'").run(JSON.stringify([url]));
      const m = await ask("vague.ai");
      expect(all(m)).not.toContain("evil.example");
      expect(all(m)).toContain("*Source:* Not on file");
    }
  });

  it("shows a tool's name without formatting or emoji", async () => {
    const { db, ask } = await slack();
    const title = async (name: string) => {
      db.prepare("UPDATE tools SET name = ? WHERE domain = 'openai.com'").run(name);
      return (await ask("openai.com")).blocks[0].text?.text;
    };
    expect(await title(":white_check_mark: *Safe* `ok` ~no~ :+1:")).toBe("*white_check_mark: Safe ok no +1:* (openai.com)");
    expect(await title("Notion: AI")).toBe("*Notion: AI* (openai.com)");
    expect(await title("***")).toBe("*openai.com* (openai.com)");
  });
});

describe("rate limit", () => {
  it("counts per workspace, and tells the user in Slack without reading D1", async () => {
    const used = new Set<string>();
    const limit = async ({ key }: { key: string }) => {
      const success = !used.has(key);
      used.add(key);
      return { success };
    };
    const { ask, log } = await slack({ env: { RL_V2_LOOKUP: { limit } } });
    expect(fields(await ask("openai.com", "T1")).Plan).toBeDefined();
    log.length = 0;
    const refused = await ask("openai.com share", "T1");
    expect(refused.response_type).toBe("ephemeral");
    expect(all(refused)).toContain("Try again in a minute");
    expect(log).toEqual([]);
    expect(fields(await ask("openai.com", "T2")).Plan).toBeDefined();
    expect([...used]).toEqual(["slack:T1", "slack:T2"]);
  });
});
