#!/usr/bin/env node
/**
 * Writes apply.sql, verify.sql, rollback.sql and README.md from sources.mjs and evidence/.
 * Usage: node data-updates/2026-12-25-new-dev-ai-vendors/generate.mjs [--check]
 * Reads repo files only. Never touches D1 or the network.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { computeVerdict } from "../../backend/src/rules.ts";
import { isKnownSharedDomain } from "../../backend/src/sharedDomains.ts";
import { LEFT_OUT, PACKAGE_ID, TOOLS } from "./sources.mjs";

const here = new URL("./", import.meta.url);
const FOLDER = "data-updates/2026-12-25-new-dev-ai-vendors";
const normalize = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

const pages = new Map();
function page(name) {
  if (!pages.has(name)) {
    const raw = readFileSync(new URL(`evidence/${name}.txt`, here), "utf8");
    const url = raw.match(/^Source: (https:\/\/\S+)/)?.[1];
    const read = raw.match(/^Read: (\d{4}-\d{2}-\d{2})/m)?.[1];
    if (!url || !read) throw new Error(`${name}: needs "Source: https://..." and "Read: YYYY-MM-DD"`);
    pages.set(name, { url, read, text: normalize(raw.slice(raw.indexOf("\n\n"))) });
  }
  return pages.get(name);
}
function assertQuoted(where, name, quote) {
  if (!quote || !page(name).text.includes(normalize(quote))) throw new Error(`${where}: quote not found in evidence/${name}.txt: ${quote}`);
}
function evidence(where, c, checked) {
  c.quote.forEach((q) => assertQuoted(where, c.page, q));
  if (page(c.page).read !== checked) throw new Error(`${where}: page read on ${page(c.page).read}, row says ${checked}`);
  return { quote: c.quote.join(" […] "), url: [page(c.page).url], checked, origin: `${PACKAGE_ID}:${FOLDER}/evidence/${c.page}.txt` };
}

const TIERS = ["consumer_free", "paid_personal", "business_team", "api_sdk"];
const TIER_ENUMS = ["trains_by_default", "opt_out_available", "zero_data_retention", "dpa_available", "eu_data_residency"];
const TIER_FREE = ["opt_out_method", "opt_out_url", "retention_days", "retention_note", "dpa_url"];
const FACT_FIELDS = ["trains_by_default", "opt_out_method", "opt_out_url", "opt_out_available_on", "retention_period", "retention_days", "zero_data_retention_offered", "business_plan_differs", "business_plan_note"];

/** DB-shaped rows per tool. Throws on anything unsourced. */
export function buildTools() {
  return TOOLS.map((t) => {
    const checked = t.checkedAt.slice(0, 10);
    const clauses = t.trains === null ? t.clauses : [t.facts.trains_by_default, t.facts.opt_out_method].filter(Boolean).map((c) => [c.page, c.quote[0]]);
    clauses.forEach(([p, q]) => assertQuoted(`${t.domain} card`, p, q));
    const shared = isKnownSharedDomain(t.domain);
    const status = computeVerdict(
      { trains_on_user_data: t.trains, opt_out_available: t.optOut, gdpr_mentioned: t.gdpr, data_retention: t.retention, relevant_clauses: clauses.map(([, q]) => q) },
      { sharedDomain: shared },
    );
    const card = {
      name: t.name, domain: t.domain, compliance_status: status, summary: t.summary, data_retention: t.retention,
      trains_on_user_data: t.trains, gdpr_mentioned: t.gdpr, opt_out_available: t.optOut,
      source_urls: JSON.stringify(t.pages.map((p) => page(p).url)),
      verified: 1, auto_published: 0, shared_domain: shared ? 1 : 0, sourced_from_archive: 0, manual_override: 1, last_checked_at: t.checkedAt,
    };

    const facts = Object.fromEntries(FACT_FIELDS.map((f) => [f, null]));
    Object.assign(facts, { trains_by_default: "unclear", opt_out_available_on: "unclear", zero_data_retention_offered: "unclear", business_plan_differs: "unclear" });
    const factEvidence = {};
    if (t.trains === null && t.facts) throw new Error(`${t.domain}: a "Policy unclear" card carries no structured facts`);
    for (const [f, c] of Object.entries(t.facts ?? {})) {
      if (!FACT_FIELDS.includes(f)) throw new Error(`${t.domain}: unknown fact ${f}`);
      facts[f] = c.value;
      factEvidence[f] = evidence(`${t.domain}.${f}`, c, checked);
    }
    if (t.trains === false) Object.assign(facts, { opt_out_method: "Not applicable (does not train by default)", opt_out_available_on: "not_applicable" });
    if (t.trains === true && !(facts.opt_out_method && facts.opt_out_available_on !== "unclear")) throw new Error(`${t.domain}: trains by default, so say how to opt out and on which plans`);
    const expected = { true: "yes", false: "no", null: "unclear" }[String(t.trains)];
    if (facts.trains_by_default !== expected) throw new Error(`${t.domain}: card and facts disagree on training`);
    Object.assign(facts, { source_url: page(t.pages[0]).url, last_verified_at: checked, evidence: JSON.stringify(factEvidence) });

    const tiers = Object.entries(t.tiers).map(([tier, claims]) => {
      if (!TIERS.includes(tier)) throw new Error(`${t.domain}: unknown tier ${tier}`);
      const row = { tier };
      for (const f of TIER_ENUMS) row[f] = "unclear";
      for (const f of TIER_FREE) row[f] = null;
      const ev = {};
      for (const [f, c] of Object.entries(claims)) {
        if (!(f in row) || f === "tier") throw new Error(`${t.domain}/${tier}: unknown field ${f}`);
        row[f] = c.value;
        ev[f] = evidence(`${t.domain}/${tier}.${f}`, c, checked);
      }
      return { ...row, source_url: Object.values(ev)[0].url[0], last_verified_at: checked, evidence: JSON.stringify(ev) };
    });
    return { card, facts, tiers };
  });
}

const q = (v) => (v === null ? "NULL" : typeof v === "boolean" ? String(Number(v)) : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`);
const cols = (o) => Object.keys(o).join(", ");
const vals = (o) => Object.values(o).map(q).join(", ");
const same = (o, alias) => Object.entries(o).map(([k, v]) => `${alias}.${k} IS ${q(v)}`).join(" AND ");
/** True only for the card this package wrote, while nobody has changed it since. */
const ours = (card, alias = "tools") => same(card, alias);

export function render(tools) {
  const list = tools.map((t) => q(t.card.domain)).join(", ");
  const tierCount = tools.reduce((n, t) => n + t.tiers.length, 0);
  const head = (what) => `-- ${what}
-- Generated by generate.mjs from sources.mjs. Do not edit by hand.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit approval. Elliot runs it by hand; agents never do.
`;

  const apply = `${head(`25 Dec 2026: add ${tools.length} developer AI vendors (${tierCount} tier rows).`)}-- NEEDS: backend/migrations/2026-11-30-add-tool-policy-facts.sql and 2026-12-24-add-tool-tier-facts.sql.
-- GUARD: every insert is skipped if the domain (or its www. form) is already in the catalogue, and facts are only
-- added to a card this package wrote. Existing rows are never changed. Safe to run twice.
-- AFTER: verify.sql. A FAIL there means a vendor was skipped. WAY BACK: rollback.sql.

SELECT 'before' AS snapshot, (SELECT COUNT(*) FROM tools) AS tools_count, (SELECT COUNT(*) FROM tools WHERE domain IN (${list})) AS already_present;

${tools
  .map(
    ({ card, facts, tiers }) => `-- ${card.domain}: ${card.compliance_status}
INSERT INTO tools (${cols(card)})
SELECT ${vals(card)}
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE lower(domain) IN (${q(card.domain)}, ${q(`www.${card.domain}`)}));
INSERT INTO tool_policy_facts (tool_id, ${cols(facts)})
SELECT id, ${vals(facts)}
FROM tools WHERE ${ours(card)}
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id);
${tiers
  .map(
    (r) => `INSERT INTO tool_tier_facts (tool_id, ${cols(r)})
SELECT id, ${vals(r)}
FROM tools WHERE ${ours(card)}
  AND NOT EXISTS (SELECT 1 FROM tool_tier_facts f WHERE f.tool_id = tools.id AND f.tier = ${q(r.tier)});`,
  )
  .join("\n")}
`,
  )
  .join("\n")}
SELECT 'after' AS snapshot, domain, compliance_status FROM tools WHERE domain IN (${list}) ORDER BY domain;
`;

  const check = (name, sql, want) => `SELECT '${name}' AS check_name, CASE WHEN (${sql}) = ${want} THEN 'ok' ELSE 'FAIL' END AS result;`;
  const unsourced = [...TIER_ENUMS.map((f) => [f, `f.${f} <> 'unclear'`]), ...TIER_FREE.map((f) => [f, `f.${f} IS NOT NULL`])]
    .map(([f, cond]) => `(${cond} AND (coalesce(json_extract(f.evidence, '$.${f}.quote'), '') = '' OR coalesce(json_extract(f.evidence, '$.${f}.url[0]'), '') NOT LIKE 'https://%'))`)
    .join("\n  OR ");
  const verify = `${head("Read-only. Run after apply.sql. Every result must be 'ok'.")}
${tools
  .flatMap(({ card, facts, tiers }) => [
    check(`${card.domain} card`, `SELECT COUNT(*) FROM tools t WHERE ${ours(card, "t")}`, 1),
    check(`${card.domain} facts`, `SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id WHERE t.domain = ${q(card.domain)} AND ${same(facts, "f")}`, 1),
    ...tiers.map((r) => check(`${card.domain} ${r.tier}`, `SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id WHERE t.domain = ${q(card.domain)} AND ${same(r, "f")}`, 1)),
  ])
  .join("\n")}
${check("one card per domain", `SELECT COUNT(*) FROM tools WHERE lower(domain) IN (${tools.flatMap((t) => [q(t.card.domain), q(`www.${t.card.domain}`)]).join(", ")})`, tools.length)}
${check("tier facts all sourced", `SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id WHERE t.domain IN (${list}) AND (${unsourced})`, 0)}
`;

  const rollback = `${head("Undoes apply.sql.")}-- Removes a vendor only while its card is exactly as apply.sql wrote it. A card that was there before, or that
-- has been rechecked or edited since, is left alone with its facts. Safe to run twice.
-- Child rows go first because D1 enforces foreign keys. The compliance_changelog rows removed are the ones the
-- insert trigger wrote for these new cards.

${tools
  .map(({ card }) => {
    const id = `(SELECT id FROM tools WHERE ${ours(card)})`;
    return `-- ${card.domain}
DELETE FROM tool_tier_facts WHERE tool_id = ${id};
DELETE FROM tool_policy_facts WHERE tool_id = ${id};
DELETE FROM compliance_changelog WHERE tool_id = ${id};
DELETE FROM tools WHERE ${ours(card)};
`;
  })
  .join("\n")}
SELECT COUNT(*) AS remaining FROM tools WHERE domain IN (${list});
`;

  const readme = `# New developer AI vendors, 25 December 2026

**HELD.** Nothing here has been run on any D1. Generated by \`generate.mjs\` from
\`sources.mjs\`; edit the source, not this file.

Adds ${tools.length} of the 20 vendors requested, with ${tierCount} tier rows. Left out:

${LEFT_OUT.map(([d, why]) => `- **${d}**: ${why}`).join("\n")}

| Tool | Verdict | Trains by default | Tiers | Main source |
|---|---|---|---|---|
${tools.map(({ card, facts, tiers }) => `| ${card.name} (${card.domain}) | \`${card.compliance_status}\` | ${facts.trains_by_default} | ${tiers.map((r) => `\`${r.tier}\``).join(", ")} | [page](${facts.source_url}) |`).join("\n")}

\`computeVerdict()\` in \`backend/src/rules.ts\` gives every verdict from the facts. The rules are not changed.

## Please check before approving

- **OpenRouter** is \`unrated\` because the answer depends on the model provider it routes to.
  OpenRouter itself says it does not train. Counting only its own conduct would give
  \`compliant\`, but some providers it sends prompts to may train.
- **Hugging Face** is \`unrated\` for the Hub as a whole. Only the Inference Providers docs rule
  out training, so only the \`api_sdk\` row says "no".
- **Replicate** is \`unrated\` because its terms never say whether it trains its own models on
  customer data.
- **Groq**: its agreement says the service is "not for consumer use", so there is no
  \`consumer_free\` row. Its Beta services are carved out of parts of the agreement.
- **Together AI**: turning on prompt storage lets it use prompts for "product improvements",
  which is separate from model training.
- **AssemblyAI** is \`not_compliant\` because Free accounts are trained on and cannot opt out. Paid
  accounts can. This follows the Windsurf card; rating the paid API instead would give
  \`compliant_with_caveats\`.
- **Black Forest Labs** is rated on its Playground terms, which have an opt-out. The API terms
  allow training and mention no opt-out, so rating the API alone could give \`not_compliant\`.
- **Voyage AI**: opting out needs a payment method on file, so a free account without one cannot.
- **Cartesia**: the opt-out covers "certain categories" of content; the terms do not list them.
- **fal** is \`unrated\`. The API terms rule out training, but the main terms allow AI development
  with anonymized or aggregated data that may derive from inputs.
- **Pinecone**, **Weights & Biases** and **Helicone** are \`unrated\`: they allow using customer data to
  "improve" the service and never say whether that means training.
- **LangChain**: the domain covers both LangSmith and the open-source libraries. Only LangSmith is
  rated.

"Unclear" or blank means it was not found on the pages read, not that the vendor lacks it.

## Quotes

Pages were read live on 25 December 2026 in Chromium. \`evidence/\` holds the paragraphs used, and
the generator matches every quote against them word for word.

${tools
  .map(({ card, facts, tiers }) => {
    const seen = new Map();
    for (const e of [facts, ...tiers].flatMap((r) => Object.values(JSON.parse(r.evidence)))) seen.set(e.quote, e.url[0]);
    return `- **${card.name}** card: ${card.summary}\n${[...seen].map(([quote, url]) => `  - "${quote}" ([page](${url}))`).join("\n")}`;
  })
  .join("\n")}

## To release (Elliot)

1. Run \`apply.sql\`, then \`verify.sql\`. Every result must say \`ok\`.
2. \`node scripts/refresh-site.mjs\`, without the deploy option. Expect ${tools.length} new tools.
3. Add the same facts to the structured facts source before running
   \`node scripts/build-policy-facts.mjs --write\`, and add each vendor to
   \`packages/core/src/registry/catalog-fingerprints.json\`. That registry must cover the catalogue
   exactly. Names are in \`research/2026-12-25-new-dev-ai-vendors.md\`.
4. Update any pinned catalogue counts in the front-end tests, then build, test and deploy.

To undo: \`rollback.sql\`.
`;
  return { "apply.sql": apply, "verify.sql": verify, "rollback.sql": rollback, "README.md": readme };
}

if (process.argv[1]?.endsWith("2026-12-25-new-dev-ai-vendors/generate.mjs")) {
  const stale = [];
  for (const [name, body] of Object.entries(render(buildTools()))) {
    const file = new URL(name, here);
    if (!process.argv.includes("--check")) writeFileSync(file, body);
    else if (readFileSync(file, "utf8") !== body) stale.push(name);
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run generate.mjs.`);
    process.exit(1);
  }
  console.log(`${TOOLS.length} vendors, every quote found word for word in evidence/.`);
}
