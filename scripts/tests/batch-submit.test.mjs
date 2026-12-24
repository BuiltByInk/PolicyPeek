import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PLAN, HELD, DOMAIN_OVERRIDES, describeTool } from "../batch-submit.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const sources = JSON.parse(readFileSync(join(REPO, "research/tool_sources.json"), "utf8"));
const sharedDomainsSource = readFileSync(join(REPO, "backend/src/sharedDomains.ts"), "utf8");
const knownSharedDomains = [...sharedDomainsSource.matchAll(/"([a-z0-9.-]+\.[a-z]{2,})"/g)].map((m) => m[1]);

test("PLAN has no duplicate slugs and every slug exists in tool_sources.json", () => {
  assert.equal(new Set(PLAN).size, PLAN.length, "PLAN must not contain duplicate slugs");
  for (const slug of PLAN) {
    assert.ok(sources[slug], `PLAN slug "${slug}" is missing from research/tool_sources.json`);
    assert.match(sources[slug].privacy_policy, /^https:\/\//, `PLAN slug "${slug}" must have an https:// privacy_policy`);
  }
});

test("every non-HELD tool in PLAN resolves to a unique, clean apex domain matching its policy URL and avoids shared domains", () => {
  const seenDomains = new Map();
  for (const slug of PLAN) {
    if (HELD[slug]) continue;
    const described = describeTool(slug, sources);
    assert.equal(described.problem, undefined, `${slug} should not have a lookup problem`);
    assert.equal(described.hostOk, true, `${slug}: policy host must match or be a subdomain of ${described.domain}`);
    assert.ok(
      !described.domain.startsWith("help.") && !described.domain.startsWith("docs.") && !described.domain.startsWith("app."),
      `${slug}: domain "${described.domain}" looks like a subdomain — add a DOMAIN_OVERRIDES entry`
    );
    const isShared = knownSharedDomains.some((s) => described.domain === s || described.domain.endsWith(`.${s}`));
    assert.equal(isShared, false, `${slug}: "${described.domain}" is in KNOWN_SHARED_DOMAINS and should be in HELD`);
    assert.equal(
      seenDomains.has(described.domain),
      false,
      `${slug}: duplicate target domain "${described.domain}" (already claimed by "${seenDomains.get(described.domain)}")`
    );
    seenDomains.set(described.domain, slug);
  }
});

test("known blocked, SPA, cross-domain, and shared-domain Wave-1 tools are explicitly HELD and subdomain overrides work", () => {
  for (const slug of ["adobe-firefly", "devin", "suno", "character-ai", "gamma", "salesforce", "coda", "loom", "box", "postman"]) {
    assert.ok(HELD[slug], `${slug} must be present in HELD`);
  }
  assert.equal(DOMAIN_OVERRIDES.make, "make.com");
  assert.equal(DOMAIN_OVERRIDES.retool, "retool.com");
  const make = describeTool("make", sources);
  assert.equal(make.domain, "make.com");
  assert.equal(make.hostOk, true);
  const retool = describeTool("retool", sources);
  assert.equal(retool.domain, "retool.com");
  assert.equal(retool.hostOk, true);
});
