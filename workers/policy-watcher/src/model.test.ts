import { describe, expect, it, vi } from "vitest";
import { geminiClient, GEMINI_VERDICT_MODEL } from "./model";
import { modelsFromEnv, type Env } from "./index";

describe("geminiClient", () => {
  it("sends systemInstruction + contents with x-goog-api-key header and returns model text", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"changed":true}' }] } }] }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const client = geminiClient("gem-secret", fetchMock);
    const out = await client([
      { role: "system", content: "Return JSON." },
      { role: "user", content: "Diff text" },
    ]);

    expect(out).toBe('{"changed":true}');
    const [url, init] = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_VERDICT_MODEL}:generateContent`);
    expect(url).not.toContain("gem-secret");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gem-secret");
    const body = JSON.parse(String(init.body));
    expect(body.systemInstruction.parts[0].text).toBe("Return JSON.");
    expect(body.contents[0].parts[0].text).toBe("Diff text");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("never echoes response body on HTTP error", async () => {
    const fetchMock = vi.fn(async () => new Response("secret policy text leaked", { status: 500 })) as unknown as typeof fetch;
    const client = geminiClient("gem-secret", fetchMock);
    await expect(client([{ role: "user", content: "hi" }])).rejects.toThrow(/^model_http_500$/);
  });
});

describe("modelsFromEnv", () => {
  it("returns null when neither GEMINI_API_KEY nor ANTHROPIC_API_KEY is set", () => {
    expect(modelsFromEnv({} as Env)).toBeNull();
  });

  it("returns two independent model clients when GEMINI_API_KEY is set", () => {
    const models = modelsFromEnv({ GEMINI_API_KEY: "gem-key" } as Env);
    expect(models).not.toBeNull();
    expect(models!.first).not.toBe(models!.second);
  });
});
