import type { Env } from "./index";

export type Tier = "free" | "paid";

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface ApiKeyRow {
  tier: Tier;
  revoked: number;
}

// A missing or invalid key resolves to "free" rather than an error — /v1/lookup
// is public at the free tier; a key only unlocks the paid-tier response shape.
export async function resolveTier(request: Request, env: Env): Promise<Tier> {
  const key = request.headers.get("X-Api-Key");
  if (!key) return "free";

  const hash = await sha256Hex(key);
  const row = await env.DB.prepare("SELECT tier, revoked FROM api_keys WHERE key_hash = ?")
    .bind(hash)
    .first<ApiKeyRow>();

  if (!row || row.revoked) return "free";
  return row.tier;
}

// POST /v1/check used to reject a missing/invalid key outright instead of
// degrading to free, on the theory that the endpoint costs money to run
// (outbound fetch + LLM call). That's superseded by a real server-side
// daily cap on the free identity instead (see rateLimit.ts) -- /v1/check
// now resolves tier exactly like /v1/lookup via resolveTier() above, so a
// missing/invalid key just means "free, rate-limited" rather than a 401.

// Client identity for rate limits. It lives in its own file so workers/mcp-server
// can share it without the rest of this one.
export { getClientIp, normalizeIpForRateLimit } from "./clientIp";

// Constant-time comparison. Hashing both sides first means the byte-compare
// loop always runs over equal-length digests, so a plain "==" length check
// (or bailing out on the first differing byte) can't leak how much of the
// caller's token was correct via timing.
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const [digestA, digestB] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  let diff = 0;
  for (let i = 0; i < digestA.length; i++) {
    diff |= digestA.charCodeAt(i) ^ digestB.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Browser access to the admin-only challenge-log form (2 Dec 2026): HTTP Basic
 * auth whose password is the same ADMIN_TOKEN (username ignored), compared in
 * constant time. Only the form route accepts this; every other admin route
 * still needs the X-Admin-Token header.
 */
export async function requireAdminBasic(request: Request, env: Env): Promise<boolean> {
  const h = request.headers.get("Authorization");
  if (!h || !env.ADMIN_TOKEN) return false;
  const m = /^Basic ([A-Za-z0-9+/=]+)$/.exec(h.trim());
  if (!m) return false;
  let decoded: string;
  try {
    decoded = atob(m[1]);
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  return timingSafeEqual(decoded.slice(i + 1), env.ADMIN_TOKEN);
}

export async function requireAdminToken(request: Request, env: Env): Promise<boolean> {
  const provided = request.headers.get("X-Admin-Token");
  if (!provided || !env.ADMIN_TOKEN) return false;
  return timingSafeEqual(provided, env.ADMIN_TOKEN);
}
