#!/usr/bin/env node
/**
 * Makes the Ed25519 key pair that signs AI-PBOMs. Local only: no network, no files.
 *
 *   KEYS="$(node scripts/pbom-signing-keys.mjs new)"
 *   printf '%s' "$KEYS" | node scripts/pbom-signing-keys.mjs pick PBOM_SIGNING_KID
 *
 * `new` prints all three Worker values as JSON, PRIVATE KEY INCLUDED, so it refuses
 * to write to a terminal. `pick` prints one of them, with no trailing newline.
 * Usage in order: DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md, step 4.
 */
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { generateEd25519KeyPair } from "../packages/core/src/crypto.ts";

const NAMES = ["PBOM_SIGNING_PRIVATE_JWK", "PBOM_SIGNING_KID", "PBOM_SIGNING_PUBLIC_JWKS"];
const [command, name] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (command === "new") {
  if (process.stdout.isTTY) fail('This would show the private key on screen. Use KEYS="$(node scripts/pbom-signing-keys.mjs new)".');
  const kid = `pbom-${new Date().toISOString().slice(0, 10)}-${randomBytes(3).toString("hex")}`;
  const pair = await generateEd25519KeyPair(kid);
  process.stdout.write(
    JSON.stringify({
      PBOM_SIGNING_PRIVATE_JWK: JSON.stringify(pair.privateJwk),
      PBOM_SIGNING_KID: kid,
      PBOM_SIGNING_PUBLIC_JWKS: JSON.stringify([pair.publicJwk]),
    }),
  );
  console.error(`New key: ${kid}`);
} else if (command === "pick" && NAMES.includes(name)) {
  let value;
  try {
    value = JSON.parse(readFileSync(0, "utf8"))[name];
  } catch {}
  if (typeof value !== "string" || !value) fail("Nothing to read. Run the `new` step first, in this same terminal.");
  process.stdout.write(value);
} else {
  fail(`Usage: pbom-signing-keys.mjs new | pick <${NAMES.join("|")}>`);
}
