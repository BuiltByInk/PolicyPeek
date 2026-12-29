import assert from "node:assert/strict";
import { test } from "node:test";
import { DOMAIN_ALIASES } from "../../../backend/src/domainAliases.ts";
import { catalogDomainForHost, CATALOG_REGISTRY, HOST_ALIASES } from "../src/index.ts";

test("every alias points at a catalog card and has none of its own", () => {
  const domains = new Set(CATALOG_REGISTRY.entries.map((e) => e.domain));
  for (const [host, domain] of Object.entries(HOST_ALIASES)) {
    assert.ok(domains.has(domain), `${host} -> ${domain}`);
    assert.ok(!domains.has(host), `${host} has its own card`);
  }
});

test("same list as the lookup API", () => assert.deepEqual(HOST_ALIASES, DOMAIN_ALIASES));

test("matches the host and its subdomains only", () => {
  assert.equal(catalogDomainForHost("chatgpt.com"), "openai.com");
  assert.equal(catalogDomainForHost("WWW.Claude.ai"), "claude.com");
  assert.equal(catalogDomainForHost("notchatgpt.com"), null);
  assert.equal(catalogDomainForHost("chatgpt.com.evil.example"), null);
});

test("Graphite and Lambda's old domains map to their cards", () => {
  assert.equal(catalogDomainForHost("app.graphite.dev"), "graphite.com");
  assert.equal(catalogDomainForHost("lambda.ai"), "lambda.com");
});

test("Railway and Neon's old domains map to their cards, but apps hosted on Railway do not", () => {
  assert.equal(catalogDomainForHost("railway.app"), "railway.com");
  assert.equal(catalogDomainForHost("console.neon.tech"), "neon.com");
  for (const host of ["up.railway.app", "customer-app.up.railway.app", "A.UP.Railway.app"]) assert.equal(catalogDomainForHost(host), null, host);
  assert.equal(catalogDomainForHost("backup.railway.app"), "railway.com");
});
