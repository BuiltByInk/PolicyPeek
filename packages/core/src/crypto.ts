import { computeCanonicalSha256 } from "./pbom.ts";
import type {
  AiPbomDocument,
  AiPbomPayload,
  JwksDocument,
  PbomAttestation,
  PublicEd25519Jwk,
} from "./types.ts";

export interface GeneratedEd25519KeyPair {
  kid: string;
  publicJwk: PublicEd25519Jwk;
  privateJwk: JsonWebKey & { kty: "OKP"; crv: "Ed25519"; x: string; d: string; kid: string };
}

export interface VerificationResult {
  valid: boolean;
  reason?: string;
  kid?: string;
  issuer?: string;
  issued_at?: string;
  payload_sha256?: string;
}

/**
 * Generates an ephemeral Ed25519 keypair in JWK format using Web Crypto API.
 * Intended for key provisioning tooling and local unit tests (never commit private JWKs).
 */
export async function generateEd25519KeyPair(kid: string): Promise<GeneratedEd25519KeyPair> {
  const kp = (await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const pub = (await crypto.subtle.exportKey("jwk", kp.publicKey)) as JsonWebKey;
  const priv = (await crypto.subtle.exportKey("jwk", kp.privateKey)) as JsonWebKey;

  if (!pub.x || !priv.x || !priv.d) {
    throw new Error("Unexpected Ed25519 JWK export shape");
  }

  return {
    kid,
    publicJwk: {
      kty: "OKP",
      crv: "Ed25519",
      x: pub.x,
      kid,
      use: "sig",
      alg: "EdDSA",
    },
    privateJwk: {
      kty: "OKP",
      crv: "Ed25519",
      x: priv.x,
      d: priv.d,
      kid,
    },
  };
}

/**
 * Builds the canonical signing input string bound to issuer, timestamp, kid, and payload digest.
 */
export function buildSigningInput(params: {
  issuer: string;
  kid: string;
  issued_at: string;
  payload_sha256: string;
}): string {
  return `policypeek-pbom-v1\n${params.issuer}\n${params.kid}\n${params.issued_at}\n${params.payload_sha256}`;
}

export async function signPbomPayload(
  payload: AiPbomPayload,
  opts: {
    privateJwk: JsonWebKey;
    kid: string;
    issuer?: string;
    issuedAt?: string;
  },
): Promise<AiPbomDocument> {
  const issuer = opts.issuer ?? "https://api.getpolicypeek.com";
  const issued_at = opts.issuedAt ?? new Date().toISOString();
  const payload_sha256 = await computeCanonicalSha256(payload);

  const signingInput = buildSigningInput({
    issuer,
    kid: opts.kid,
    issued_at,
    payload_sha256,
  });

  const privateKey = await crypto.subtle.importKey(
    "jwk",
    opts.privateJwk,
    "Ed25519",
    false,
    ["sign"],
  );

  const signatureBuffer = await crypto.subtle.sign(
    "Ed25519",
    privateKey,
    new TextEncoder().encode(signingInput),
  );

  const attestation: PbomAttestation = {
    alg: "EdDSA",
    kid: opts.kid,
    issuer,
    issued_at,
    payload_sha256,
    signature: bytesToBase64Url(new Uint8Array(signatureBuffer)),
  };

  return { payload, attestation };
}

export async function verifyPbomAttestation(
  doc: AiPbomDocument,
  publicJwk: PublicEd25519Jwk,
): Promise<VerificationResult> {
  const att = doc.attestation;
  if (!att) {
    return { valid: false, reason: "missing_attestation" };
  }
  if (att.alg !== "EdDSA") {
    return { valid: false, reason: `unsupported_alg:${att.alg}` };
  }
  if (publicJwk.kid !== att.kid) {
    return { valid: false, reason: `kid_mismatch:${att.kid}` };
  }

  const computedHash = await computeCanonicalSha256(doc.payload);
  if (computedHash !== att.payload_sha256) {
    return {
      valid: false,
      reason: "payload_digest_mismatch",
      kid: att.kid,
      issuer: att.issuer,
      issued_at: att.issued_at,
      payload_sha256: computedHash,
    };
  }

  let sigBytes: Uint8Array;
  try {
    sigBytes = base64UrlToBytes(att.signature);
  } catch {
    return { valid: false, reason: "malformed_signature_encoding" };
  }

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    { kty: "OKP", crv: "Ed25519", x: publicJwk.x },
    "Ed25519",
    false,
    ["verify"],
  );

  const signingInput = buildSigningInput({
    issuer: att.issuer,
    kid: att.kid,
    issued_at: att.issued_at,
    payload_sha256: att.payload_sha256,
  });

  const ok = await crypto.subtle.verify(
    "Ed25519",
    publicKey,
    sigBytes as BufferSource,
    new TextEncoder().encode(signingInput),
  );

  return ok
    ? {
        valid: true,
        kid: att.kid,
        issuer: att.issuer,
        issued_at: att.issued_at,
        payload_sha256: computedHash,
      }
    : {
        valid: false,
        reason: "invalid_signature",
        kid: att.kid,
        issuer: att.issuer,
        issued_at: att.issued_at,
        payload_sha256: computedHash,
      };
}

export async function verifyPbomWithJwks(
  doc: AiPbomDocument,
  jwks: JwksDocument,
): Promise<VerificationResult> {
  if (!doc.attestation) {
    return { valid: false, reason: "missing_attestation" };
  }
  const key = jwks.keys.find(
    (k) => k.kid === doc.attestation?.kid && k.kty === "OKP" && k.crv === "Ed25519",
  );
  if (!key) {
    return { valid: false, reason: `unknown_kid:${doc.attestation.kid}` };
  }
  return verifyPbomAttestation(doc, key);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64url.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  // One value, one spelling. The last character of a 64-byte signature has four
  // spare bits, so without this 16 different signature strings would all verify.
  if (bytesToBase64Url(out) !== b64url) throw new Error("non-canonical base64url");
  return out;
}
