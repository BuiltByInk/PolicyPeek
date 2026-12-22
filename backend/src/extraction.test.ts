import { describe, it, expect, vi } from "vitest";
import { extractFacts, extractFactsWithGemini, GEMINI_MODEL, sanitizeFacts } from "./extraction";

describe("extractFacts", () => {
  it("fails fast with an honest reason on empty text, without calling the API", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await expect(extractFacts("   \n\t  ", "fake-key")).rejects.toThrow(/empty_extracted_text/);
    expect(fetchSpy).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});

describe("sanitizeFacts", () => {
  it("passes a well-formed extraction through unchanged", () => {
    const facts = {
      trains_on_user_data: false,
      data_retention: "30 days",
      gdpr_mentioned: true,
      opt_out_available: null,
      relevant_clauses: ["We do not train on your content."],
    };
    expect(sanitizeFacts(facts)).toEqual(facts);
  });

  it("turns non-boolean facts into null instead of trusting truthiness", () => {
    const out = sanitizeFacts({ trains_on_user_data: "false", gdpr_mentioned: 1, opt_out_available: {} });
    expect(out.trains_on_user_data).toBeNull();
    expect(out.gdpr_mentioned).toBeNull();
    expect(out.opt_out_available).toBeNull();
  });

  it("drops non-string clauses and non-string retention", () => {
    const out = sanitizeFacts({ data_retention: { days: 30 }, relevant_clauses: ["ok", 5, null, { a: 1 }, "  "] });
    expect(out.data_retention).toBeNull();
    expect(out.relevant_clauses).toEqual(["ok"]);
  });

  it("caps text length and clause count, and strips control characters", () => {
    const out = sanitizeFacts({
      data_retention: "x".repeat(5000),
      relevant_clauses: Array.from({ length: 50 }, (_, i) => `clause ${i}\u0007\n${"y".repeat(2000)}`),
    });
    expect(out.data_retention!.length).toBeLessThanOrEqual(300);
    expect(out.relevant_clauses).toHaveLength(10);
    for (const c of out.relevant_clauses) {
      expect(c.length).toBeLessThanOrEqual(500);
      expect(c).not.toMatch(/[\u0000-\u001f]/);
    }
  });

  it("returns all-null facts for a non-object response", () => {
    for (const bad of [null, "text", 42, [1, 2]]) {
      expect(sanitizeFacts(bad)).toEqual({
        trains_on_user_data: null,
        data_retention: null,
        gdpr_mentioned: null,
        opt_out_available: null,
        relevant_clauses: [],
      });
    }
  });
});

describe("extractFacts opt-out enforcement (mocked model)", () => {
  const reply = (obj: unknown) =>
    vi.fn(async () => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(obj) }] }), { status: 200 }));

  it("turns a marketing opt-out into opt_out_available=false", async () => {
    vi.stubGlobal("fetch", reply({ trains_on_user_data: true, opt_out_available: true, opt_out_clause: "You can opt out of marketing emails at any time.", relevant_clauses: [] }));
    const f = await extractFacts("We use your content to train our models.", "k");
    expect(f.opt_out_available).toBe(false);
    vi.unstubAllGlobals();
  });

  it("keeps a training opt-out", async () => {
    vi.stubGlobal("fetch", reply({ trains_on_user_data: true, opt_out_available: true, opt_out_clause: "You can turn off model training in Settings.", relevant_clauses: [] }));
    const f = await extractFacts("We use your content to train our models.", "k");
    expect(f.opt_out_available).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe("extractFactsWithGemini & extractFactsFromEnv", () => {
  const geminiReply = (obj: unknown) =>
    vi.fn(async () =>
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }),
        { status: 200 }
      )
    );

  it("calls Gemini with x-goog-api-key header (not URL query param) and strict JSON config", async () => {
    const fetchSpy = geminiReply({
      trains_on_user_data: false,
      data_retention: "30 days",
      gdpr_mentioned: true,
      opt_out_available: null,
      opt_out_clause: null,
      relevant_clauses: ["We do not train on customer data."],
    });
    vi.stubGlobal("fetch", fetchSpy);

    const facts = await extractFactsWithGemini("We do not train on customer data.", "gem-secret-key");
    expect(facts.trains_on_user_data).toBe(false);
    expect(facts.data_retention).toBe("30 days");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`);
    expect(url).not.toContain("gem-secret-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gem-secret-key");
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.temperature).toBe(0);

    vi.unstubAllGlobals();
  });

  it("prefers GEMINI_API_KEY over ANTHROPIC_API_KEY in extractFacts(rawText, env)", async () => {
    const fetchSpy = geminiReply({
      trains_on_user_data: true,
      opt_out_available: true,
      opt_out_clause: "You can turn off model training in Settings.",
      relevant_clauses: [],
    });
    vi.stubGlobal("fetch", fetchSpy);

    const facts = await extractFacts("We use your content to train our models.", {
      GEMINI_API_KEY: "gem-key",
      GEMINI_MODEL: "gemini-3.1-flash-lite",
      ANTHROPIC_API_KEY: "ant-key",
    });
    expect(facts.trains_on_user_data).toBe(true);
    expect(facts.opt_out_available).toBe(true);
    const [url] = fetchSpy.mock.calls[0] as unknown as [string];
    expect(url).toContain("/models/gemini-3.1-flash-lite:generateContent");

    vi.unstubAllGlobals();
  });

  it("falls back to ANTHROPIC_API_KEY when GEMINI_API_KEY is unset", async () => {
    const fetchSpy = vi.fn(async () =>
      new Response(
        JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ trains_on_user_data: false, relevant_clauses: [] }) }] }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchSpy);

    const facts = await extractFacts("We do not train on your data.", { ANTHROPIC_API_KEY: "ant-key" });
    expect(facts.trains_on_user_data).toBe(false);
    const [url] = fetchSpy.mock.calls[0] as unknown as [string];
    expect(url).toBe("https://api.anthropic.com/v1/messages");

    vi.unstubAllGlobals();
  });

  it("throws a clear error on Gemini HTTP failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("rate limited", { status: 429 })));
    await expect(extractFactsWithGemini("Policy text", "gem-key")).rejects.toThrow(/gemini_api_429/);
    vi.unstubAllGlobals();
  });
});
