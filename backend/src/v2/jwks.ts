import type { JwksDocument, PublicEd25519Jwk } from "../../../packages/core/src/types.ts";
import type { Env } from "../index";
import { isObject } from "./validate";

/**
 * Public signing keys from PBOM_SIGNING_PUBLIC_JWKS (a JSON array, or a JWKS
 * object), current key first and rotated-out keys after it. Each key is rebuilt
 * from its public fields, so private material pasted there by mistake is dropped.
 */
export function publicJwks(env: Env): JwksDocument {
  if (!env.PBOM_SIGNING_PUBLIC_JWKS) return { keys: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(env.PBOM_SIGNING_PUBLIC_JWKS);
  } catch {
    console.warn("PBOM_SIGNING_PUBLIC_JWKS is not valid JSON; serving no keys");
    return { keys: [] };
  }
  const list = Array.isArray(raw) ? raw : isObject(raw) && Array.isArray(raw.keys) ? raw.keys : [];
  const keys: PublicEd25519Jwk[] = [];
  for (const k of list) {
    if (!isObject(k) || k.kty !== "OKP" || k.crv !== "Ed25519") continue;
    if (typeof k.x !== "string" || typeof k.kid !== "string" || !k.kid) continue;
    keys.push({ kty: "OKP", crv: "Ed25519", x: k.x, kid: k.kid, use: "sig", alg: "EdDSA" });
  }
  return { keys };
}

/** GET /.well-known/policypeek-jwks.json */
export function handleJwks(env: Env): Response {
  return Response.json(publicJwks(env), { headers: { "Cache-Control": "public, max-age=300" } });
}
