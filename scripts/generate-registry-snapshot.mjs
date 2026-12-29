#!/usr/bin/env node
/**
 * Validates the fingerprint registry against frontend/data/tools.json and writes
 * the static snapshots that work without the API:
 *
 *   packages/cli/src/data/catalog-snapshot.json  offline CLI, MCP and Action
 *   extension/catalog-domains.json               Extension v2 local matching
 *
 * Usage: node scripts/generate-registry-snapshot.mjs [--check] [--registry-out <file>]
 *   --check         write nothing, exit 1 if a file is out of date
 *   --registry-out  also write the full registry JSON to <file>
 *
 * Output depends only on repo files (no clock, no network), so reruns are
 * byte-identical. Tier facts are included only once their data package is marked
 * "approved": bundled data must never publish facts Elliot has not approved.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateContext } from "../packages/core/src/index.ts";
import { CATALOG_REGISTRY, validateRegistry } from "../packages/core/src/registry/index.ts";
import { buildRows as wave1 } from "../data-updates/2026-12-24-tier-facts/generate.mjs";
import { STATUS as WAVE1 } from "../data-updates/2026-12-24-tier-facts/sources.mjs";
import { buildRows as wave2 } from "../data-updates/2026-12-24-tier-facts-wave2/generate.mjs";
import { STATUS as WAVE2 } from "../data-updates/2026-12-24-tier-facts-wave2/sources.mjs";
import { buildRows as wave3 } from "../data-updates/2026-12-25-tier-facts-wave3/generate.mjs";
import { STATUS as WAVE3 } from "../data-updates/2026-12-25-tier-facts-wave3/sources.mjs";
import { buildTools as devVendors } from "../data-updates/2026-12-25-new-dev-ai-vendors/generate.mjs";
import { ROWS as WAVE6_VENDORS } from "../data-updates/2026-12-25-new-wave6-vendors/generate.mjs";
import { ROWS as WAVE7_VENDORS } from "../data-updates/2026-12-25-new-wave7-vendors/generate.mjs";
import { TIER_FILLS, TIER_ROWS } from "../data-updates/2026-12-27-dev-catalog-deepening/generate.mjs";
import { ROWS as WAVE8A_VENDORS } from "../data-updates/2026-12-27-wave8a-dev-infra/generate.mjs";
import { ROWS as WAVE8B_VENDORS } from "../data-updates/2026-12-27-wave8b-workplace-saas/generate.mjs";
import { ROWS as WAVE8C_VENDORS } from "../data-updates/2026-12-27-wave8c-creative-voice-ai/generate.mjs";
import { ROWS as WAVE9A_VENDORS } from "../data-updates/2026-12-27-wave9a-ai-agents-inference/generate.mjs";
import { ROWS as WAVE9B_VENDORS } from "../data-updates/2026-12-27-wave9b-hr-legal-finance-ai/generate.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), "utf8"));

/** Plan rows of the new-vendor packages, which Elliot applied to the live D1 between 25 and 29 December 2026. */
const vendorRows = () =>
  [...devVendors(), ...WAVE6_VENDORS, ...WAVE7_VENDORS, ...WAVE8A_VENDORS, ...WAVE8B_VENDORS, ...WAVE8C_VENDORS, ...WAVE9A_VENDORS, ...WAVE9B_VENDORS].flatMap(({ card, tiers }) =>
    tiers.map((t) => ({ domain: card.domain, ...t, evidence: JSON.parse(t.evidence) })),
  );

/** Every approved plan fact, one row per tool and plan. */
export function approvedTierRows() {
  const rows = [[WAVE1, wave1], [WAVE2, wave2], [WAVE3, wave3]].flatMap(([status, build]) => (status === "approved" ? build() : []));
  rows.push(...vendorRows());
  // 2026-12-27-dev-catalog-deepening, live since 27 December 2026: new rows, and gaps filled in rows above.
  const blank = { opt_out_method: null, opt_out_url: null, zero_data_retention: "unclear", retention_days: null, retention_note: null, dpa_available: "unclear", dpa_url: null, eu_data_residency: "unclear" };
  rows.push(...TIER_ROWS.map(({ domain, tier, trains_by_default, opt_out_available, ...r }) => ({ domain, tier, trains_by_default, opt_out_available, ...blank, ...r })));
  for (const { domain, tier, set, evidence } of TIER_FILLS) {
    const i = rows.findIndex((r) => r.domain === domain && r.tier === tier);
    if (i === -1) throw new Error(`${domain}/${tier}: no plan row to fill`);
    rows[i] = { ...rows[i], ...set, evidence: { ...rows[i].evidence, ...evidence } };
  }
  const seen = new Set();
  for (const r of rows) {
    const id = `${r.domain}/${r.tier}`;
    if (seen.has(id)) throw new Error(`${id}: two packages hold plan facts for it`);
    seen.add(id);
  }
  return rows;
}

const TIERS = ["consumer_free", "paid_personal", "business_team", "api_sdk"];

export function toolRecords(tools, evidence, tierRows) {
  return [...tools]
    .sort((a, b) => (a.domain < b.domain ? -1 : 1))
    .map((t) => ({
      domain: t.domain,
      name: t.name,
      compliance_status: t.compliance_status,
      summary: t.summary ?? null,
      shared_domain: t.shared_domain,
      last_checked_at: t.last_checked_at ?? null,
      auto_published: t.auto_published,
      source_urls: t.source_urls ?? [],
      trains_on_user_data: t.trains_on_user_data ?? null,
      opt_out_available: t.opt_out_available ?? null,
      gdpr_mentioned: t.gdpr_mentioned ?? null,
      data_retention: t.data_retention ?? null,
      policy_facts: t.policy_facts ? { ...t.policy_facts, evidence: evidence[t.domain] ?? {} } : null,
      tier_facts: Object.fromEntries(
        tierRows.filter((r) => r.domain === t.domain).map(({ domain: _, ...facts }) => [facts.tier, facts]),
      ),
    }));
}

/** What the extension needs to draw a pill and a popup without a request. */
export function extensionCatalog(records, snapshotDate) {
  const domains = {};
  for (const r of records) {
    if (r.compliance_status === "not_ai_tool") continue;
    const facts = r.policy_facts;
    const quote = facts?.evidence?.trains_by_default;
    domains[r.domain] = {
      name: r.name,
      status: r.compliance_status,
      // A shared domain hosts unrelated products, so no page there is "this tool".
      match: !r.shared_domain,
      opt_out_url: facts?.opt_out_url ?? null,
      opt_out_method: facts?.opt_out_method ?? null,
      quote: quote?.quote ?? null,
      source_url: quote?.url?.[0] ?? r.source_urls[0] ?? null,
      checked: (facts?.last_verified_at ?? r.last_checked_at ?? "").slice(0, 10) || null,
      business_note: facts?.business_plan_note ?? null,
      tiers: Object.fromEntries(
        TIERS.filter((t) => r.tier_facts[t]).map((t) => {
          const ev = evaluateContext(r, t);
          const f = r.tier_facts[t];
          return [t, { status: ev.effective_status, quote: f.evidence.trains_by_default?.quote ?? null, source_url: f.source_url, checked: f.last_verified_at }];
        }),
      ),
    };
  }
  return { version: 1, snapshot_date: snapshotDate, domains };
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const out = args.indexOf("--registry-out");
  if (out !== -1 && !args[out + 1]) throw new Error("--registry-out needs a file path");

  const tools = readJson("frontend/data/tools.json");
  const problems = validateRegistry(
    CATALOG_REGISTRY,
    tools.filter((t) => t.compliance_status !== "not_ai_tool").map((t) => t.domain),
  );
  if (problems.length) {
    console.error(`Registry does not match the catalog:\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }

  const snapshotDate = tools.map((t) => (t.last_checked_at ?? "").slice(0, 10)).sort().at(-1) || null;
  const tierRows = approvedTierRows();
  const records = toolRecords(tools, readJson("frontend/data/policy-facts-evidence.json"), tierRows);
  const files = {
    "packages/cli/src/data/catalog-snapshot.json": `${JSON.stringify({ snapshot_date: snapshotDate, tools: records }, null, 1)}\n`,
    "extension/catalog-domains.json": `${JSON.stringify(extensionCatalog(records, snapshotDate), null, 1)}\n`,
  };
  if (out !== -1) files[args[out + 1]] = `${JSON.stringify(CATALOG_REGISTRY, null, 2)}\n`;

  const stale = [];
  for (const [path, body] of Object.entries(files)) {
    const file = resolve(root, path);
    if (check) {
      let current = null;
      try {
        current = readFileSync(file, "utf8");
      } catch {}
      if (current !== body) stale.push(path);
    } else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, body);
    }
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run node scripts/generate-registry-snapshot.mjs`);
    process.exit(1);
  }
  console.log(`${CATALOG_REGISTRY.entries.length} fingerprints valid, ${records.length} catalog rows, snapshot ${snapshotDate}, ${tierRows.length} plan facts.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
