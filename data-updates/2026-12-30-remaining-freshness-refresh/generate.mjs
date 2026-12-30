#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql and rollback.sql from before.json and sources.mjs.
 * Usage: node data-updates/2026-12-30-remaining-freshness-refresh/generate.mjs [--check]
 * Every quote must be in evidence/ word for word. Verdicts come from computeVerdict(), and only those
 * listed in VERDICT_CHANGES may change. Reads and writes this folder only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { CHANGES, CHECKED, LAST_CHECKED_AT, PACKAGE_ID, VERDICT_CHANGES } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, here), "utf8");
export const BEFORE = JSON.parse(read("before.json"));
export const DOMAINS = Object.keys(BEFORE);
const N = DOMAINS.length;
export const ORIGIN = `${PACKAGE_ID}:live-page-${CHECKED}`;
/** The evidence keys this package reads and writes. Any other key is left alone. */
const FIELDS = ["trains_by_default", "opt_out_method", "opt_out_available_on", "retention_period", "zero_data_retention_offered", "business_plan_differs"];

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
  const { sources, card = {}, facts = {}, evidence = {}, replace = [], retentionBasis, ourWords, basis = [] } = CHANGES[d];
  const known = before.card.source_urls;
  const urls = sources.map((f) => pageUrl(f, known));

  let summary = card.summary ?? before.card.summary;
  for (const [from, to] of replace) {
    if (!summary.includes(from)) throw new Error(`${d}: text to replace not found: ${from}`);
    summary = summary.replace(from, to);
  }
  // Text in double quotes must be on a source page. A summary with no quote marks is all vendor text,
  // so every sentence must be. A closing full stop may be ours. Curly quotes in our own text wrap a
  // passage that has straight quotes inside it.
  const wrapped = [...summary.matchAll(/“([^”]+)”/g)].map((m) => normalize(m[1]));
  const plain = normalize(wrapped.some((w) => w.includes('"')) ? summary.replace(/“[^”]+”/g, "") : summary);
  const claims = ourWords ? [] : plain.includes('"') ? [...plain.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : plain.split(/(?<=\.) (?=[A-Z])/);
  for (const { file, text } of [...basis, ...(retentionBasis ?? [])]) if (!onPage(file, text)) throw new Error(`${d}: not in evidence/${file}.txt: ${text}`);
  for (const c of [...claims, ...wrapped]) {
    const text = c.replace(/\.$/, "");
    if (!sources.some((f) => onPage(f, text))) throw new Error(`${d}: summary text not on a source page: ${text}`);
  }
  const data_retention = card.data_retention ?? before.card.data_retention;
  if (data_retention && !retentionBasis && !sources.some((f) => onPage(f, data_retention))) throw new Error(`${d}: retention text not on a source page`);

  const ev = { ...before.evidence };
  for (const f of FIELDS) {
    if (evidence[f]) {
      for (const { file, text } of evidence[f]) if (!onPage(file, text)) throw new Error(`${d}.${f}: not in evidence/${file}.txt: ${text}`);
      ev[f] = { quote: evidence[f].map((x) => x.text).join(" […] "), url: [...new Set(evidence[f].map((x) => pageUrl(x.file, known)))], checked: CHECKED, origin: ORIGIN };
    } else if (ev[f]?.quote) {
      const found = sources.filter((s) => onPage(s, ev[f].quote));
      if (!found.length) throw new Error(`${d}.${f}: stored quote is gone from the page: ${ev[f].quote}`);
      ev[f] = { quote: ev[f].quote, url: found.map((s) => pageUrl(s, known)), checked: CHECKED, origin: ORIGIN };
    } else if (ev[f]) {
      // "None found": there is nothing to quote, only the pages that were searched.
      if (!["None found", "none"].includes(before.facts[f])) throw new Error(`${d}.${f}: no quote behind this fact`);
      ev[f] = { quote: null, url: urls, checked: CHECKED, origin: ORIGIN };
    }
  }

  const { trains_on_user_data, opt_out_available } = { ...before.card, ...card };
  const compliance_status = computeVerdict({
    trains_on_user_data, opt_out_available, data_retention: null, gdpr_mentioned: null,
    relevant_clauses: [...Object.values(ev).map((x) => x.quote).filter(Boolean), summary, ...[...basis, ...(retentionBasis ?? [])].map((x) => x.text)],
  }, { sharedDomain: before.shared_domain });
  if (compliance_status !== (VERDICT_CHANGES[d] ?? before.card.compliance_status)) throw new Error(`${d}: verdict would change to ${compliance_status}`);

  const { source, opt_out, ...changed } = facts;
  return [d, {
    card: { ...before.card, ...card, compliance_status, source_urls: urls, last_checked_at: LAST_CHECKED_AT, summary, data_retention },
    facts: {
      ...before.facts, ...changed,
      ...(source ? { source_url: pageUrl(source, known) } : {}),
      ...(opt_out ? { opt_out_url: pageUrl(opt_out, known) } : {}),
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
/** One statement per card: a single check of them all is over 100 expression levels deep, which D1 may refuse. */
const matching = (d, state) => `
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = ${q(d)} AND t.shared_domain = ${Number(BEFORE[d].shared_domain)}
    AND ${same(state[d].card, "t.")}\n    AND ${same(state[d].facts, "f.")}\n    AND ${sameEvidence(state[d].evidence, "f.")}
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
// new state, so a card and its facts always move together.
const change = (from, to) => DOMAINS.map((d) => `-- ${d}: ${from[d].card.compliance_status}${from[d].card.compliance_status === to[d].card.compliance_status ? " (no verdict change)" : ` -> ${to[d].card.compliance_status}`}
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
    AND id = (SELECT tool_id FROM tool_policy_facts WHERE tool_id = tools.id
    AND ${same(to[d].facts)}
    AND ${sameEvidence(to[d].evidence)});
`).join("\n");

const MOVED = DOMAINS.filter((d) => BEFORE[d].card.compliance_status !== AFTER[d].card.compliance_status);
const HEAD = `-- TARGET: policypeek-db. HELD: ${N} cards, ${MOVED.length} verdict change (${MOVED.join(", ")}). Elliot runs this by hand; agents never do.
-- Generated by generate.mjs from before.json and sources.mjs. Do not edit by hand.`;
const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result`;
const LIST = DOMAINS.map(q).join(", ");

export const FILES = {
  "apply.sql": `-- 30 Dec 2026: ${N} of the oldest cards read again on the vendors' live pages.
${HEAD}
-- ORDER: any order with the other packages of 29 and 30 December. None of them writes to these cards.
-- GUARD: every card and its facts must still be as reviewed. Otherwise json() raises
-- "malformed JSON" and nothing is written: all ${N} checks come before the first UPDATE.
-- A second run stops there too.
-- AFTER: verify.sql. WAY BACK: rollback.sql.

${DOMAINS.map((d) => `SELECT CASE WHEN (${matching(d, BEFORE)}) = 1
THEN 'ok' ELSE json('GUARD FAILED: ${d} changed since the review, or this already ran') END AS guard_card;
`).join("\n")}
${change(BEFORE, AFTER)}`,

  "verify.sql": `-- Read-only. Run after apply.sql. ${N + 3} results, and every one must be 'ok'.
${[
    ...DOMAINS.map((d) => check(d, matching(d, AFTER), 1)),
    check("evidence", `
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id, json_each(f.evidence) e
  WHERE t.domain IN (${LIST})
    AND json_extract(e.value, '$.origin') = '${ORIGIN}' AND json_extract(e.value, '$.url[0]') LIKE 'https://%'
`, DOMAINS.reduce((n, d) => n + Object.values(AFTER[d].evidence).filter((e) => e.origin === ORIGIN).length, 0)),
    check("changelog", `
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE ${MOVED.map((d) => `(t.domain = ${q(d)} AND c.old_status = ${q(BEFORE[d].card.compliance_status)} AND c.new_status = ${q(AFTER[d].card.compliance_status)})`).join(" OR ")}
`, MOVED.length),
    check("removebg_untouched", `
  SELECT COUNT(*) FROM tools WHERE domain = 'remove.bg' AND last_checked_at = '${LAST_CHECKED_AT}'
`, 0),
  ].join(";\n\n")};
`,

  "rollback.sql": `-- Undoes apply.sql: puts the ${N} cards and their facts back.
${HEAD}
-- A card changes only if it is still exactly as apply.sql left it, so this is safe to run twice.
-- The changelog keeps a record of both verdict changes.

${change(AFTER, BEFORE)}`,
};

if (import.meta.main ?? process.argv[1]?.endsWith("remaining-freshness-refresh/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(FILES)) {
    if (!process.argv.includes("--check")) writeFileSync(new URL(name, here), body);
    else if (read(name) !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  for (const d of DOMAINS) console.log(`${d}: ${BEFORE[d].card.compliance_status} -> ${AFTER[d].card.compliance_status}${BEFORE[d].card.summary === AFTER[d].card.summary ? "" : ", summary changed"}`);
  console.log("Every quote found word for word in evidence/.");
}
