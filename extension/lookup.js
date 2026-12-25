// The catalog API. Called only from the popup, never when a page loads.
import { API_BASE_URL } from "./config.js";
import { fromV1, fromV2 } from "./plans.js";

const get = (path, domain) =>
  fetch(`${API_BASE_URL}${path}?domain=${encodeURIComponent(domain)}`, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) });

/**
 * The result for a domain, or null when it isn't in the catalog. Throws when the
 * API doesn't answer.
 *
 * The site's own address only ever goes to /v1/lookup, which stores nothing.
 * /v2/lookup counts domains it doesn't know, and the privacy notice promises that
 * the extension's lookups aren't counted, so it is asked only about the catalog
 * domain that v1 has just matched. Without a v2 answer the v1 result stands.
 */
export async function lookUp(domain) {
  const res = await get("/v1/lookup", domain);
  if (res.status === 404) return null;
  const basic = res.ok ? fromV1(await res.json()) : null;
  if (!basic) throw new Error(`Lookup failed (${res.status})`);
  if (!basic.domain) return basic;
  try {
    const full = await get("/v2/lookup", basic.domain);
    return (full.ok && fromV2(await full.json())) || basic;
  } catch {
    return basic;
  }
}
