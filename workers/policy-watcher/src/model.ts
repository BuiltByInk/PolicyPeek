// The only place the watcher talks to a model. Same provider and model as the
// backend's extraction step (backend/src/extraction.ts). Used solely for the
// two independent verdict calls on a detected wording change (verdict.ts).
// Fixed host, not attacker-influenced, so a plain fetch (not safeFetch).
import type { ModelClient } from "./verdict";

export const VERDICT_MODEL = "claude-haiku-4-5-20251001";
export const GEMINI_VERDICT_MODEL = "gemini-3.5-flash-lite";
export const MODEL_TIMEOUT_MS = 60_000;
const ENDPOINT = "https://api.anthropic.com/v1/messages";
const GEMINI_ENDPOINT_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export function geminiClient(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  model: string = GEMINI_VERDICT_MODEL
): ModelClient {
  return async (messages) => {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const contents = messages
      .filter((m) => m.role === "user")
      .map((m) => ({ role: "user" as const, parts: [{ text: m.content }] }));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
    try {
      const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`;
      const res = await fetchImpl(url, {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents,
          generationConfig: { temperature: 0, maxOutputTokens: 1024, responseMimeType: "application/json" },
        }),
      });
      // Never log or store the response body on error (could echo policy text).
      if (!res.ok) throw new Error(`model_http_${res.status}`);
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
      if (!text) throw new Error("model_no_text");
      return text;
    } finally {
      clearTimeout(timer);
    }
  };
}

export function anthropicClient(apiKey: string, fetchImpl: typeof fetch = fetch): ModelClient {
  return async (messages) => {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const user = messages.filter((m) => m.role === "user").map((m) => ({ role: "user" as const, content: m.content }));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
    try {
      const res = await fetchImpl(ENDPOINT, {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: VERDICT_MODEL, max_tokens: 1024, system, messages: user }),
      });
      // Never log or store the response body on error (could echo policy text).
      if (!res.ok) throw new Error(`model_http_${res.status}`);
      const data = (await res.json()) as { content?: { type: string; text?: string }[] };
      const text = data.content?.find((b) => b.type === "text")?.text;
      if (!text) throw new Error("model_no_text");
      return text;
    } finally {
      clearTimeout(timer);
    }
  };
}
