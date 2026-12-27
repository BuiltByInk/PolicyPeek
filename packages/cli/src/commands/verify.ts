import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { verifyPbomWithJwks, type AiPbomDocument, type JwksDocument } from "../../../core/src/index.ts";
import { DEFAULT_API_BASE, PolicyPeekApi } from "../catalog.ts";
import { CliError } from "../errors.ts";
import { plain } from "../formatters/pretty.ts";
import type { Io } from "../io.ts";
import { isRecord } from "../scanner/manifests.ts";

const REASONS: Record<string, string> = {
  missing_attestation: "the document is not signed",
  payload_digest_mismatch: "the document was changed after it was signed",
  invalid_signature: "the signature does not match",
};

function readJson(io: Io, path: string): unknown {
  let text: string;
  try {
    text = readFileSync(resolve(io.cwd, path), "utf8");
  } catch {
    throw new CliError(`Could not read ${path}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new CliError(`${path} is not valid JSON`);
  }
}

export async function verifyCommand(io: Io, file: string | undefined, flags: { jwks?: string; "api-base"?: string }): Promise<number> {
  if (!file) throw new CliError("Which file? For example: policypeek verify ai-pbom.json");
  const doc = readJson(io, file);
  if (!isRecord(doc) || !isRecord(doc.payload)) throw new CliError(`${file} is not an AI-PBOM document`);

  const jwks = (flags.jwks ? readJson(io, flags.jwks) : await new PolicyPeekApi({ base: flags["api-base"], fetch: io.fetch, offlineHint: " Use --jwks <file> to check against a saved key set." }).jwks()) as JwksDocument;
  if (!isRecord(jwks) || !Array.isArray(jwks.keys)) throw new CliError("The key set has no keys array");

  const att = isRecord(doc.attestation) ? doc.attestation : {};
  let valid = false;
  let reason: string | undefined;
  try {
    ({ valid, reason } = await verifyPbomWithJwks(doc as unknown as AiPbomDocument, jwks));
  } catch {
    reason = "malformed";
  }
  // The signature covers the issuer field, so a different issuer is a different claim.
  const issuer = flags["api-base"] ? new URL(flags["api-base"]).origin : DEFAULT_API_BASE;
  if (valid && att.issuer !== DEFAULT_API_BASE && att.issuer !== issuer) {
    valid = false;
    reason = "unexpected issuer";
  }
  for (const [label, key] of [["Key", "kid"], ["Issuer", "issuer"], ["Signed", "issued_at"], ["SHA-256", "payload_sha256"]] as const) {
    if (typeof att[key] === "string") io.out(`${label.padEnd(9)}${plain(att[key])}\n`);
  }
  if (valid) {
    io.out(`${io.paint("green", "PASS")}     signed by PolicyPeek and unchanged since\n`);
    return 0;
  }
  const known = reason?.startsWith("unknown_kid") ? "it was signed with a key that is not in the key set" : REASONS[reason ?? ""];
  io.out(`${io.paint("red", "FAIL")}     ${known ?? plain(reason ?? "not valid")}\n`);
  return 1;
}
