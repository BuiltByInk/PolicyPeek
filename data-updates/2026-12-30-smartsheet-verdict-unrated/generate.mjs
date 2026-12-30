#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-30-smartsheet-verdict-unrated/generate.mjs [--check]
 * Every quote must be in evidence/ word for word, and the verdict comes from computeVerdict().
 * Reads and writes this repo only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHECKED, DOMAIN, GONE, LAST_CHECKED_AT, RELIED_ON, SOURCES, SUMMARY, TIER, TRAINS_ON_USER_DATA } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
export const BEFORE = JSON.parse(read("before.json"));

/** Straight and curly quotes count as the same, and so does any run of spaces or new lines. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => normalize(read(`evidence/${file}.txt`));
const pageUrl = (file) => read(`evidence/${file}.txt`).match(/^Source: (https:\/\/\S+)$/m)[1];

for (const [file, text] of RELIED_ON) {
  if (!page(file).includes(normalize(text))) throw new Error(`Not word for word in evidence/${file}.txt: ${text}`);
}
// The file's own header names what is missing, so only the text under it counts.
const oldPage = normalize(read("evidence/old-page-now.txt").split("\n\n").slice(1).join("\n\n"));
if (!oldPage) throw new Error("evidence/old-page-now.txt has no page text");
for (const text of GONE) if (oldPage.includes(normalize(text))) throw new Error(`Still on the old page: ${text}`);
for (const [, text] of normalize(SUMMARY).matchAll(/"([^"]+)"/g)) {
  if (!SOURCES.some((f) => page(f).includes(text))) throw new Error(`Summary quote not found: ${text}`);
}

const compliance_status = computeVerdict({
  trains_on_user_data: TRAINS_ON_USER_DATA,
  data_retention: null,
  gdpr_mentioned: true,
  opt_out_available: null,
  relevant_clauses: RELIED_ON.map(([, text]) => text),
});
if (compliance_status === BEFORE.card.compliance_status) throw new Error("The verdict does not change");
const source_urls = SOURCES.map(pageUrl);
const read_on = { source_url: source_urls[0], last_verified_at: CHECKED };
export const AFTER = {
  card: { ...BEFORE.card, compliance_status, trains_on_user_data: TRAINS_ON_USER_DATA, opt_out_available: null, source_urls, last_checked_at: LAST_CHECKED_AT, summary: SUMMARY },
  facts: { ...BEFORE.facts, trains_by_default: "unclear", opt_out_method: null, opt_out_available_on: "unclear", ...read_on },
  tier: { ...BEFORE.tier, trains_by_default: "unclear", opt_out_available: "unclear", ...read_on },
};

const q = (v) =>
  v === null ? "NULL" : typeof v === "boolean" || typeof v === "number" ? String(Number(v)) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`;
/** Every field equals the given state. source_urls is compared as JSON, so spacing never matters. */
const same = (o) => Object.entries(o).map(([k, v]) => (k === "source_urls" ? `json(${k}) = json(${q(v)})` : `${k} IS ${q(v)}`)).join("\n    AND ");
const FACT_KEYS = ["trains_by_default"];
const TIER_KEYS = ["trains_by_default", "opt_out_available"];
/** Checks only the evidence this package removes. No evidence object means those keys are gone. */
const evidenceIs = (keys, ev) => keys.map((k) => `json_extract(evidence, '$.${k}') IS ${ev ? `json_extract(${q(ev)}, '$.${k}')` : "NULL"}`).join("\n    AND ");

const ID = `(SELECT id FROM tools WHERE domain = ${q(DOMAIN)})`;
const cardIs = (s) => `domain = ${q(DOMAIN)}
    AND ${same(s.card)}`;
const factsAre = (s) => `tool_id = ${ID}
    AND ${same(s.facts)}
    AND ${evidenceIs(FACT_KEYS, s.facts_evidence)}`;
const tierIs = (s) => `tier = ${q(TIER)} AND tool_id = ${ID}
    AND ${same(s.tier)}
    AND ${evidenceIs(TIER_KEYS, s.tier_evidence)}`;
const count = (table, where) => `(SELECT COUNT(*) FROM ${table} WHERE ${where})`;
const exists = (table, where) => `EXISTS (SELECT 1 FROM ${table} WHERE ${where})`;

const changed = (from, to) =>
  Object.entries(to).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(from[k])).map(([k, v]) => `${k} = ${q(v)}`).join(",\n  ");
const patch = (keys, ev) =>
  ev ? `json_set(evidence,\n    ${keys.map((k) => `'$.${k}', json(${q(ev[k])})`).join(",\n    ")})` : `json_remove(evidence, ${keys.map((k) => `'$.${k}'`).join(", ")})`;
const NOW = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** All three rows must be in the "from" state, or none changes. The card goes last, since the others look at it. */
const change = (from, to) => `UPDATE tool_tier_facts SET
  ${changed(from.tier, to.tier)},
  evidence = ${patch(TIER_KEYS, to.tier_evidence)},
  ${NOW}
WHERE ${tierIs(from)}
    AND ${exists("tools", cardIs(from))}
    AND ${exists("tool_policy_facts", factsAre(from))};

UPDATE tool_policy_facts SET
  ${changed(from.facts, to.facts)},
  evidence = ${patch(FACT_KEYS, to.facts_evidence)},
  ${NOW}
WHERE ${factsAre(from)}
    AND ${exists("tools", cardIs(from))}
    AND ${exists("tool_tier_facts", tierIs(to))};

UPDATE tools SET
  ${changed(from.card, to.card)},
  ${NOW}
WHERE ${cardIs(from)}
    AND ${exists("tool_tier_facts", tierIs(to))}
    AND ${exists("tool_policy_facts", factsAre(to))};
`;

const HEAD = `-- TARGET: policypeek-db. HELD: a verdict change. Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const guard = (name, sql, message) => `SELECT CASE WHEN ${sql} = 1
THEN 'ok' ELSE json('GUARD FAILED: ${message}') END AS ${name};
`;
const check = (name, sql) => `SELECT '${name}' AS check_name, CASE WHEN ${sql} = 1 THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 30 Dec 2026: Smartsheet, ${BEFORE.card.compliance_status} -> ${compliance_status}. The quote behind the old verdict is gone from its site.
${HEAD}
-- NEEDS: data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/ applied first. The plan row guard checks it.
-- GUARDS: the card, its facts and its business plan row must be as reviewed. Otherwise json() raises
-- "malformed JSON" and nothing is written. A second run stops there too. AFTER: verify.sql. WAY BACK: rollback.sql.

${guard("guard_card", count("tools", cardIs(BEFORE)), "the card changed since the review, or this already ran")}
${guard("guard_facts", count("tool_policy_facts", factsAre(BEFORE)), "the policy facts changed since the review")}
${guard("guard_plan_row", count("tool_tier_facts", tierIs(BEFORE)), "run batch 4 first, or the business plan row changed since the review")}
${change(BEFORE, AFTER)}`,

  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${[
    check("card", count("tools", cardIs(AFTER))),
    check("policy_facts", count("tool_policy_facts", factsAre(AFTER))),
    check("plan_row", count("tool_tier_facts", tierIs(AFTER))),
    check("changelog", `(SELECT COUNT(*) > 0 FROM compliance_changelog WHERE tool_id = ${ID} AND old_status = ${q(BEFORE.card.compliance_status)} AND new_status = ${q(compliance_status)})`),
  ].join("\nUNION ALL\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the Smartsheet card, its facts and its business plan row back as they were after batch 4.
${HEAD}
-- Changes something only if all three are still as apply.sql left them, so it is safe to run twice and
-- leaves later edits alone. The changelog keeps a record of both changes.
-- To undo batch 4 as well, run this first, then batch 4's rollback.sql.

${change(AFTER, BEFORE)}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("smartsheet-verdict-unrated/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    if (!process.argv.includes("--check")) writeFileSync(new URL(name, here), body);
    else if (read(name) !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  console.log(`${DOMAIN}: ${BEFORE.card.compliance_status} -> ${compliance_status}. Every quote found word for word in evidence/.`);
}
