#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/generate.mjs [--check | --refresh-before]
 *   --check           write nothing, exit 1 if a SQL file is out of date
 *   --refresh-before  first rebuild before.json from the catalogue snapshot in this repo
 * Every quote must be in evidence/ word for word, and every DPA address must be a page that was
 * read. Reads and writes this repo only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { CHECKED, FILLED_TIERS, NEW_TIERS, PACKAGE_ID, TARGETS } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]));
const mapValues = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)]));

export const TIER_COLUMNS = ["trains_by_default", "opt_out_available", "opt_out_method", "opt_out_url", "zero_data_retention", "retention_days", "retention_note", "dpa_available", "dpa_url", "eu_data_residency"];
const STATE = [...TIER_COLUMNS, "source_url", "last_verified_at"];
/** The tools whose plan rows change. */
export const DOMAINS = TARGETS.filter((d) => [...NEW_TIERS, ...FILLED_TIERS].some(([domain]) => domain === d));

/** The card verdicts and the plan rows to fill, as in the catalogue snapshot. */
export function snapshot() {
  const { tools } = JSON.parse(read("../../packages/cli/src/data/catalog-snapshot.json"));
  const tool = (d) => tools.find((t) => t.domain === d);
  return {
    cards: Object.fromEntries(DOMAINS.map((d) => [d, tool(d).compliance_status])),
    shared: DOMAINS.filter((d) => tool(d).shared_domain),
    tiers: FILLED_TIERS.map(([domain, tier]) => ({ domain, tier, ...pick(tool(domain).tier_facts[tier], STATE) })),
  };
}
if (process.argv.includes("--refresh-before")) writeFileSync(new URL("before.json", here), `${JSON.stringify(snapshot(), null, 2)}\n`);
export const { cards: CARDS, shared: SHARED, tiers: TIERS_BEFORE } = JSON.parse(read("before.json"));

/** Straight and curly quotes count as the same, and so does any run of spaces, tabs or new lines. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => read(`evidence/${file}.txt`);
export const pageUrl = (file) => page(file).match(/^Source: (https:\/\/\S+)$/m)[1];

/** Quotes -> the evidence shape tool_tier_facts stores. Throws if a quote is not on its page. */
function evidence(quotes, origin) {
  if (!quotes.length) throw new Error("A fact has no quote");
  for (const { file, text } of quotes) {
    if (!text || !normalize(page(file)).includes(normalize(text))) throw new Error(`Not word for word in evidence/${file}.txt: ${text}`);
    if (page(file).match(/^Read: (\S{10})/m)[1] !== CHECKED) throw new Error(`evidence/${file}.txt was not read on ${CHECKED}`);
  }
  return { quote: quotes.map((x) => x.text).join(" […] "), url: [...new Set(quotes.map((x) => pageUrl(x.file)))], checked: CHECKED, origin };
}
/** All facts of one plan row, checked. */
function facts(where, claims, kind) {
  const ev = mapValues(claims, ([, quotes]) => evidence(quotes, `${PACKAGE_ID}:${kind}`));
  if (claims.dpa_url && !ev.dpa_url.url.includes(claims.dpa_url[0])) throw new Error(`${where}: the DPA page itself is not quoted`);
  return ev;
}

export const TIER_ROWS = NEW_TIERS.map(([domain, tier, claims]) => ({
  domain, tier, trains_by_default: "unclear", opt_out_available: "unclear",
  ...mapValues(claims, ([value]) => value),
  source_url: pageUrl(Object.values(claims)[0][1][0].file),
  last_verified_at: CHECKED,
  evidence: facts(`${domain}/${tier}`, claims, "tier"),
}));

export const TIER_FILLS = FILLED_TIERS.map(([domain, tier, claims], i) => {
  const { domain: d, tier: t, ...before } = TIERS_BEFORE[i];
  if (d !== domain || t !== tier) throw new Error(`before.json is out of step at ${domain}/${tier}`);
  for (const field of Object.keys(claims)) {
    if (before[field] !== "unclear" && before[field] !== null) throw new Error(`${domain}/${tier}: ${field} is already ${before[field]}`);
  }
  return { domain, tier, before, set: mapValues(claims, ([value]) => value), evidence: facts(`${domain}/${tier}`, claims, "tier-filled") };
});

const q = (v) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`);
const same = (o) => Object.entries(o).map(([k, v]) => `${k} IS ${q(v)}`).join("\n    AND ");
const either = (rows, fn) => rows.map((r) => `(${fn(r)})`).join("\n  OR ");
const rowIs = (r, state) => `tier = ${q(r.tier)} AND tool_id = (SELECT id FROM tools WHERE domain = ${q(r.domain)})
    AND ${same(state)}`;
const ours = (kind) => `EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = '${PACKAGE_ID}:${kind}')`;
const cardsAsReviewed = `
  SELECT COUNT(*) FROM tools WHERE ${either(DOMAINS, (d) => `domain = ${q(d)} AND shared_domain = ${Number(SHARED.includes(d))} AND compliance_status = ${q(CARDS[d])}`)}
`;
const after = (r) => ({ ...r.before, ...r.set });
const added = ({ domain: _, tier: _t, evidence: _e, ...state }) => ({ ...pick(state, TIER_COLUMNS), ...state, zero_data_retention: state.zero_data_retention ?? "unclear", dpa_available: state.dpa_available ?? "unclear", eu_data_residency: state.eu_data_residency ?? "unclear" });

/** Sets the given fields, and adds or removes only their own evidence. */
const update = (r, from, to, ev, extra = "") => {
  const fields = Object.keys(r.set);
  const paths = fields.map((f) => `'$.${f}'`);
  const patched = ev ? `json_set(evidence,\n    ${fields.map((f, i) => `${paths[i]}, json(${q(ev[f])})`).join(",\n    ")})` : `json_remove(evidence, ${paths.join(", ")})`;
  return `UPDATE tool_tier_facts SET
  ${fields.map((f) => `${f} = ${q(to[f])}`).join(",\n  ")},
  evidence = ${patched},
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE ${rowIs(r, from)}${extra};
`;
};

const HEAD = `-- TARGET: policypeek-db. HELD for Elliot. He runs this by hand; agents never do.
-- Writes tool_tier_facts only. No card, published verdict or tool_policy_facts row changes.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 30 Dec 2026: add ${TIER_ROWS.length} plan rows and fill gaps in ${TIER_FILLS.length} more, for SaaS and developer tools.
${HEAD}
-- NEEDS: the earlier tier-facts and new-vendor packages (24, 25 and 27 Dec). Batches 1 to 3 (29 and 30 Dec) can run before or after.
-- GUARDS: every card must have the verdict it had at review, no new plan row may exist yet, and
-- every plan row to fill must be as reviewed. Otherwise json() raises "malformed JSON" and
-- nothing is written. A second run stops there too. AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN (${cardsAsReviewed}) = ${DOMAINS.length}
THEN 'ok' ELSE json('GUARD FAILED: a card is missing or its verdict changed since the review') END AS guard_cards;

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE ${either(TIER_ROWS, (r) => `t.domain = ${q(r.domain)} AND f.tier = ${q(r.tier)}`)}
) = 0
THEN 'ok' ELSE json('GUARD FAILED: a new plan row already exists, or this already ran') END AS guard_new_rows;

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE ${either(TIER_FILLS, (r) => rowIs(r, r.before))}
) = ${TIER_FILLS.length}
THEN 'ok' ELSE json('GUARD FAILED: a plan row to fill is missing or changed since the review') END AS guard_filled_rows;

${TIER_ROWS.map(({ domain, ...row }) => `-- New: ${domain} / ${row.tier}
INSERT INTO tool_tier_facts (tool_id, ${Object.keys(row).join(", ")})
SELECT id, ${Object.values(row).map(q).join(",\n  ")}
FROM tools WHERE domain = ${q(domain)};
`).join("\n")}
${TIER_FILLS.map((r) => `-- Fill: ${r.domain} / ${r.tier}
${update(r, r.before, r.set, r.evidence)}`).join("\n")}`,

  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${[
    check("cards_unchanged", cardsAsReviewed, DOMAINS.length),
    check("new_rows", `
  SELECT COUNT(*) FROM tool_tier_facts WHERE ${ours("tier")} AND (${either(TIER_ROWS, (r) => rowIs(r, added(r)))})
`, TIER_ROWS.length),
    check("filled_rows", `
  SELECT COUNT(*) FROM tool_tier_facts WHERE ${ours("tier-filled")} AND (${either(TIER_FILLS, (r) => rowIs(r, after(r)))})
`, TIER_FILLS.length),
    // Same rule as computeVerdict() and evaluateContext(), for the default view. Both ignore plan
    // facts for a shared domain, so those cards are left out.
    check("free_plan_matches_card", `
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN (${DOMAINS.map(q).join(", ")}) AND t.shared_domain = 0 AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
`, 0),
  ].join("\nUNION ALL\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: removes the ${TIER_ROWS.length} new plan rows and empties the gaps filled in ${TIER_FILLS.length} others.
${HEAD}
-- A row changes only if it is still as apply.sql left it, so this is safe to run twice and
-- leaves anything edited since.

DELETE FROM tool_tier_facts
WHERE ${ours("tier")}
  AND (${either(TIER_ROWS, (r) => rowIs(r, added(r)))});

${TIER_FILLS.map((r) => `-- Unfill: ${r.domain} / ${r.tier}
${update(r, after(r), r.before, null, `\n    AND ${ours("tier-filled")}`)}`).join("\n")}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("2026-12-30-deepening-batch4-saas-and-rechecks/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    if (!process.argv.includes("--check")) writeFileSync(new URL(name, here), body);
    else if (read(name) !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  console.log(`${TIER_ROWS.length} new plan rows, ${TIER_FILLS.length} filled, ${DOMAINS.length} tools. Every quote found word for word in evidence/.`);
}
