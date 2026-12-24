import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { signPbomPayload, verifyPbomWithJwks } from "../../packages/core/src/index.ts";

const SCRIPT = fileURLToPath(new URL("../pbom-signing-keys.mjs", import.meta.url));
const run = (args, input) => spawnSync(process.execPath, [SCRIPT, ...args], { input, encoding: "utf8" });

test("the runbook's shell steps give three matching values, exactly as the Worker needs them", async () => {
  const sh = `KEYS="$("$NODE" "$SCRIPT" new 2>/dev/null)"
for n in PBOM_SIGNING_PRIVATE_JWK PBOM_SIGNING_KID PBOM_SIGNING_PUBLIC_JWKS; do printf '%s' "$KEYS" | "$NODE" "$SCRIPT" pick $n; echo; done`;
  const [priv, kid, pub, end] = execFileSync("sh", ["-c", sh], { encoding: "utf8", env: { ...process.env, NODE: process.execPath, SCRIPT } }).split("\n");
  assert.equal(end, "");
  const keys = JSON.parse(pub);
  assert.match(kid, /^pbom-\d{4}-\d\d-\d\d-[0-9a-f]{6}$/);
  assert.deepEqual([keys.length, keys[0].kid, "d" in keys[0]], [1, kid, false]);
  const doc = await signPbomPayload({ any: "payload" }, { privateJwk: JSON.parse(priv), kid });
  assert.equal((await verifyPbomWithJwks(doc, { keys })).valid, true);
});

test("never prints the private key to stderr, and explains wrong use", () => {
  const made = run(["new"]);
  assert.ok(!made.stderr.includes(JSON.parse(JSON.parse(made.stdout).PBOM_SIGNING_PRIVATE_JWK).d));
  for (const bad of [run([]), run(["pick", "OTHER"], made.stdout), run(["pick", "PBOM_SIGNING_KID"], "")]) {
    assert.deepEqual([bad.status, bad.stdout], [1, ""]);
  }
});
