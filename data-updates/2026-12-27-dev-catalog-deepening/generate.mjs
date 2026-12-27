#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-27-dev-catalog-deepening/generate.mjs [--check | --refresh-before]
 *   --check           write nothing, exit 1 if a SQL file is out of date
 *   --refresh-before  first rebuild before.json from the catalogue snapshots in this repo
 * Every quote must be in evidence/ word for word, and every verdict comes from
 * computeVerdict(). Reads and writes this repo only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHECKED, CORRECTIONS, FILLED_TIERS, LAST_CHECKED_AT, NEW_TIERS, PACKAGE_ID } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
const DOMAINS = Object.keys(CORRECTIONS);
const N = DOMAINS.length;
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]));

const CARD = ["compliance_status", "trains_on_user_data", "opt_out_available", "source_urls", "last_checked_at", "auto_published", "summary"];
const FACTS = ["trains_by_default", "opt_out_method", "opt_out_url", "opt_out_available_on", "business_plan_differs", "business_plan_note", "source_url", "last_verified_at"];
/** Facts this package never changes. They are still compared, and copied if the row is missing. */
const KEPT = ["retention_period", "retention_days", "zero_data_retention_offered"];
export const TIER_COLUMNS = ["trains_by_default", "opt_out_available", "opt_out_method", "opt_out_url", "zero_data_retention", "retention_days", "retention_note", "dpa_available", "dpa_url", "eu_data_residency"];

/** The cards as in frontend/data/, and the existing plan rows as in the CLI snapshot. */
export function snapshot() {
  const json = (p) => JSON.parse(read(`../../${p}`));
  const tools = json("frontend/data/tools.json");
  const evidence = json("frontend/data/policy-facts-evidence.json");
  const plans = json("packages/cli/src/data/catalog-snapshot.json").tools;
  return {
    cards: Object.fromEntries(DOMAINS.map((d) => {
      const t = tools.find((x) => x.domain === d);
      return [d, { card: pick(t, CARD), facts: pick(t.policy_facts, [...FACTS, ...KEPT]), evidence: evidence[d] ?? {} }];
    })),
    tiers: FILLED_TIERS.map(([domain, tier]) => {
      const row = plans.find((x) => x.domain === domain).tier_facts[tier];
      return { domain, tier, ...pick(row, [...TIER_COLUMNS, "source_url", "last_verified_at"]) };
    }),
  };
}
if (process.argv.includes("--refresh-before")) writeFileSync(new URL("before.json", here), `${JSON.stringify(snapshot(), null, 2)}\n`);
const saved = JSON.parse(read("before.json"));
export const BEFORE = saved.cards;
export const TIERS_BEFORE = saved.tiers;

/** The card text and evidence use the same wording, with straight or curly quotes. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => read(`evidence/${file}.txt`);
export const pageUrl = (file) => page(file).match(/^Source: (https:\/\/\S+)$/m)[1];
const mapValues = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)]));

/** Quotes -> the evidence shape the facts tables store. Throws if a quote is not on its page. */
function evidence(quotes, origin) {
  if (!quotes.length) throw new Error("A fact has no quote");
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

export const AFTER = Object.fromEntries(
  DOMAINS.map((domain) => {
    const c = CORRECTIONS[domain];
    const { trains_on_user_data, opt_out_available, ...facts } = c.facts;
    // Anything the card puts in double quotes must be on one of its source pages.
    const pages = c.sources.map((f) => normalize(page(f))).join("\n");
    for (const [, text] of normalize(c.summary).matchAll(/"([^"]+)"/g)) {
      if (!pages.includes(text)) throw new Error(`${domain}: summary quote not found: ${text}`);
    }
    const ev = mapValues(c.evidence, (quotes) => evidence(quotes, `${PACKAGE_ID}:updated`));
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
      card: { compliance_status, trains_on_user_data, opt_out_available, source_urls, last_checked_at: LAST_CHECKED_AT, auto_published: false, summary: c.summary },
      facts: { trains_by_default: trains_on_user_data ? "yes" : "no", ...facts, source_url: source_urls[0], last_verified_at: CHECKED, ...pick(BEFORE[domain].facts, KEPT) },
      evidence: ev,
    }];
  }),
);

export const TIER_ROWS = NEW_TIERS.map(([domain, tier, claims]) => {
  const row = { domain, tier, trains_by_default: "unclear", opt_out_available: "unclear" };
  for (const [field, [value]] of Object.entries(claims)) row[field] = value;
  row.source_url = pageUrl(Object.values(claims)[0][1][0].file);
  row.last_verified_at = CHECKED;
  row.evidence = mapValues(claims, ([, quotes]) => evidence(quotes, `${PACKAGE_ID}:tier`));
  return row;
});

export const TIER_FILLS = FILLED_TIERS.map(([domain, tier, claims], i) => {
  const before = TIERS_BEFORE[i];
  if (before.domain !== domain || before.tier !== tier) throw new Error(`before.json is out of step at ${domain}/${tier}`);
  for (const field of Object.keys(claims)) {
    if (before[field] !== "unclear" && before[field] !== null) throw new Error(`${domain}/${tier}: ${field} is already ${before[field]}`);
  }
  return { domain, tier, before, set: mapValues(claims, ([value]) => value), evidence: mapValues(claims, ([, quotes]) => evidence(quotes, `${PACKAGE_ID}:tier-filled`)) };
});

const q = (v) =>
  v === null ? "NULL" : typeof v === "boolean" || typeof v === "number" ? String(Number(v)) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`;
const sets = (o) => Object.entries(o).map(([k, v]) => `${k} = ${q(v)}`).join(",\n  ");
const NOW = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** Every field equals the given state. source_urls is compared as JSON, so spacing never matters. */
const same = (o, alias = "") =>
  Object.entries(o).map(([k, v]) => (k === "source_urls" ? `json(${alias}${k}) = json(${q(v)})` : `${alias}${k} IS ${q(v)}`)).join("\n    AND ");
const inDomains = `domain IN (${DOMAINS.map(q).join(", ")})`;

/** Only these evidence keys are ours. Retention and anything else stays as it is. */
const FIELDS = ["trains_by_default", "opt_out_method", "opt_out_available_on", "business_plan_differs"];
const patch = (fields, ev) => {
  const cleared = `json_remove(evidence, ${fields.map((f) => `'$.${f}'`).join(", ")})`;
  const kept = fields.filter((f) => ev[f]).map((f) => `'$.${f}', json(${q(ev[f])})`);
  return kept.length ? `json_set(${cleared},\n    ${kept.join(",\n    ")})` : cleared;
};
/**
 * tools.json has no manual_override, so the guard can't check it. apply.sql notes the live value
 * at the end of this origin (":manual-0" or ":manual-1") and rollback.sql puts it back.
 */
const originIs = (kind, col = "evidence") => `json_extract(${col}, '$.trains_by_default.origin') IN ('${PACKAGE_ID}:${kind}:manual-0', '${PACKAGE_ID}:${kind}:manual-1')`;
const noteManual = (d, kind, json) => `json_set(${json}, '$.trains_by_default.origin',
    (SELECT '${PACKAGE_ID}:${kind}:manual-' || manual_override FROM tools WHERE domain = ${q(d)}))`;

const cardIs = (d, state) => `SELECT id FROM tools WHERE domain = ${q(d)} AND shared_domain = 0\n    AND ${same(state[d].card)}`;
const updateCard = (d, from, to, manual = "") => `UPDATE tools SET
  ${sets(to[d].card)},${manual}
  ${NOW}
WHERE domain = ${q(d)} AND shared_domain = 0
    AND ${same(from[d].card)};
`;
const updateFacts = (d, from, to, wrap = (json) => json, extra = "") => `UPDATE tool_policy_facts SET
  ${sets(pick(to[d].facts, FACTS))},
  evidence = ${wrap(patch(FIELDS, to[d].evidence))},
  ${NOW}
WHERE tool_id = (${cardIs(d, from)})
    AND ${same(from[d].facts)}${extra};
`;
/** A row this package creates also carries the repo's retention facts, so both routes end the same. */
const createdEvidence = (d) => ({
  ...Object.fromEntries(Object.entries(BEFORE[d].evidence).filter(([k]) => !FIELDS.includes(k))),
  ...AFTER[d].evidence,
});
const createFacts = (d) => `INSERT INTO tool_policy_facts (tool_id, ${Object.keys(AFTER[d].facts).join(", ")}, evidence)
SELECT id, ${Object.values(AFTER[d].facts).map(q).join(",\n  ")},
  ${noteManual(d, "created", q(createdEvidence(d)))}
FROM tools WHERE id = (${cardIs(d, BEFORE)})
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id);
`;

const tierIs = (r, state) => `tier = ${q(r.tier)} AND tool_id = (SELECT id FROM tools WHERE domain = ${q(r.domain)})
    AND ${same(state)}`;
const tierState = (r) => pick(r.before, [...TIER_COLUMNS, "source_url", "last_verified_at"]);
const tierAfter = (r) => ({ ...tierState(r), ...r.set });
const updateTier = (r, from, to, ev, extra = "") => `UPDATE tool_tier_facts SET
  ${sets(pick(to, Object.keys(r.set)))},
  evidence = ${patch(Object.keys(r.set), ev)},
  ${NOW}
WHERE ${tierIs(r, from)}${extra};
`;
const OURS = (kind) => `EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = '${PACKAGE_ID}:${kind}')`;
const either = (rows, fn) => rows.map((r) => `(${fn(r)})`).join("\n  OR ");
const TIER_DOMAINS = [...new Set(TIER_ROWS.map((r) => r.domain))];

const HEAD = `-- TARGET: policypeek-db. HELD: ${N} verdict changes. Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 27 Dec 2026: correct ${N} published verdicts, add ${TIER_ROWS.length} plan rows and fill gaps in ${TIER_FILLS.length} more.
${HEAD}
-- REPLACES: 2026-12-24-supabase-cohere-verdicts and 2026-12-25-wave3-verdict-corrections.
-- NEEDS: launch packages 3a to 3c and 3g to 3j applied (live since 25 December 2026).
-- GUARDS: every card must match the catalogue snapshot, its facts row must match too or be
-- missing, no new plan row may exist yet, and every plan row to fill must be as reviewed.
-- Otherwise json() raises "malformed JSON" and nothing is written. A second run stops there
-- too. AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE ${either(DOMAINS, (d) => `id = (${cardIs(d, BEFORE)})`)}
) = ${N}
THEN 'ok' ELSE json('GUARD FAILED: a card changed since the review, or this already ran') END AS guard_cards;

-- A missing facts row is fine: apply.sql adds it. A different one is not.
SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.${inDomains}
  AND NOT (${either(DOMAINS, (d) => `t.domain = ${q(d)} AND ${same(BEFORE[d].facts, "f.")}`)})
) = 0
THEN 'ok' ELSE json('GUARD FAILED: the facts of a card changed since the review') END AS guard_facts;

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE domain IN (${TIER_DOMAINS.map(q).join(", ")})
) = ${TIER_DOMAINS.length} AND (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE ${either(TIER_ROWS, (r) => `t.domain = ${q(r.domain)} AND f.tier = ${q(r.tier)}`)}
) = 0
THEN 'ok' ELSE json('GUARD FAILED: a new plan row already exists, or its tool is missing') END AS guard_new_tiers;

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE ${either(TIER_FILLS, (r) => tierIs(r, tierState(r)))}
) = ${TIER_FILLS.length}
THEN 'ok' ELSE json('GUARD FAILED: a plan row to fill is missing or changed since the review') END AS guard_filled_tiers;

${DOMAINS.map((d) => `-- ${d}: ${BEFORE[d].card.compliance_status} -> ${AFTER[d].card.compliance_status}
-- Facts first: they need the card's old state. Update the row if it is there, then add it if not.
${updateFacts(d, BEFORE, AFTER, (json) => noteManual(d, "updated", json))}
${createFacts(d)}
${updateCard(d, BEFORE, AFTER, "\n  manual_override = 1,")}`).join("\n")}
${TIER_ROWS.map(({ domain, ...row }) => `-- New: ${domain} / ${row.tier}
INSERT INTO tool_tier_facts (tool_id, ${Object.keys(row).join(", ")})
SELECT id, ${Object.values(row).map(q).join(",\n  ")}
FROM tools WHERE domain = ${q(domain)};
`).join("\n")}
${TIER_FILLS.map((r) => `-- Fill: ${r.domain} / ${r.tier}
${updateTier(r, tierState(r), r.set, r.evidence)}`).join("\n")}`,

  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${[
    check("cards", `
  SELECT COUNT(*) FROM tools WHERE ${either(DOMAINS, (d) => `manual_override = 1 AND id = (${cardIs(d, AFTER)})`)}
`, N),
    check("facts", `
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE (${originIs("updated", "f.evidence")} OR ${originIs("created", "f.evidence")})
    AND length(json_extract(f.evidence, '$.trains_by_default.quote')) > 0
    AND (${either(DOMAINS, (d) => `t.domain = ${q(d)} AND ${same(AFTER[d].facts, "f.")}`)})
`, N),
    check("changelog", `
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE ${either(DOMAINS, (d) => `t.domain = ${q(d)} AND c.old_status = ${q(BEFORE[d].card.compliance_status)} AND c.new_status = ${q(AFTER[d].card.compliance_status)}`)}
`, N),
    // One check for both kinds of plan row: D1 allows at most five SELECTs joined by UNION ALL.
    check("tier_rows", `
  (SELECT COUNT(*) FROM tool_tier_facts
  WHERE ${OURS("tier")} AND (${either(TIER_ROWS, ({ domain, evidence: _, ...r }) => `tool_id = (SELECT id FROM tools WHERE domain = ${q(domain)}) AND ${same(r)}`)}))
  + (SELECT COUNT(*) FROM tool_tier_facts
  WHERE ${OURS("tier-filled")} AND (${either(TIER_FILLS, (r) => tierIs(r, tierAfter(r)))}))
`, TIER_ROWS.length + TIER_FILLS.length),
    // Same rule as computeVerdict() and evaluateContext(), for the default view.
    check("free_tier_matches_card", `
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.${inDomains} AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
`, 0),
  ].join("\nUNION ALL\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the ${N} cards and their facts back, removes the ${TIER_ROWS.length} new plan rows and
-- empties the ${TIER_FILLS.length} filled gaps. A facts row that apply.sql had to add is removed again.
${HEAD}
-- A card or plan row changes only if it is still exactly as apply.sql left it, so this is safe
-- to run twice. The changelog keeps a record of both changes.

${TIER_FILLS.map((r) => `-- Unfill: ${r.domain} / ${r.tier}
${updateTier(r, tierAfter(r), tierState(r), {}, `\n    AND ${OURS("tier-filled")}`)}`).join("\n")}
DELETE FROM tool_tier_facts
WHERE ${OURS("tier")};

${DOMAINS.map((d) => `-- ${d}: ${AFTER[d].card.compliance_status} -> ${BEFORE[d].card.compliance_status}
UPDATE tools SET manual_override = (
  SELECT CASE WHEN json_extract(evidence, '$.trains_by_default.origin') LIKE '%:manual-1' THEN 1 ELSE 0 END
  FROM tool_policy_facts WHERE tool_id = tools.id AND (${originIs("updated")} OR ${originIs("created")}))
WHERE id = (${cardIs(d, AFTER)})
    AND EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id AND (${originIs("updated")} OR ${originIs("created")}));

DELETE FROM tool_policy_facts
WHERE tool_id = (${cardIs(d, AFTER)})
    AND ${originIs("created")}
    AND ${same(AFTER[d].facts)};

${updateFacts(d, AFTER, BEFORE, undefined, `\n    AND ${originIs("updated")}`)}
${updateCard(d, AFTER, BEFORE)}`).join("\n")}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("2026-12-27-dev-catalog-deepening/generate.mjs")) {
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
  console.log(`${TIER_ROWS.length} new plan rows, ${TIER_FILLS.length} filled. Every quote found word for word in evidence/.`);
}
