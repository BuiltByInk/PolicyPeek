#!/usr/bin/env node
// Writes the content script's page matches into manifest.json: one explicit
// pattern per catalog domain that belongs to a single product. Never a wildcard
// host. Run it after scripts/generate-registry-snapshot.mjs.
// Usage: node extension/scripts/sync-manifest-matches.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MANIFEST = new URL("../manifest.json", import.meta.url);
const CATALOG = new URL("../catalog-domains.json", import.meta.url);
const DOMAIN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export function matchesFor(catalog) {
  return Object.entries(catalog.domains)
    .filter(([, e]) => e.match)
    .map(([domain]) => {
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
  const next = `${JSON.stringify(manifest, null, 2)}\n`;
  if (process.argv.includes("--check")) {
    if (next !== current) {
      console.error("extension/manifest.json is out of date. Run node extension/scripts/sync-manifest-matches.mjs");
      process.exit(1);
    }
  } else writeFileSync(MANIFEST, next);
  console.log(`${manifest.content_scripts[0].matches.length} page matches.`);
}
