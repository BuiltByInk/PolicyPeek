// Self-serve API keys for Pro customers (24 Dec 2026). A key is shown once, when
// it is made, and stored only as a SHA-256 hash. What it unlocks is decided per
// request in auth.ts, from the owner's current subscription.
import { isActivePro, sha256Hex } from "./auth";
import { readBodyLimited } from "./check";
import { generateRandomToken, requireCustomerSession, type CustomerUser } from "./customerAuth";
import type { Env } from "./index";

export const MAX_ACTIVE_API_KEYS = 5;
const KEY_START = "pp_live_";
const PREFIX_CHARS = 12;
const MAX_LABEL_CHARS = 60;
const MAX_BODY_BYTES = 2_048;
const MAX_LISTED = 50;

interface KeyRow {
  id: number;
  label: string | null;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

const toPublic = (k: KeyRow) => ({
  id: k.id,
  label: k.label,
  masked_key: `${k.key_prefix}...`,
  created_at: k.created_at,
  last_used_at: k.last_used_at,
  revoked_at: k.revoked_at,
});

async function requirePro(request: Request, env: Env): Promise<CustomerUser | Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!isActivePro(session.user.plan, session.user.subscription_status)) {
    return Response.json({ error: "pro_plan_required", message: "API keys need an active Pro plan." }, { status: 403 });
  }
  return session.user;
}

export async function handleListApiKeys(request: Request, env: Env): Promise<Response> {
  const user = await requirePro(request, env);
  if (user instanceof Response) return user;
  // Active keys first, so a long history can never push one off the list.
  const { results } = await env.DB.prepare(
    `SELECT id, label, key_prefix, created_at, last_used_at, revoked_at
       FROM api_keys
      WHERE user_id = ?
      ORDER BY revoked ASC, id DESC
      LIMIT ?`,
  )
    .bind(user.id, MAX_LISTED)
    .all<KeyRow>();
  return Response.json({ ok: true, max_active: MAX_ACTIVE_API_KEYS, keys: results.map(toPublic) }, { headers: { "Cache-Control": "no-store" } });
}

/** The label, or null when the body is not usable. */
async function readLabel(request: Request): Promise<string | null> {
  const text = await readBodyLimited(request, MAX_BODY_BYTES);
  if (text === null) return null;
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  const raw = (body as { label?: unknown } | null)?.label;
  if (typeof raw !== "string") return null;
  const label = raw.trim();
  return label.length >= 1 && label.length <= MAX_LABEL_CHARS && !/\p{C}/u.test(label) ? label : null;
}

export async function handleCreateApiKey(request: Request, env: Env): Promise<Response> {
  const user = await requirePro(request, env);
  if (user instanceof Response) return user;
  const label = await readLabel(request);
  if (label === null) {
    return Response.json({ error: "invalid_label", message: `Give the key a name of 1 to ${MAX_LABEL_CHARS} characters.` }, { status: 400 });
  }

  const key = KEY_START + generateRandomToken(32);
  // The count is part of the INSERT, so parallel requests can't pass the limit.
  const row = await env.DB.prepare(
    `INSERT INTO api_keys (key_hash, tier, label, user_id, key_prefix)
     SELECT ?, 'free', ?, ?, ?
      WHERE (SELECT COUNT(*) FROM api_keys WHERE user_id = ? AND revoked = 0) < ?
     RETURNING id, label, key_prefix, created_at, last_used_at, revoked_at`,
  )
    .bind(await sha256Hex(key), label, user.id, key.slice(0, PREFIX_CHARS), user.id, MAX_ACTIVE_API_KEYS)
    .first<KeyRow>();
  if (!row) {
    return Response.json(
      { error: "api_key_limit_reached", max_active: MAX_ACTIVE_API_KEYS, message: `You can have ${MAX_ACTIVE_API_KEYS} active keys. Revoke one first.` },
      { status: 409 },
    );
  }
  return Response.json({ ok: true, api_key: key, key: toPublic(row) }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function handleRevokeApiKey(request: Request, env: Env, id: number): Promise<Response> {
  const user = await requirePro(request, env);
  if (user instanceof Response) return user;
  const row = await env.DB.prepare(
    `UPDATE api_keys
        SET revoked = 1, revoked_at = ?
      WHERE id = ? AND user_id = ? AND revoked = 0
      RETURNING id, label, key_prefix, created_at, last_used_at, revoked_at`,
  )
    .bind(new Date().toISOString(), id, user.id)
    .first<KeyRow>();
  // The same answer for "not yours" and "doesn't exist".
  if (!row) return Response.json({ error: "api_key_not_found" }, { status: 404 });
  return Response.json({ ok: true, key: toPublic(row) });
}
