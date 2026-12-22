/**
 * Passwordless magic-link authentication & cookie session helpers.
 *
 * Security invariants:
 *  - Pure Web Crypto API (crypto.getRandomValues + crypto.subtle) — no Node-only imports.
 *  - Plaintext magic-link and session tokens are NEVER stored in D1; only SHA-256 hex digests.
 *  - Magic-link redemption is atomic (`UPDATE ... WHERE used_at IS NULL AND expires_at > ?`)
 *    and checks `meta.changes === 1` to prevent concurrent replay races.
 *  - All D1 queries are parameterized via `.bind(...)`.
 */

export type UserPlan = "free" | "starter" | "pro";
export type SubscriptionStatus = "inactive" | "trialing" | "active" | "past_due" | "canceled";

export interface UserRecord {
  id: string;
  email: string;
  stripe_customer_id: string | null;
  plan: UserPlan;
  subscription_status: SubscriptionStatus;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface MagicLinkResult {
  token: string;
  email: string;
  expiresAt: string;
}

export interface RedeemMagicLinkResult {
  user: UserRecord;
  sessionToken: string;
  expiresAt: string;
}

export const MAGIC_LINK_TTL_SECONDS = 15 * 60; // 15 minutes
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
export const SESSION_COOKIE_NAME = "pp_session";

const EMAIL_LOCAL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const EMAIL_TLD_RE = /^[a-z]{2,63}$/;

/**
 * Generates a cryptographically random 32-byte opaque token encoded as base64url (no padding).
 */
export function generateOpaqueToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Computes the SHA-256 hex digest of a token. D1 only ever stores this digest.
 */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Normalizes and strictly validates an email address (trim, lowercase, <= 254 chars).
 * Returns the normalized email string, or null if invalid.
 */
export function normalizeEmail(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length === 0 || trimmed.length > 254) return null;
  // Reject whitespace or control characters anywhere in the address.
  if (/[\s\x00-\x1f\x7f]/.test(trimmed)) return null;

  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf("@")) return null;

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  if (local.length === 0 || local.length > 64) return null;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return null;
  if (!EMAIL_LOCAL_RE.test(local)) return null;

  if (domain.length === 0 || domain.length > 253) return null;
  const labels = domain.split(".");
  if (labels.length < 2) return null;
  for (const label of labels) {
    if (!EMAIL_LABEL_RE.test(label)) return null;
  }
  const tld = labels[labels.length - 1];
  if (!EMAIL_TLD_RE.test(tld)) return null;

  return trimmed;
}

/**
 * Creates a single-use magic link with a 15-minute TTL.
 * Stores ONLY the SHA-256 token hash in D1 and returns the plaintext token once
 * so the caller can hand it to the email sender.
 */
export async function createMagicLink(
  db: D1Database,
  rawEmail: string,
  now: Date = new Date(),
): Promise<MagicLinkResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) {
    throw new Error("Invalid email address");
  }

  const token = generateOpaqueToken();
  const tokenHash = await hashToken(token);
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + MAGIC_LINK_TTL_SECONDS * 1000).toISOString();

  await db
    .prepare("INSERT INTO magic_links (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(tokenHash, email, expiresAt, createdAt)
    .run();

  return { token, email, expiresAt };
}

/**
 * Atomically redeems a magic-link token, upserts the user record, and mints a 30-day session.
 * Returns null if the token is invalid, expired, or has already been used.
 */
export async function redeemMagicLink(
  db: D1Database,
  rawToken: string,
  now: Date = new Date(),
): Promise<RedeemMagicLinkResult | null> {
  if (typeof rawToken !== "string" || rawToken.trim().length === 0) return null;

  const tokenHash = await hashToken(rawToken);
  const nowIso = now.toISOString();

  // Atomic single-use claim: succeeds for at most one concurrent caller.
  const claim = await db
    .prepare("UPDATE magic_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?")
    .bind(nowIso, tokenHash, nowIso)
    .run();

  if ((claim.meta?.changes ?? 0) !== 1) {
    return null;
  }

  const linkRow = await db
    .prepare("SELECT email FROM magic_links WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ email: string }>();

  if (!linkRow) return null;

  const newUserId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO users (id, email, plan, subscription_status, created_at, updated_at)
       VALUES (?, ?, 'free', 'inactive', ?, ?)
       ON CONFLICT(email) DO UPDATE SET updated_at = excluded.updated_at`,
    )
    .bind(newUserId, linkRow.email, nowIso, nowIso)
    .run();

  const user = await db
    .prepare(
      `SELECT id, email, stripe_customer_id, plan, subscription_status,
              stripe_subscription_id, current_period_end, created_at, updated_at
       FROM users
       WHERE email = ?`,
    )
    .bind(linkRow.email)
    .first<UserRecord>();

  if (!user) return null;

  const sessionToken = generateOpaqueToken();
  const sessionHash = await hashToken(sessionToken);
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();

  await db
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(sessionHash, user.id, expiresAt, nowIso)
    .run();

  return { user, sessionToken, expiresAt };
}

/**
 * Resolves the authenticated user for a raw session token, or null if invalid/expired.
 */
export async function getSessionUser(
  db: D1Database,
  rawSessionToken: string,
  now: Date = new Date(),
): Promise<UserRecord | null> {
  if (typeof rawSessionToken !== "string" || rawSessionToken.trim().length === 0) return null;

  const tokenHash = await hashToken(rawSessionToken);
  const nowIso = now.toISOString();

  const user = await db
    .prepare(
      `SELECT u.id, u.email, u.stripe_customer_id, u.plan, u.subscription_status,
              u.stripe_subscription_id, u.current_period_end, u.created_at, u.updated_at
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, nowIso)
    .first<UserRecord>();

  return user ?? null;
}

/**
 * Revokes a session by deleting its hashed token from D1.
 */
export async function revokeSession(db: D1Database, rawSessionToken: string): Promise<boolean> {
  if (typeof rawSessionToken !== "string" || rawSessionToken.trim().length === 0) return false;

  const tokenHash = await hashToken(rawSessionToken);
  const res = await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  return (res.meta?.changes ?? 0) > 0;
}

/**
 * Builds the Set-Cookie header value for an authenticated session.
 */
export function buildSessionCookie(token: string, maxAgeSeconds: number = SESSION_TTL_SECONDS): string {
  const safeMaxAge = Math.max(0, Math.floor(maxAgeSeconds));
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${safeMaxAge}`;
}

/**
 * Builds the Set-Cookie header value that immediately clears the session cookie.
 */
export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

/**
 * Extracts the raw session token from a Cookie request header, or null if absent.
 */
export function readSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx < 0) continue;
    const name = part.slice(0, eqIdx).trim();
    if (name !== SESSION_COOKIE_NAME) continue;
    const value = part.slice(eqIdx + 1).trim();
    return value.length > 0 ? value : null;
  }
  return null;
}
