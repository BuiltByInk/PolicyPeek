import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "./auth";
import { setup } from "./v2/testDb";

vi.mock("./extraction", () => ({
  extractFacts: vi.fn(async () => ({
    trains_on_user_data: true,
    opt_out_available: false,
    gdpr_mentioned: true,
    data_retention: "30 days",
    relevant_clauses: ["We use customer content to train our models."],
  })),
}));
afterEach(() => vi.unstubAllGlobals());

const DOMAIN = "some-new-tool.com";

/** Submits a new domain that publishes without review, and returns what went public. */
async function submitWith(key: string) {
  const s = await setup({ env: { GEMINI_API_KEY: "test" } });
  s.db.exec("INSERT INTO users (id, email, plan, subscription_status) VALUES (1, 'pro@example.com', 'pro', 'active')");
  s.db.prepare("INSERT INTO api_keys (key_hash, tier, user_id) VALUES (?, 'free', 1)").run(await sha256Hex("customer-key"));
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.hostname === "cloudflare-dns.com") {
      return Response.json({ Answer: url.searchParams.get("type") === "A" ? [{ type: 1, data: "93.184.216.34" }] : [] });
    }
    return new Response(`<p>${"We use customer content to train our models. ".repeat(60)}</p>`);
  });
  const body = { domain: DOMAIN, source_url: `https://${DOMAIN}/privacy`, name: "ChatGPT by OpenAI" };
  expect((await s.post("/v1/check", body, { "X-Api-Key": key })).status).toBe(202);
  await s.settle();
  return {
    ...(s.db.prepare("SELECT name, auto_published FROM tools WHERE domain = ?").get(DOMAIN) as { name: string; auto_published: number }),
    pending: s.db.prepare("SELECT name FROM pending_checks WHERE domain = ?").get(DOMAIN) as { name: string | null },
  };
}

describe("the public name of a tool that publishes without review", () => {
  it("can't be chosen by a customer, even with a working Pro key", async () => {
    const published = await submitWith("customer-key");
    expect([published.name, published.auto_published, published.pending.name]).toEqual([DOMAIN, 1, null]);
  });

  it("can still be set by a key we added by hand (scripts/batch-submit.mjs)", async () => {
    expect((await submitWith("paid-key")).name).toBe("ChatGPT by OpenAI");
  });
});
