// Reads a pasted or dropped file for /stack/. Everything here runs in the
// browser: the file is never sent anywhere.
import {
  buildAiPbomV1,
  evaluatePolicyRules,
  verifyPbomWithJwks,
  type AiPbomDocument,
  type ContextEvaluation,
  type DetectedVendor,
  type JwksDocument,
  type PublicEd25519Jwk,
  type UsageContext,
} from "../../../packages/core/src/index.ts";
import { CATALOG_REGISTRY } from "../../../packages/core/src/registry/index.ts";
import { isRecord, parseJsonc } from "../../../packages/cli/src/scanner/manifests.ts";
import { parseMcpConfig } from "../../../packages/cli/src/scanner/mcp.ts";
import {
  hasSecretValues,
  cleanText,
  ENV_REFUSED,
  isSecretEnvName,
  isTooLarge,
  kindFromContent,
  kindFromName,
  matchVendors,
  scanManifest,
  SECRETS_REFUSED,
  SUPPORTED,
  TOO_LARGE,
  type ManifestKind,
} from "./manifestScan.ts";

export const PBOM_ISSUER = "https://api.getpolicypeek.com";

export const NOTHING_LISTED = "No dependencies, MCP servers or AI-PBOM found in that file.";

export interface StackImport {
  kind: ManifestKind | "mcp" | "pbom";
  vendors: DetectedVendor[];
  /** Named in the file but not in the catalog. */
  unknown: string[];
  pbom: AiPbomDocument | null;
}
export type ImportResult = { ok: true; value: StackImport } | { ok: false; error: string; secret?: true };

/** `fileName` is left out for pasted text. */
export function importStackFile(text: string, fileName = ""): ImportResult {
  if (isSecretEnvName(fileName)) return { ok: false, error: ENV_REFUSED, secret: true };
  if (isTooLarge(text)) return { ok: false, error: TOO_LARGE };
  // Before the type is worked out, so a paste we can't identify is checked too.
  if (!fileName && hasSecretValues(text)) return { ok: false, error: SECRETS_REFUSED, secret: true };

  const named = kindFromName(fileName);
  if (named !== "package.json" && (named || !/^\s*[{/]/.test(text.replace(/^\uFEFF/, "")))) {
    const kind = named ?? kindFromContent(text);
    if (!kind) return { ok: false, error: `Not a file we can read. Use ${SUPPORTED}.` };
    if (!named && hasSecretValues(text)) return { ok: false, error: SECRETS_REFUSED, secret: true };
    return { ok: true, value: { kind, vendors: scanManifest(kind, text), unknown: [], pbom: null } };
  }

  let doc: unknown;
  try {
    doc = parseJsonc(text);
  } catch {
    return { ok: false, error: "That isn't valid JSON." };
  }
  if (!isRecord(doc)) return { ok: false, error: `Not a file we can read. Use ${SUPPORTED}.` };

  if (isRecord(doc.payload) && Array.isArray(doc.payload.vendors)) {
    const known = new Set(CATALOG_REGISTRY.entries.map((e) => e.domain));
    const vendors: DetectedVendor[] = [];
    const unknown: string[] = [];
    for (const v of doc.payload.vendors.slice(0, 500)) {
      if (!isRecord(v) || typeof v.domain !== "string") continue;
      const domain = v.domain.toLowerCase();
      if (known.has(domain)) vendors.push({ domain, inferred_name: domain, inferred_context: "api_sdk", sources: [] });
      else unknown.push(cleanText(v.domain));
    }
    return { ok: true, value: { kind: "pbom", vendors, unknown, pbom: doc as unknown as AiPbomDocument } };
  }

  const mcp = isRecord(doc.mcpServers) || isRecord(doc.servers) || isRecord(doc.mcp);
  if (mcp) {
    const { detections, remoteHosts } = parseMcpConfig(text, ".mcp.json");
    const vendors = matchVendors(detections);
    const matched = new Set(vendors.flatMap((v) => v.sources.map((s) => s.identifier)));
    return { ok: true, value: { kind: "mcp", vendors, unknown: [...new Set(remoteHosts.map((r) => r.host).filter((h) => !matched.has(h)))], pbom: null } };
  }

  if (["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].some((k) => isRecord(doc[k]))) {
    return { ok: true, value: { kind: "package.json", vendors: scanManifest("package.json", text), unknown: [], pbom: null } };
  }
  return { ok: false, error: NOTHING_LISTED };
}

export interface EvaluationData {
  snapshot_date: string | null;
  contexts: Record<string, ContextEvaluation[]>;
}

export function exportPbom(domains: string[], context: UsageContext, data: EvaluationData, vendors: DetectedVendor[] = [], generatedAt?: string): AiPbomDocument {
  const picked = new Set(domains);
  const evaluations = (data.contexts[context] ?? []).filter((e) => picked.has(e.domain));
  return buildAiPbomV1({
    projectName: "PolicyPeek stack",
    policyPreset: "startup-default",
    catalogSnapshotDate: data.snapshot_date,
    evaluationResult: evaluatePolicyRules(evaluations, [], { context }),
    detectedVendors: vendors,
    generatedAt,
  });
}

/** Accepts one public JWK or a JWKS. Null when it is neither. */
export function parsePublicKeys(text: string): JwksDocument | null {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return null;
  }
  const keys = isRecord(doc) ? (Array.isArray(doc.keys) ? doc.keys : [doc]) : [];
  const valid = keys.filter((k) => isRecord(k) && k.kty === "OKP" && k.crv === "Ed25519" && typeof k.x === "string" && typeof k.kid === "string" && !("d" in k));
  return valid.length ? { keys: valid as unknown as PublicEd25519Jwk[] } : null;
}

export interface Verification {
  state: "verified" | "invalid" | "unsigned" | "unknown_key" | "unsupported";
  title: string;
  detail: string;
}

/** `ownKey`: the visitor supplied the key, so a match says nothing about PolicyPeek. */
export async function verifyStackPbom(doc: AiPbomDocument, keys: JwksDocument, ownKey: boolean): Promise<Verification> {
  if (!isRecord(doc.attestation)) return { state: "unsigned", title: "Not signed", detail: "This AI-PBOM has no signature, so nobody vouches for its content." };
  let result;
  try {
    result = await verifyPbomWithJwks(doc, keys);
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotSupportedError") {
      return { state: "unsupported", title: "Can't check here", detail: "This browser doesn't support Ed25519. Use npx policypeek verify, or a newer browser." };
    }
    return { state: "invalid", title: "Tampered / Invalid", detail: "The signature data is malformed." };
  }
  if (result.valid) {
    if (ownKey) {
      return { state: "verified", title: "Cryptographically Verified", detail: `Signed ${result.issued_at} by the key you pasted (${result.kid}). That key was not checked as PolicyPeek's.` };
    }
    if (result.issuer !== PBOM_ISSUER) return { state: "invalid", title: "Tampered / Invalid", detail: "The document names a different issuer." };
    return { state: "verified", title: "Cryptographically Verified", detail: `Signed by PolicyPeek on ${result.issued_at} with key ${result.kid}. The content has not changed since.` };
  }
  if (result.reason?.startsWith("unknown_kid")) {
    return { state: "unknown_key", title: "Key not found", detail: "The document names a signing key that isn't in the key set, so it can't be trusted." };
  }
  return {
    state: "invalid",
    title: "Tampered / Invalid",
    detail: result.reason === "payload_digest_mismatch" ? "The content was changed after it was signed." : "The signature doesn't match the content.",
  };
}
