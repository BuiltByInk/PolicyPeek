#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from sources.mjs. Verdicts come from computeVerdict().
 * Usage: node data-updates/2026-12-27-wave8a-dev-infra/generate.mjs [--check]
 * Reads and writes this folder only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { isKnownSharedDomain } from "../../backend/src/sharedDomains.ts";
import { TOOLS } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const CHECKED = "2026-12-27";
const STAMP = "2026-12-27T11:50:00.000Z";
const TIER_ENUMS = ["trains_by_default", "opt_out_available", "zero_data_retention", "dpa_available", "eu_data_residency"];
const TIER_TEXT = ["opt_out_method", "opt_out_url", "retention_days", "retention_note", "dpa_url"];

const evidenceFor = (t, claims) =>
  Object.fromEntries(Object.entries(claims).map(([field, c]) => {
    if (!c.quotes.length || !c.quotes.every((x) => t.quotes.includes(x))) throw new Error(`${t.domain}.${field}: quote not recorded`);
    return [field, { quote: c.quotes.map((x) => x.quote).join(" […] "), url: [...new Set(c.quotes.map((x) => x.url))], checked: CHECKED, origin: `live-page-${CHECKED}` }];
  }));

/** One vendor -> its tools row, tool_policy_facts row and tool_tier_facts rows. */
export function buildRow(t) {
  for (const { quote, url } of t.quotes) if (!quote || !t.urls.includes(url)) throw new Error(`${t.domain}: ${url} is not cited`);
  const shared = Boolean(t.shared) || isKnownSharedDomain(t.domain);
  const verdict = computeVerdict(
    { trains_on_user_data: t.trains, opt_out_available: t.optOut, gdpr_mentioned: t.gdpr, data_retention: null, relevant_clauses: t.quotes.map((x) => x.quote) },
    { sharedDomain: shared },
  );
  const card = {
    name: t.name, domain: t.domain, compliance_status: verdict, summary: t.summary, data_retention: null,
    trains_on_user_data: t.trains, gdpr_mentioned: t.gdpr, opt_out_available: t.optOut, source_urls: JSON.stringify(t.urls),
    verified: 1, auto_published: 0, shared_domain: Number(shared), sourced_from_archive: 0, manual_override: 1, last_checked_at: STAMP,
  };
  // Same rule as scripts/build-policy-facts.mjs: a card with no clear verdict states no structured facts.
  const claims = verdict.includes("compliant") ? t.facts : {};
  if (!claims) throw new Error(`${t.domain}: a clear verdict needs facts`);
  const optOut = !claims.trains_by_default ? {}
    : t.trains === false ? { opt_out_method: "Not applicable (does not train by default)", opt_out_available_on: "not_applicable" }
    : t.optOut ? {} : { opt_out_method: "None found", opt_out_available_on: "none" };
  const facts = {
    trains_by_default: "unclear", opt_out_method: null, opt_out_url: null, opt_out_available_on: "unclear",
    retention_period: null, retention_days: null, zero_data_retention_offered: "unclear",
    business_plan_differs: "unclear", business_plan_note: null,
    ...optOut,
    ...Object.fromEntries(Object.entries(claims).map(([f, c]) => [f, c.value])),
    source_url: t.urls[0], last_verified_at: CHECKED, evidence: JSON.stringify(evidenceFor(t, claims)),
  };
  const tiers = Object.entries(t.tiers).map(([tier, c]) => {
    const row = { tier };
    for (const f of TIER_ENUMS) row[f] = "unclear";
    for (const f of TIER_TEXT) row[f] = null;
    for (const [f, { value }] of Object.entries(c)) {
      if (![...TIER_ENUMS, ...TIER_TEXT].includes(f)) throw new Error(`${t.domain}/${tier}: unknown field ${f}`);
      row[f] = value;
    }
    const evidence = evidenceFor(t, c);
    return { ...row, source_url: Object.values(evidence)[0].url[0], last_verified_at: CHECKED, evidence: JSON.stringify(evidence) };
  });
  return { card, facts, tiers };
}

export const ROWS = TOOLS.map(buildRow);

const lit = (v) => (v === null ? "NULL" : typeof v === "boolean" ? String(Number(v)) : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`);
const cols = (o) => Object.keys(o).join(", ");
const vals = (o) => Object.values(o).map(lit).join(",\n  ");
const same = (o, alias) => Object.entries(o).map(([k, v]) => `${alias}.${k} IS ${lit(v)}`).join("\n  AND ");
const domains = ROWS.map((r) => lit(r.card.domain)).join(", ");
/** Every domain that would mean a vendor is already in the catalogue: its own, its old one, and their www. forms. */
export const GUARDED = TOOLS.flatMap((t) => [t.domain, ...t.aliases]).flatMap((d) => [d, `www.${d}`]);
const withWww = GUARDED.map(lit).join(", ");

const child = (table, row, alias) => `EXISTS (SELECT 1 FROM ${table} ${alias} WHERE ${alias}.tool_id = tools.id AND ${same(row, alias)})`;
/** The card and all its facts, exactly as apply.sql wrote them, with no extra tier rows. */
const untouched = ({ card, facts, tiers }) => [
  same(card, "tools"),
  child("tool_policy_facts", facts, "f"),
  ...tiers.map((r) => child("tool_tier_facts", r, "x")),
  `(SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = ${tiers.length}`,
].join("\n  AND ");

const HELD = "-- TARGET: policypeek-db. HELD: new public ratings. Elliot runs this by hand; agents never do.\n-- Generated by generate.mjs from sources.mjs. Do not edit by hand.";
export const FILES = {
  "apply.sql": `-- 27 Dec 2026, wave 8a: ${ROWS.length} new developer infrastructure cards, with their policy and tier facts.
${HELD}
-- NEEDS: migrations 2026-11-30-add-tool-policy-facts.sql and 2026-12-24-add-tool-tier-facts.sql.
-- GUARD: none of these domains, their old domains or their www. forms may be in the catalogue yet. Otherwise json()
-- raises "malformed JSON" and nothing is written. A second run stops there too.
-- AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE lower(domain) IN (${withWww})) = 0
THEN 'ok' ELSE json('GUARD FAILED: a domain is already in the catalogue, or this already ran') END AS guard;

${ROWS.map(({ card, facts, tiers }) => `-- ${card.domain}: ${card.compliance_status}
INSERT INTO tools (${cols(card)})
VALUES (${vals(card)});
${[["tool_policy_facts", facts], ...tiers.map((r) => ["tool_tier_facts", r])].map(([table, row]) => `INSERT INTO ${table} (tool_id, ${cols(row)})
SELECT id, ${vals(row)}
FROM tools WHERE domain = ${lit(card.domain)};
`).join("")}`).join("\n")}`,
  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${ROWS.map((r) => `SELECT ${lit(r.card.domain)} AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE ${untouched(r)}
) THEN 'ok' ELSE 'FAIL' END AS result;`).join("\n")}
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN (${withWww})
) = ${ROWS.length} THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN (${domains}) AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = ${ROWS.length} THEN 'ok' ELSE 'FAIL' END AS result;
`,
  "rollback.sql": `-- Undoes apply.sql: removes the ${ROWS.length} cards, their facts and their changelog rows.
${HELD}
-- A card goes only if it and all its facts are still exactly as apply.sql left them. A card edited
-- later is kept whole. Child rows go first because D1 enforces foreign keys. Safe to run twice.

${ROWS.map((r) => {
    // Once the policy facts row is gone, its absence marks the card as ours for the last two deletes.
    const id = `(SELECT id FROM tools WHERE ${untouched(r)})`;
    return `-- ${r.card.domain}
DELETE FROM compliance_changelog WHERE tool_id IN ${id};
DELETE FROM tool_policy_facts WHERE tool_id IN ${id};
DELETE FROM tool_tier_facts WHERE tool_id IN (SELECT id FROM tools WHERE ${same(r.card, "tools")}
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id));
DELETE FROM tools WHERE ${same(r.card, "tools")}
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id);
`;
  }).join("\n")}`,
};

if (process.argv[1]?.endsWith("2026-12-27-wave8a-dev-infra/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    const file = new URL(name, here);
    if (!process.argv.includes("--check")) writeFileSync(file, body);
    else if (readFileSync(file, "utf8") !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  for (const { card, tiers } of ROWS) console.log(card.domain.padEnd(16), card.compliance_status, `${tiers.length} tier rows`);
}
