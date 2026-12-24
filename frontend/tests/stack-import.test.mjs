// /stack/ import, AI-PBOM export and signature check (all in the browser).
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateContext, generateEd25519KeyPair, signPbomPayload } from "../../packages/core/src/index.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";
import { exportPbom, importStackFile, parsePublicKeys, verifyStackPbom } from "../src/lib/stackImport.ts";

const contexts = Object.fromEntries(["consumer_free", "api_sdk"].map((c) => [c, snapshotTools().map((t) => evaluateContext(t, c))]));
const data = { snapshot_date: "2026-12-23", contexts };
const domains = (text) => importStackFile(text).value.vendors.map((v) => v.domain).sort();

test("reads package.json, MCP configs and AI-PBOMs", () => {
  assert.deepEqual(domains('{"dependencies":{"openai":"4","react":"19"},"devDependencies":{"@anthropic-ai/sdk":"1"}}'), ["claude.com", "openai.com"]);
  const mcp = importStackFile('{"mcpServers":{"n":{"command":"npx","args":["@notionhq/notion-mcp-server"],"env":{"NOTION_TOKEN":"s3cret"}},"x":{"url":"https://mcp.example.dev/s3cret"}}}');
  assert.deepEqual([mcp.value.vendors.map((v) => v.domain), mcp.value.unknown], [["notion.com"], ["mcp.example.dev"]]);
  assert.ok(!JSON.stringify(mcp).includes("s3cret"));
  const pbom = exportPbom(["openai.com", "claude.com"], "api_sdk", data);
  assert.deepEqual(domains(JSON.stringify(pbom)), ["claude.com", "openai.com"]);
});

test("explains files it can't use", () => {
  for (const bad of ["", "{", "[]", "{}", '{"name":"x"}', " ".repeat(2_000_001)]) assert.equal(importStackFile(bad).ok, false);
  const odd = importStackFile('{"payload":{"vendors":[null,{"domain":5},{"domain":"nope.example"}]}}');
  assert.deepEqual([odd.value.vendors, odd.value.unknown], [[], ["nope.example"]]);
});

test("exports an AI-PBOM v1 that marks unchecked plans", () => {
  const { payload } = exportPbom(["claude.com", "elevenlabs.io"], "api_sdk", data);
  assert.equal(payload.spec_version, "policypeek.ai-pbom/v1");
  assert.equal(payload.evaluation_context, "api_sdk");
  assert.deepEqual(payload.vendors.map((v) => [v.domain, v.tier_verified]), [["claude.com", true], ["elevenlabs.io", false]]);
});

test("verifies a signature, and tells tampering, an unknown key and a missing signature apart", async () => {
  const pair = await generateEd25519KeyPair("k1");
  const keys = { keys: [pair.publicJwk] };
  const doc = await signPbomPayload(exportPbom(["claude.com"], "api_sdk", data).payload, { privateJwk: pair.privateJwk, kid: "k1" });
  const ok = await verifyStackPbom(doc, keys, false);
  assert.deepEqual([ok.state, ok.title], ["verified", "Cryptographically Verified"]);
  assert.match((await verifyStackPbom(doc, keys, true)).detail, /not checked as PolicyPeek's/);

  const edited = structuredClone(doc);
  edited.payload.policy_passed = !edited.payload.policy_passed;
  const bad = await verifyStackPbom(edited, keys, false);
  assert.deepEqual([bad.state, bad.title], ["invalid", "Tampered / Invalid"]);
  const resigned = structuredClone(doc);
  resigned.attestation.issued_at = "2020-01-01T00:00:00.000Z";
  assert.equal((await verifyStackPbom(resigned, keys, false)).state, "invalid");
  assert.equal((await verifyStackPbom({ ...doc, attestation: { ...doc.attestation, signature: 5 } }, keys, false)).state, "invalid");
  assert.equal((await verifyStackPbom(doc, { keys: [] }, false)).state, "unknown_key");
  assert.equal((await verifyStackPbom({ payload: doc.payload }, keys, false)).state, "unsigned");

  const other = await signPbomPayload(doc.payload, { privateJwk: pair.privateJwk, kid: "k1", issuer: "https://evil.example" });
  assert.equal((await verifyStackPbom(other, keys, false)).state, "invalid");

  assert.equal(parsePublicKeys(JSON.stringify(pair.publicJwk)).keys.length, 1);
  assert.equal(parsePublicKeys(JSON.stringify(pair.privateJwk)), null, "a private key is refused");
  assert.equal(parsePublicKeys("nope"), null);
});
