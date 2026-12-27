#!/usr/bin/env node
// Writes the content script's page matches into manifest.json: one explicit
// pattern per catalog domain that belongs to a single product, and per alias of
// one (aliases.js), minus the hosts where that company's customers run their own apps. Never a wildcard host. Run it after scripts/generate-registry-snapshot.mjs.
// Usage: node extension/scripts/sync-manifest-matches.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CUSTOMER_HOSTS, DOMAIN_ALIASES } from "../aliases.js";

const MANIFEST = new URL("../manifest.json", import.meta.url);
const CATALOG = new URL("../catalog-domains.json", import.meta.url);
const DOMAIN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export function matchesFor(catalog) {
  const domains = Object.keys(catalog.domains).filter((d) => catalog.domains[d].match);
  const aliases = Object.keys(DOMAIN_ALIASES).filter((a) => domains.includes(DOMAIN_ALIASES[a]));
  return [...new Set([...domains, ...aliases])]
    .map((domain) => {
      if (!DOMAIN.test(domain)) throw new Error(`Not a plain domain: ${domain}`);
      // In a match pattern, *. covers the domain itself and its subdomains.
      return `https://*.${domain}/*`;
    })
    .sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = readFileSync(MANIFEST, "utf8");
  const manifest = JSON.parse(current);
  manifest.content_scripts[0].matches = matchesFor(JSON.parse(readFileSync(CATALOG, "utf8")));
  manifest.content_scripts[0].exclude_matches = CUSTOMER_HOSTS.map((h) => `https://*.${h}/*`);
  const next = `${JSON.stringify(manifest, null, 2)}\n`;
  if (process.argv.includes("--check")) {
    if (next !== current) {
      console.error("extension/manifest.json is out of date. Run node extension/scripts/sync-manifest-matches.mjs");
      process.exit(1);
    }
  } else writeFileSync(MANIFEST, next);
  console.log(`${manifest.content_scripts[0].matches.length} page matches.`);
}
