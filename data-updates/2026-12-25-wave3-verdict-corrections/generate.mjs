#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-25-wave3-verdict-corrections/generate.mjs [--check]
 * Every quote must be in evidence/ word for word, and every verdict comes from
 * computeVerdict(). Reads and writes this repo only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHECKED, CORRECTIONS, LAST_CHECKED_AT, PACKAGE_ID } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
export const BEFORE = JSON.parse(read("before.json"));
const DOMAINS = Object.keys(CORRECTIONS);
const N = DOMAINS.length;

/** The card text and evidence use the same wording, with straight or curly quotes. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => read(`evidence/${file}.txt`);
export const pageUrl = (file) => page(file).match(/^Source: (https:\/\/\S+)$/m)[1];

/** Quotes -> the evidence shape the facts tables store. Throws if a quote is not on its page. */
function evidence(quotes, origin) {
  for (const { file, text } of quotes) {
    if (!text || !normalize(page(file)).includes(normalize(text))) throw new Error(`Not word for word in evidence/${file}.txt: ${text}`);
  }
  return {
    quote: quotes.map((x) => x.text).join(" […] "),
    url: [...new Set(quotes.map((x) => pageUrl(x.file)))],
    checked: CHECKED,
    origin,
  };
}
const mapValues = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)]));

export const AFTER = Object.fromEntries(
  DOMAINS.map((domain) => {
    const c = CORRECTIONS[domain];
    const { trains_on_user_data, opt_out_available, ...facts } = c.facts;
    // Anything the card puts in double quotes must be on one of its source pages.
    const pages = c.sources.map((f) => normalize(page(f))).join("\n");
    for (const [, text] of normalize(c.summary).matchAll(/"([^"]+)"/g)) {
      if (!pages.includes(text)) throw new Error(`${domain}: summary quote not found: ${text}`);
    }
    const ev = mapValues(c.evidence, (quotes) => evidence(quotes, `${PACKAGE_ID}:web-fetch-${CHECKED}`));
    const compliance_status = computeVerdict({
      trains_on_user_data,
      data_retention: null,
      gdpr_mentioned: null,
      opt_out_available,
      relevant_clauses: Object.values(ev).map((e) => e.quote),
    });
    if (compliance_status === BEFORE[domain].card.compliance_status) throw new Error(`${domain}: verdict does not change`);
    const source_urls = c.sources.map(pageUrl);
    return [domain, {
      card: { compliance_status, trains_on_user_data, opt_out_available, source_urls, last_checked_at: LAST_CHECKED_AT, auto_published: false, manual_override: true, summary: c.summary },
      facts: { trains_by_default: trains_on_user_data ? "yes" : "no", ...facts, source_url: source_urls[0], last_verified_at: CHECKED },
      evidence: ev,
    }];
  }),
);

export const TIER_ROWS = DOMAINS.flatMap((domain) =>
  Object.entries(CORRECTIONS[domain].tiers).map(([tier, claims]) => {
    const row = { domain, tier, trains_by_default: "unclear", opt_out_available: "unclear", opt_out_method: null, source_url: AFTER[domain].facts.source_url, last_verified_at: CHECKED };
    for (const [field, [value]] of Object.entries(claims)) row[field] = value;
    row.evidence = mapValues(claims, ([, quotes]) => evidence(quotes, `${PACKAGE_ID}:tier`));
    return row;
  }),
);

const q = (v) =>
  v === null ? "NULL" : typeof v === "boolean" ? String(Number(v)) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`;
const sets = (o) => Object.entries(o).map(([k, v]) => `${k} = ${q(v)}`).join(",\n  ");
const NOW = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** Every field equals the given state. source_urls is compared as JSON, so spacing never matters. */
const same = (o, alias = "") =>
  Object.entries(o).map(([k, v]) => (k === "source_urls" ? `json(${alias}${k}) = json(${q(v)})` : `${alias}${k} IS ${q(v)}`)).join("\n    AND ");

/** Only these evidence keys are ours. Retention and anything else stays as it is. */
const FIELDS = ["trains_by_default", "opt_out_method", "opt_out_available_on", "business_plan_differs"];
function newEvidence(ev) {
  const cleared = `json_remove(evidence, ${FIELDS.map((f) => `'$.${f}'`).join(", ")})`;
  const kept = FIELDS.filter((f) => ev[f]).map((f) => `'$.${f}', json(${q(ev[f])})`);
  return kept.length ? `json_set(${cleared},\n    ${kept.join(",\n    ")})` : cleared;
}
const matching = (state) => `(
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE ${DOMAINS.map((d) => `(t.domain = ${q(d)} AND t.shared_domain = 0\n    AND ${same(state[d].card, "t.")}\n    AND ${same(state[d].facts, "f.")})`).join("\n  OR ")}
)`;
// The facts row goes first: its WHERE needs the card's old verdict.
const change = (from, to) =>
  DOMAINS.map((d) => `-- ${d}: ${from[d].card.compliance_status} -> ${to[d].card.compliance_status}
UPDATE tool_policy_facts SET
  ${sets(to[d].facts)},
  evidence = ${newEvidence(to[d].evidence)},
  ${NOW}
WHERE tool_id = (SELECT id FROM tools WHERE domain = ${q(d)}
    AND ${same(from[d].card)})
    AND ${same(from[d].facts)};

UPDATE tools SET
  ${sets(to[d].card)},
  ${NOW}
WHERE domain = ${q(d)}
    AND ${same(from[d].card)};
`).join("\n");

const target = (alias) => TIER_ROWS.map((r) => `(t.domain = ${q(r.domain)} AND ${alias}.tier = ${q(r.tier)})`).join(" OR ");
const OURS = `EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = '${PACKAGE_ID}:tier')`;
const HEAD = `-- TARGET: policypeek-db. HELD: ${N} verdict changes. Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 25 Dec 2026: correct ${N} published verdicts and add ${TIER_ROWS.length} matching tier rows.
${HEAD}
-- NEEDS: backend/migrations/2026-12-24-add-tool-tier-facts.sql applied first.
-- GUARDS: every card and its facts must still be as reviewed, and no target tier row may
-- exist yet. Otherwise json() raises "malformed JSON" and nothing is written. A second
-- run stops there too. AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN ${matching(BEFORE)} = ${N}
THEN 'ok' ELSE json('GUARD FAILED: a card or its facts changed since the review, or this already ran') END AS guard_cards;

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE ${target("f")}
) = 0
THEN 'ok' ELSE json('GUARD FAILED: a target tier row already exists') END AS guard_tiers;

${change(BEFORE, AFTER)}
${TIER_ROWS.map(({ domain, ...row }) => `-- ${domain} / ${row.tier}
INSERT INTO tool_tier_facts (tool_id, ${Object.keys(row).join(", ")})
SELECT id, ${Object.values(row).map(q).join(",\n  ")}
FROM tools WHERE domain = ${q(domain)};
`).join("\n")}`,

  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${[
    check("cards_and_facts", matching(AFTER), N),
    check("evidence", `
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN (${DOMAINS.map(q).join(", ")}) AND json_valid(f.evidence)
    AND json_extract(f.evidence, '$.trains_by_default.origin') = '${PACKAGE_ID}:web-fetch-${CHECKED}'
    AND json_extract(f.evidence, '$.trains_by_default.url[0]') LIKE 'https://%'
    AND length(json_extract(f.evidence, '$.trains_by_default.quote')) > 0
`, N),
    check("changelog", `
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE ${DOMAINS.map((d) => `(t.domain = ${q(d)} AND c.old_status = ${q(BEFORE[d].card.compliance_status)} AND c.new_status = ${q(AFTER[d].card.compliance_status)})`).join("\n     OR ")}
`, N),
    check("tier_rows", `
  SELECT COUNT(*) FROM tool_tier_facts JOIN tools t ON t.id = tool_tier_facts.tool_id
  WHERE ${OURS} AND (${TIER_ROWS.map((r) => `(t.domain = ${q(r.domain)} AND ${same({ tier: r.tier, trains_by_default: r.trains_by_default, opt_out_available: r.opt_out_available, last_verified_at: r.last_verified_at }, "tool_tier_facts.")})`).join("\n    OR ")})
`, TIER_ROWS.length),
    // Same rule as computeVerdict() and evaluateContext(), for the default view.
    check("free_tier_matches_card", `
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN (${DOMAINS.map(q).join(", ")}) AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
`, 0),
  ].join("\nUNION ALL\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the ${N} cards and their facts back, and removes this package's tier rows.
${HEAD}
-- A card changes only if it is still exactly as apply.sql left it, so this is safe to run twice.
-- The changelog keeps a record of both changes.

DELETE FROM tool_tier_facts
WHERE ${OURS};

${change(AFTER, BEFORE)}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("wave3-verdict-corrections/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    if (!process.argv.includes("--check")) writeFileSync(new URL(name, here), body);
    else if (read(name) !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  for (const d of DOMAINS) console.log(`${d}: ${BEFORE[d].card.compliance_status} -> ${AFTER[d].card.compliance_status}`);
  console.log(`${TIER_ROWS.length} tier rows. Every quote found word for word in evidence/.`);
}
