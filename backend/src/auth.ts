import type { Env } from "./index";

export type Tier = "free" | "paid";

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The one test for "is this customer on Pro right now". */
export function isActivePro(plan: string | null, status: string | null): boolean {
  return plan === "pro" && (status === "active" || status === "trialing");
}

interface ApiKeyRow {
  id: number;
  tier: Tier;
  user_id: number | null;
  last_used_at: string | null;
  plan: string | null;
  subscription_status: string | null;
}

const LAST_USED_STEP_MS = 60 * 60 * 1000;

// A missing or invalid key resolves to "free" rather than an error — /v1/lookup
// is public at the free tier; a key only unlocks the paid-tier response shape.
// A customer's own key is worth what their subscription is worth on this very
// request, so cancelling or revoking takes effect at once. `tier` only counts
// for keys added by hand (user_id NULL).
export async function resolveTier(request: Request, env: Env): Promise<Tier> {
  return (await resolveCaller(request, env)).tier;
}

export interface Caller {
  tier: Tier;
  /** The key was added by hand (Elliot's own scripts). Never true for a key a customer made. */
  operator: boolean;
  /** The account behind a customer's own working Pro key, else null. */
  customerId: number | null;
}

const FREE_CALLER: Caller = { tier: "free", operator: false, customerId: null };

/** Like resolveTier, for callers that must tell our own keys from customers' paid ones. */
export async function resolveCaller(request: Request, env: Env): Promise<Caller> {
  const key = request.headers.get("X-Api-Key");
  if (!key) return FREE_CALLER;

  const hash = await sha256Hex(key);
  const row = await env.DB.prepare(
    `SELECT k.id, k.tier, k.user_id, k.last_used_at, u.plan, u.subscription_status
       FROM api_keys k
       LEFT JOIN users u ON u.id = k.user_id
      WHERE k.key_hash = ? AND k.revoked = 0 AND k.revoked_at IS NULL`,
  )
    .bind(hash)
    .first<ApiKeyRow>();

  if (!row) return FREE_CALLER;
  if (row.user_id === null) return { tier: row.tier, operator: row.tier === "paid", customerId: null };
  if (!isActivePro(row.plan, row.subscription_status)) return FREE_CALLER;
  await recordUse(env, row);
  return { tier: "paid", operator: false, customerId: row.user_id };
}

// At most one write per key per hour. Failing to record it must not fail the request.
async function recordUse(env: Env, row: ApiKeyRow): Promise<void> {
  const now = Date.now();
  if (row.last_used_at && now - Date.parse(row.last_used_at) < LAST_USED_STEP_MS) return;
  try {
    await env.DB.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").bind(new Date(now).toISOString(), row.id).run();
  } catch {
    console.warn("[auth] could not record API key use");
  }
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
