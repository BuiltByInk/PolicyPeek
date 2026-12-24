const TTL_SECONDS = 300;
const KEY_ORIGIN = "https://cache.policypeek-mcp.invalid";

/** Minimal shape of `caches.default`, so tests can pass a plain map. */
export interface EdgeCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

/**
 * Caches the API's public answers at the edge. /v2/audit is a POST, but the same
 * domains and plan always give the same answer, so it is keyed by its body.
 * Anything carrying a caller's key, or any other call, goes straight through.
 */
export function cachedFetch(cache: EdgeCache, waitUntil: (p: Promise<unknown>) => void, upstream: typeof fetch): typeof fetch {
  return async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const cacheable =
      !new Headers(init?.headers).has("X-Api-Key") &&
      ((method === "GET" && ["/v2/lookup", "/v2/changes", "/v2/registry"].includes(url.pathname)) || (method === "POST" && url.pathname === "/v2/audit"));
    if (!cacheable) return upstream(input, init);

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${method} ${url.href}\n${init?.body ?? ""}`));
    const key = `${KEY_ORIGIN}/${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
    const hit = await cache.match(key);
    if (hit) return hit;

    const res = await upstream(input, init);
    if (res.status === 200) {
      const copy = new Response(res.clone().body, {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${TTL_SECONDS}` },
      });
      waitUntil(cache.put(key, copy).catch(() => {}));
    }
    return res;
  };
}
