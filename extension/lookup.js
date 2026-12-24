// The catalog API. Called only from the popup, never when a page loads.
import { API_BASE_URL } from "./config.js";
import { fromV1, fromV2 } from "./plans.js";

const get = (path, domain) =>
  fetch(`${API_BASE_URL}${path}?domain=${encodeURIComponent(domain)}`, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) });

/**
 * The result for a domain, or null when it isn't in the catalog. Uses /v2/lookup,
 * and /v1/lookup when v2 is missing, failing, slow or answers something else.
 * Throws when neither answers.
 */
export async function lookUp(domain) {
  try {
    const res = await get("/v2/lookup", domain);
    const body = await res.json();
    // An API without v2 also answers 404 not_found, but doesn't name the domain.
    if (res.status === 404 && body?.error === "not_found" && body.domain) return null;
    const result = res.ok ? fromV2(body) : null;
    if (result) return result;
  } catch {
    // Try v1.
  }
  const res = await get("/v1/lookup", domain);
  if (res.status === 404) return null;
  const result = res.ok ? fromV1(await res.json()) : null;
  if (!result) throw new Error(`Lookup failed (${res.status})`);
  return result;
}
