#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-30-consistency-and-unrated-audit/generate.mjs [--check]
 * Every quote must be in evidence/ word for word, and every verdict comes from
 * computeVerdict(). Reads and writes this repo only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHANGES, CHECKED, LAST_CHECKED_AT, LINKED_TIER, PACKAGE_ID } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
export const BEFORE = JSON.parse(read("before.json"));
const DOMAINS = Object.keys(CHANGES);
const N = DOMAINS.length;

/** Straight and curly quotes count as the same. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => read(`evidence/${file}.txt`);
const pageUrl = (file) => page(file).match(/^Source: (https:\/\/\S+)$/m)[1];

/** Quotes -> the evidence shape the facts tables store. Throws if a quote is not on its page. */
function evidence(quotes, origin) {
  for (const { file, text } of quotes) {
    if (!text || !normalize(page(file)).includes(normalize(text))) throw new Error(`Not word for word in evidence/${file}.txt: ${text}`);
  }
  return { quote: quotes.map((x) => x.text).join(" […] "), url: [...new Set(quotes.map((x) => pageUrl(x.file)))], checked: CHECKED, origin };
}
const mapValues = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)]));
const ORIGIN = `${PACKAGE_ID}:live-page-${CHECKED}`;

export const AFTER = Object.fromEntries(
  DOMAINS.map((domain) => {
    const { card, facts, evidence: quotes } = CHANGES[domain];
    const before = BEFORE[domain];
    const summary = card.summary ?? before.card.summary;
    // Anything the card puts in double quotes must be on one of its source pages. HubSpot's
    // existing text shortens a quote with "...", so each side of that is checked. A closing full stop may be ours.
    const pages = card.sources.map((f) => normalize(page(f))).join("\n");
    for (const [, text] of normalize(summary).matchAll(/"([^"]+)"/g)) {
      if (!text.replace(/\.$/, "").split(" ... ").every((part) => pages.includes(part))) throw new Error(`${domain}: summary quote not found: ${text}`);
    }
    const ev = mapValues(quotes, (q) => evidence(q, ORIGIN));
    const { trains_on_user_data, opt_out_available } = card;
    const compliance_status = computeVerdict({
      trains_on_user_data,
      data_retention: null,
      gdpr_mentioned: null,
      opt_out_available,
      relevant_clauses: Object.values(ev).map((e) => e.quote),
    });
    const { source, ...changed } = facts;
    return [domain, {
      card: { compliance_status, trains_on_user_data, opt_out_available, source_urls: card.sources.map(pageUrl), last_checked_at: LAST_CHECKED_AT, summary },
      facts: {
        ...before.facts,
        trains_by_default: trains_on_user_data ? "yes" : "no",
        ...changed,
        ...(source ? { source_url: pageUrl(source) } : {}),
        last_verified_at: CHECKED,
      },
      evidence: { ...before.evidence, ...ev },
    }];
  }),
);

const q = (v) =>
  v === null ? "NULL" : typeof v === "boolean" ? String(Number(v)) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`;
const sets = (o) => Object.entries(o).map(([k, v]) => `${k} = ${q(v)}`).join(",\n  ");
const NOW = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** Every field equals the given state. source_urls is compared as JSON, so spacing never matters. */
const same = (o, alias = "") =>
  Object.entries(o).map(([k, v]) => (k === "source_urls" ? `json(${alias}${k}) = json(${q(v)})` : `${alias}${k} IS ${q(v)}`)).join("\n    AND ");

/** Only these evidence keys are ours. Retention and anything else is neither checked nor changed. */
const FIELDS = ["trains_by_default", "opt_out_method", "opt_out_available_on"];
const sameEvidence = (ev, alias = "") =>
  FIELDS.map((f) => `json_extract(${alias}evidence, '$.${f}.quote') IS ${q(ev[f]?.quote ?? null)}`).join("\n    AND ");
function setEvidence(ev) {
  const cleared = `json_remove(evidence, ${FIELDS.map((f) => `'$.${f}'`).join(", ")})`;
  const kept = FIELDS.filter((f) => ev[f]).map((f) => `'$.${f}', json(${q(ev[f])})`);
  return kept.length ? `json_set(${cleared},\n    ${kept.join(",\n    ")})` : cleared;
}
const pinned = (d, alias = "") => (CHANGES[d].pinned ? `\n    AND ${alias}manual_override = 1` : "");
const matching = (state) => `(
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE ${DOMAINS.map((d) => `(t.domain = ${q(d)} AND t.shared_domain = 0${pinned(d, "t.")}
    AND ${same(state[d].card, "t.")}\n    AND ${same(state[d].facts, "f.")}\n    AND ${sameEvidence(state[d].evidence, "f.")})`).join("\n  OR ")}
)`;

/** The linked plan row, only if it is exactly in the `from` state. No match changes nothing. */
const tierEvidence = evidence(LINKED_TIER.quotes, `${PACKAGE_ID}:tier`);
const LINKED = `tier = ${q(LINKED_TIER.tier)} AND tool_id = (SELECT id FROM tools WHERE domain = ${q(LINKED_TIER.domain)}`;
const linkTier = {
  apply: `-- ${LINKED_TIER.domain} / ${LINKED_TIER.tier}: only if the 29 December package added it. Same quotes as the card.
UPDATE tool_tier_facts SET
  trains_by_default = 'no',
  opt_out_available = 'not_applicable',
  evidence = json_set(evidence, '$.trains_by_default', json(${q(tierEvidence)})),
  ${NOW}
WHERE ${LINKED})
    AND trains_by_default = 'unclear' AND opt_out_available = 'unclear'
    AND json_extract(evidence, '$.trains_by_default') IS NULL;`,
  rollback: `-- ${LINKED_TIER.domain} / ${LINKED_TIER.tier}: undone only if the card is still as apply.sql left it.
UPDATE tool_tier_facts SET
  trains_by_default = 'unclear',
  opt_out_available = 'unclear',
  evidence = json_remove(evidence, '$.trains_by_default'),
  ${NOW}
WHERE ${LINKED}
    AND ${same(AFTER[LINKED_TIER.domain].card)})
    AND trains_by_default = 'no' AND opt_out_available = 'not_applicable'
    AND json_extract(evidence, '$.trains_by_default.origin') = '${PACKAGE_ID}:tier';`,
};

// The facts row goes first: its WHERE needs the card's old state. The card needs the facts row's
// new state, so a card and its facts always move together.
const change = (from, to) =>
  DOMAINS.map((d) => `-- ${d}: ${from[d].card.compliance_status}${from[d].card.compliance_status === to[d].card.compliance_status ? " (no verdict change)" : ` -> ${to[d].card.compliance_status}`}
UPDATE tool_policy_facts SET
  ${sets(to[d].facts)},
  evidence = ${setEvidence(to[d].evidence)},
  ${NOW}
WHERE tool_id = (SELECT id FROM tools WHERE domain = ${q(d)}
    AND ${same(from[d].card)})
    AND ${same(from[d].facts)}
    AND ${sameEvidence(from[d].evidence)};

UPDATE tools SET
  ${sets(to[d].card)},
  ${NOW}
WHERE domain = ${q(d)}
    AND ${same(from[d].card)}
    AND id = (SELECT tool_id FROM tool_policy_facts WHERE tool_id = tools.id
    AND ${same(to[d].facts)}
    AND ${sameEvidence(to[d].evidence)});
`).join("\n");

const VERDICTS = DOMAINS.filter((d) => BEFORE[d].card.compliance_status !== AFTER[d].card.compliance_status);
const HEAD = `-- TARGET: policypeek-db. HELD: ${N} cards, ${VERDICTS.length} verdict change (${VERDICTS.join(", ")}). Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 30 Dec 2026: refresh ${N} cards from live vendor pages.
${HEAD}
-- ORDER: data-updates/2026-12-29-deepening-batch1-dev first, if it is going in at all.
-- GUARD: every card and its facts must still be as reviewed. Otherwise json() raises
-- "malformed JSON" and nothing is written. A second run stops there too.
-- AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN ${matching(BEFORE)} = ${N}
THEN 'ok' ELSE json('GUARD FAILED: a card or its facts changed since the review, or this already ran') END AS guard_cards;

${change(BEFORE, AFTER)}
${linkTier.apply}
`,

  "verify.sql": `-- Read-only. Run after apply.sql. Every result must be 'ok'.
${[
    check("cards_and_facts", matching(AFTER), N),
    check("evidence", `
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN (${DOMAINS.map(q).join(", ")}) AND json_valid(f.evidence)
    AND json_extract(f.evidence, '$.trains_by_default.origin') = '${ORIGIN}'
    AND json_extract(f.evidence, '$.trains_by_default.url[0]') LIKE 'https://%'
`, N),
    check("changelog", `
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE ${VERDICTS.map((d) => `(t.domain = ${q(d)} AND c.old_status = ${q(BEFORE[d].card.compliance_status)} AND c.new_status = ${q(AFTER[d].card.compliance_status)})`).join("\n     OR ")}
`, VERDICTS.length),
    check("no_plan_row_contradicts_cursor", `
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain = ${q(LINKED_TIER.domain)} AND f.trains_by_default <> 'no'
`, 0),
  ].join("\nUNION ALL\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the ${N} cards and their facts back.
${HEAD}
-- A card changes only if it is still exactly as apply.sql left it, so this is safe to run twice.
-- The changelog keeps a record of both changes.

${linkTier.rollback}

${change(AFTER, BEFORE)}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("consistency-and-unrated-audit/generate.mjs")) {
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
  console.log("Every quote found word for word in evidence/.");
}
