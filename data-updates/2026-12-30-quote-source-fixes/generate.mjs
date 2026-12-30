#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-30-quote-source-fixes/generate.mjs [--check]
 * Every quote must be in evidence/ word for word, and no verdict may change: verdicts come from
 * computeVerdict(). Reads and writes this folder only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHANGES, CHECKED, FACTS_OPTIONAL, LAST_CHECKED_AT, PACKAGE_ID } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
export const BEFORE = JSON.parse(read("before.json"));
export const DOMAINS = Object.keys(BEFORE);
const N = DOMAINS.length;
export const ORIGIN = `${PACKAGE_ID}:live-page-${CHECKED}`;
/** The evidence keys this package reads and writes. Any other key is left alone. */
const FIELDS = ["trains_by_default", "retention_period", "zero_data_retention_offered"];

/** Straight and curly quotes count as the same. */
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const page = (file) => read(`evidence/${file}.txt`);
const pageText = (file) => normalize(page(file).split("\n\n").slice(1).join("\n"));
/** A trailing slash the site adds is not a new address, so the card's own spelling is kept. */
function pageUrl(file, known) {
  const url = page(file).match(/^Source: (https:\/\/\S+)$/m)[1];
  return known.find((k) => k.replace(/\/$/, "") === url.replace(/\/$/, "")) ?? url;
}
/** A stored quote may be shortened with "...": each side must be on the page. */
const onPage = (file, text) => normalize(text).split(" ... ").every((part) => pageText(file).includes(part));

export const AFTER = Object.fromEntries(DOMAINS.map((d) => {
  const before = BEFORE[d];
  const { sources, card = {}, facts = {}, evidence = {} } = CHANGES[d];
  const known = before.card.source_urls;
  const urls = sources.map((f) => pageUrl(f, known));

  const summary = card.summary;
  // Text in double quotes must be on a source page. A closing full stop may be ours.
  const claims = [...normalize(summary).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const c of claims) {
    const text = c.replace(/\.$/, "");
    if (!sources.some((f) => onPage(f, text))) throw new Error(`${d}: summary text not on a source page: ${text}`);
  }
  // Not changed here. Kagi's is our own list of its published periods, checked by hand against evidence/kagi-privacy.txt.
  const { data_retention } = before.card;

  const ev = { ...before.evidence };
  for (const f of FIELDS) {
    if (evidence[f]) {
      for (const { file, text } of evidence[f]) if (!onPage(file, text)) throw new Error(`${d}.${f}: not in evidence/${file}.txt: ${text}`);
      ev[f] = { quote: evidence[f].map((x) => x.text).join(" […] "), url: [...new Set(evidence[f].map((x) => pageUrl(x.file, known)))], checked: CHECKED, origin: ORIGIN };
    } else if (ev[f]?.quote) {
      const found = sources.filter((s) => onPage(s, ev[f].quote));
      if (!found.length) throw new Error(`${d}.${f}: stored quote is gone from the page: ${ev[f].quote}`);
      ev[f] = { quote: ev[f].quote, url: found.map((s) => pageUrl(s, known)), checked: CHECKED, origin: ORIGIN };
    }
  }

  const { trains_on_user_data, opt_out_available } = before.card;
  const compliance_status = computeVerdict({
    trains_on_user_data, opt_out_available, data_retention: null, gdpr_mentioned: null,
    relevant_clauses: [...Object.values(ev).map((x) => x.quote).filter(Boolean), summary],
  });
  if (compliance_status !== before.card.compliance_status) throw new Error(`${d}: verdict would change to ${compliance_status}`);

  return [d, {
    card: { ...before.card, source_urls: urls, last_checked_at: LAST_CHECKED_AT, summary, data_retention },
    facts: {
      ...before.facts,
      ...(facts.source ? { source_url: pageUrl(facts.source, known) } : {}),
      last_verified_at: CHECKED,
    },
    evidence: ev,
  }];
}));

const q = (v) =>
  v === null ? "NULL" : typeof v === "boolean" ? String(Number(v)) : typeof v === "number" ? String(v) : `'${(typeof v === "object" ? JSON.stringify(v) : v).replaceAll("'", "''")}'`;
const NOW = "updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** Every field equals the given state. source_urls is compared as JSON, so spacing never matters. */
const same = (o, alias = "") =>
  Object.entries(o).map(([k, v]) => (k === "source_urls" ? `json(${alias}${k}) = json(${q(v)})` : `${alias}${k} IS ${q(v)}`)).join("\n    AND ");
const sameEvidence = (ev, alias = "") =>
  FIELDS.map((f) => `json_extract(${alias}evidence, '$.${f}.quote') IS ${q(ev[f]?.quote ?? null)}\n    AND json_extract(${alias}evidence, '$.${f}.checked') IS ${q(ev[f]?.checked ?? null)}`).join("\n    AND ");
/** The card's facts row is in the given state. For FACTS_OPTIONAL, having no row is fine too. */
const factsMatch = (d, state) => `(EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id
    AND ${same(state[d].facts, "f.")}
    AND ${sameEvidence(state[d].evidence, "f.")})${FACTS_OPTIONAL.includes(d) ? "\n    OR NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id)" : ""})`;
const matching = (d, state) => `
  SELECT COUNT(*) FROM tools
  WHERE domain = ${q(d)} AND shared_domain = 0
    AND ${same(state[d].card)}
    AND ${factsMatch(d, state)}
`;
/** Only the fields that differ are written, so each UPDATE shows exactly what it does. */
const diff = (from, to) => Object.entries(to).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(from[k])).map(([k, v]) => `${k} = ${q(v)}`);
function setEvidence(from, to) {
  const put = FIELDS.filter((f) => to[f] && JSON.stringify(to[f]) !== JSON.stringify(from[f])).map((f) => `'$.${f}', json(${q(to[f])})`);
  const drop = FIELDS.filter((f) => from[f] && !to[f]).map((f) => `'$.${f}'`);
  const base = drop.length ? `json_remove(evidence, ${drop.join(", ")})` : "evidence";
  return put.length ? [`evidence = json_set(${base},\n    ${put.join(",\n    ")})`] : drop.length ? [`evidence = ${base}`] : [];
}
// The facts row goes first: its WHERE needs the card's old state. The card then needs the facts row's
// new state (or no row, for FACTS_OPTIONAL), so a card and its facts always move together.
const change = (from, to) => DOMAINS.map((d) => `-- ${d}: ${from[d].card.compliance_status} (no verdict change)
UPDATE tool_policy_facts SET
  ${[...diff(from[d].facts, to[d].facts), ...setEvidence(from[d].evidence, to[d].evidence), NOW].join(",\n  ")}
WHERE tool_id = (SELECT id FROM tools WHERE domain = ${q(d)}
    AND ${same(from[d].card)})
    AND ${same(from[d].facts)}
    AND ${sameEvidence(from[d].evidence)};

UPDATE tools SET
  ${[...diff(from[d].card, to[d].card), NOW].join(",\n  ")}
WHERE domain = ${q(d)}
    AND ${same(from[d].card)}
    AND ${factsMatch(d, to)};
`).join("\n");

const HEAD = `-- TARGET: policypeek-db. HELD: ${N} cards, no verdict changes. Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;

export const FILES = {
  "apply.sql": `-- 30 Dec 2026: ${N} cards get better quotes and sources, read on the vendors' live pages.
${HEAD}
-- ORDER: any order with the other held packages of 29 and 30 December.
-- GUARD: every card and its facts must still be as reviewed. Otherwise json() raises
-- "malformed JSON" and nothing is written: all ${N} checks come before the first UPDATE.
-- A second run stops there too.
-- AFTER: verify.sql. WAY BACK: rollback.sql.

${DOMAINS.map((d) => `SELECT CASE WHEN (${matching(d, BEFORE)}) = 1
THEN 'ok' ELSE json('GUARD FAILED: ${d} changed since the review, or this already ran') END AS guard_card;
`).join("\n")}
${change(BEFORE, AFTER)}`,

  "verify.sql": `-- Read-only. Run after apply.sql. ${N + 1} results, and every one must be 'ok'.
${[
    ...DOMAINS.map((d) => check(d, matching(d, AFTER), 1)),
    check("novita_and_deepinfra_still_compliant", `
  SELECT COUNT(*) FROM tools WHERE domain IN ('novita.ai', 'deepinfra.com') AND compliance_status = 'compliant'
`, 2),
  ].join(";\n\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the ${N} cards and their facts back.
${HEAD}
-- A card changes only if it is still exactly as apply.sql left it, so this is safe to run twice.

${change(AFTER, BEFORE)}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("quote-source-fixes/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    if (!process.argv.includes("--check")) writeFileSync(new URL(name, here), body);
    else if (read(name) !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  for (const d of DOMAINS) console.log(`${d}: ${AFTER[d].card.compliance_status}`);
  console.log("Every quote found word for word in evidence/. No verdict changes.");
}
