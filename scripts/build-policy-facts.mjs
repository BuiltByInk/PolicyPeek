// Builds the PROPOSED structured policy facts (Phase 1, 30 Nov 2026) from
// data-updates/2026-11-30-structured-facts/facts.source.mjs and checks every
// quote word for word against stored vendor text. Never writes D1.
//
//   node scripts/build-policy-facts.mjs             # check only, print a summary
//   node scripts/build-policy-facts.mjs --write     # also write the CSV, apply.sql
//                                                   # and policy_facts into tools.json
//   node scripts/build-policy-facts.mjs --verify-d1 # re-check d1-evidence.json against
//                                                   # policypeek-db (wrangler, SELECT only)
//
// Exits non-zero if any quote can't be found, so a typo can't become a "fact".

import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fold, findInQuotedSpan, day, FACT_FIELDS, TRAINS, AVAILABLE_ON, YNU } from "./policy-facts-lib.mjs";
import { escapeNonAscii } from "./tools-json-rows.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(REPO, "data-updates/2026-11-30-structured-facts");
const TOOLS_PATH = join(REPO, "frontend/data/tools.json");
const EVIDENCE_PATH = join(REPO, "frontend/data/policy-facts-evidence.json");

export async function loadInputs() {
  const tools = JSON.parse(readFileSync(TOOLS_PATH, "utf8"));
  const { SPEC } = await import(pathToFileURL(join(DIR, "facts.source.mjs")).href);
  const d1 = JSON.parse(readFileSync(join(DIR, "d1-evidence.json"), "utf8")).rows;
  const web = JSON.parse(readFileSync(join(DIR, "web-evidence.json"), "utf8")).rows;
  const qaJson = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e",
    `const m = await import(${JSON.stringify(pathToFileURL(join(REPO, "frontend/src/qa.ts")).href)}); console.log(JSON.stringify(m.PUBLISHED_QA));`], { encoding: "utf8" });
  return { tools, SPEC, d1, web, qa: JSON.parse(qaJson) };
}

const UNCLEAR_STATUS = {
  unrated: "Card is unrated: the policy doesn't say clearly whether it trains on user data",
  shared_domain_unverified: "Card's only policy is company-wide (shared domain), not verified for this product",
  not_ai_tool: "Not an AI tool, so the training questions don't apply",
};

function qaQuotes(qa, domain) {
  const e = qa.find((q) => q.domain === domain);
  if (!e) return [];
  const all = [
    ...e.plans.flatMap((p) => [p.training, p.retention]),
    ...e.dataUsed, ...e.retention, ...e.optOutSteps, ...e.optOutCaveats, ...e.gdpr,
  ].filter((q) => q && q.src !== "catalog");
  return all.map((q) => { const s = e.sources.find((x) => x.id === q.src); return { text: q.text, url: s.url, checked: s.fetched }; });
}

/** Find a quote in stored vendor text: /questions/ snapshot, D1 raw text or recorded web fetch, whichever was read most
 *  recently (that order on a tie), else the catalog summary quote.
 *  D1 and web rows only count for URLs the card still cites (a re-check can move a card to new pages). */
export function locate(quote, tool, ctx, pin) {
  const n = fold(quote);
  const hits = [];
  const add = (text, hit) => {
    const i = fold(text).indexOf(n);
    if (i >= 0) hits.push({ quote: text.slice(i, i + quote.length), ...hit });
  };
  for (const q of qaQuotes(ctx.qa, tool.domain)) add(q.text, { url: [q.url], checked: q.checked, origin: "qa-snapshot" });
  for (const r of ctx.d1.filter((x) => x.domain === tool.domain && tool.source_urls.includes(x.url))) {
    for (const s of r.sentences) add(s, { url: [r.url], checked: r.fetched, origin: `d1-raw:pending_checks#${r.id}` });
  }
  for (const r of (ctx.web ?? []).filter((x) => x.domain === tool.domain && x.url.every((u) => tool.source_urls.includes(u)))) {
    for (const s of r.sentences) add(s, { url: [...r.url], checked: r.checked, origin: r.origin });
  }
  if (hits.length) return hits.reduce((best, h) => (h.checked > best.checked ? h : best));
  const i = findInQuotedSpan(tool.summary, quote);
  if (i >= 0) {
    const url = pin != null ? [tool.source_urls[pin]] : tool.source_urls.filter((u) => /^https:\/\//.test(u));
    if (pin != null && !url[0]) throw new Error(`${tool.domain}: source_urls[${pin}] missing`);
    return { quote: tool.summary.slice(i, i + quote.length), url, checked: day(tool.last_checked_at), origin: "catalog-summary-quote" };
  }
  return null;
}

const catalogFact = (tool, what) => ({ quote: null, url: tool.source_urls.filter((u) => /^https:\/\//.test(u)), checked: day(tool.last_checked_at), origin: `catalog-fact:${what}` });

/** One tool -> { facts, evidence, unclear: [{field, reason}], notes, errors } */
export function buildOne(tool, spec, ctx) {
  const errors = [];
  const unclear = [];
  const evidence = {};
  const f = Object.fromEntries(FACT_FIELDS.map((k) => [k, null]));
  const pinOf = (arr) => (arr && typeof arr[arr.length - 1] === "object" && arr[arr.length - 1] !== null ? arr[arr.length - 1].u : spec.u);
  const need = (field, quote, pin) => {
    const hit = locate(quote, tool, ctx, pin);
    if (!hit) errors.push(`${tool.domain}.${field}: quote not found in stored vendor text: "${quote.slice(0, 80)}"`);
    else evidence[field] = hit;
    return Boolean(hit);
  };

  const statusReason = UNCLEAR_STATUS[tool.compliance_status];
  if (statusReason) {
    for (const k of ["trains_by_default", "opt_out_available_on", "zero_data_retention_offered", "business_plan_differs"]) f[k] = "unclear";
    unclear.push({ field: "all", reason: statusReason });
    if (Object.keys(spec).some((k) => k !== "n")) errors.push(`${tool.domain}: spec gives facts for a ${tool.compliance_status} card`);
  } else {
    // trains_by_default mirrors the published, reviewed badge facts.
    const yes = tool.compliance_status === "compliant_with_caveats" || tool.compliance_status === "not_compliant";
    if (tool.compliance_status === "compliant" && tool.trains_on_user_data !== false) errors.push(`${tool.domain}: compliant card without trains_on_user_data=false`);
    f.trains_by_default = yes ? "yes" : "no";
    if (spec.t) need("trains_by_default", spec.t, spec.u);
    else { evidence.trains_by_default = catalogFact(tool, `compliance_status=${tool.compliance_status}`); unclear.push({ field: "trains_by_default_quote", reason: "Badge sets the value; no stored vendor sentence states it directly" }); }

    // Opt-out
    if (!yes) {
      f.opt_out_method = "Not applicable (does not train by default)";
      f.opt_out_available_on = "not_applicable";
    } else if (tool.opt_out_available === false && !spec.m) {
      f.opt_out_method = "None found";
      f.opt_out_available_on = "none";
      evidence.opt_out_method = catalogFact(tool, "opt_out_available=false");
      evidence.opt_out_available_on = evidence.opt_out_method;
    } else {
      if (spec.m && need("opt_out_method", spec.m[1], pinOf(spec.m))) {
        f.opt_out_method = spec.m[0];
        const u = evidence.opt_out_method.url;
        const last = spec.m[spec.m.length - 1];
        if (last && typeof last === "object" && "url" in last) {
          // Explicit opt_out_url (null = the opt-out is an in-app setting, no page to link).
          // A link that isn't a cited page must be in the vendor's own opt-out wording (Replit's settings page).
          if (last.url !== null && !tool.source_urls.includes(last.url) && !spec.m[1].includes(`(${last.url})`)) errors.push(`${tool.domain}.opt_out_url: not cited on the card`);
          f.opt_out_url = last.url;
        } else {
          f.opt_out_url = u.length === 1 ? u[0] : null;
          if (u.length !== 1) unclear.push({ field: "opt_out_url", reason: "Card cites several pages and the stored quote isn't pinned to one" });
        }
      } else if (!spec.m) unclear.push({ field: "opt_out_method", reason: "No stored vendor sentence says how to opt out" });
      // A quoted plan scope (spec.a) is more specific than the card's opt_out_available=false, which is
      // the rated plan only (e.g. Windsurf: rated on Free, opt-out on paid plans).
      if (spec.a && tool.opt_out_available === false && !["paid", "business"].includes(spec.a[0])) errors.push(`${tool.domain}: card has no opt-out on the rated plan but spec.a says "${spec.a[0]}"`);
      if (spec.a && need("opt_out_available_on", spec.a[1], pinOf(spec.a))) f.opt_out_available_on = spec.a[0];
      else if (tool.opt_out_available === false) { f.opt_out_available_on = "none"; evidence.opt_out_available_on = catalogFact(tool, "opt_out_available=false"); }
      else { f.opt_out_available_on = "unclear"; unclear.push({ field: "opt_out_available_on", reason: "Stored quotes don't name the plans the opt-out covers" }); }
    }

    // Retention
    if (spec.r && need("retention_period", spec.r[2], pinOf(spec.r))) { f.retention_period = spec.r[0]; f.retention_days = spec.r[1]; }
    else if (!spec.r) unclear.push({ field: "retention_period", reason: "No fixed period stated in stored quotes" });

    // ZDR
    if (spec.z && need("zero_data_retention_offered", spec.z[1], pinOf(spec.z))) f.zero_data_retention_offered = spec.z[0];
    else { f.zero_data_retention_offered = "unclear"; if (!spec.z) unclear.push({ field: "zero_data_retention_offered", reason: "Not stated (or only hedged, e.g. 'wherever possible')" }); }

    // Business plan
    if (spec.b && need("business_plan_differs", spec.b[2], pinOf(spec.b))) { f.business_plan_differs = spec.b[0]; f.business_plan_note = spec.b[1]; }
    else { f.business_plan_differs = "unclear"; if (!spec.b) unclear.push({ field: "business_plan_differs", reason: "Stored quotes don't compare plans" }); }
  }

  // Row source + date: the page behind trains_by_default, else the card's first source.
  f.source_url = spec.s ?? evidence.trains_by_default?.url?.[0] ?? tool.source_urls.find((u) => /^https:\/\//.test(u)) ?? null;
  if (spec.s && !tool.source_urls.includes(spec.s)) errors.push(`${tool.domain}: spec.s is not cited on the card`);
  const dates = Object.values(evidence).map((e) => e.checked).filter(Boolean);
  f.last_verified_at = dates.length ? dates.sort()[0] : day(tool.last_checked_at);

  if (!TRAINS.includes(f.trains_by_default)) errors.push(`${tool.domain}: trains_by_default`);
  if (!AVAILABLE_ON.includes(f.opt_out_available_on ?? "unclear")) errors.push(`${tool.domain}: opt_out_available_on`);
  f.opt_out_available_on ??= "unclear";
  if (!YNU.includes(f.zero_data_retention_offered) || !YNU.includes(f.business_plan_differs)) errors.push(`${tool.domain}: y/n/u field`);
  if (!f.source_url || !/^https:\/\//.test(f.source_url)) errors.push(`${tool.domain}: no https source_url`);
  if (!f.last_verified_at) errors.push(`${tool.domain}: no last_verified_at`);
  for (const [k, e] of Object.entries(evidence)) if (!e.url.length || !e.url.every((u) => tool.source_urls.includes(u))) errors.push(`${tool.domain}.${k}: evidence URL not cited on the card`);

  return { facts: { ...f, evidence }, unclear, notes: spec.n ?? "", errors };
}

export function buildAll(ctx) {
  const missing = ctx.tools.filter((t) => !(t.domain in ctx.SPEC)).map((t) => t.domain);
  const extra = Object.keys(ctx.SPEC).filter((d) => !ctx.tools.some((t) => t.domain === d));
  const out = ctx.tools.map((t) => ({ tool: t, ...buildOne(t, ctx.SPEC[t.domain] ?? {}, ctx) }));
  const errors = [...missing.map((d) => `${d}: no spec entry`), ...extra.map((d) => `${d}: spec entry for a tool not in tools.json`), ...out.flatMap((o) => o.errors)];
  return { rows: out, errors };
}

export const withoutEvidence = ({ evidence, ...f }) => f;
export const evidenceByDomain = (rows) => Object.fromEntries(rows.map((r) => [r.tool.domain, r.facts.evidence]));

const csvCell = (v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const ev = (r, k) => r.facts.evidence[k];
const evUrl = (r, k) => (ev(r, k)?.url ?? []).join(" ");
export const CSV_COLUMNS = ["domain", "name", "compliance_status", "trains_by_default", "trains_by_default_quote", "trains_by_default_quote_url", "opt_out_method", "opt_out_url", "opt_out_quote", "opt_out_available_on", "opt_out_available_on_quote", "retention_period", "retention_days", "retention_quote", "retention_quote_url", "zero_data_retention_offered", "zdr_quote", "zdr_quote_url", "business_plan_differs", "business_plan_note", "business_plan_quote", "business_plan_quote_url", "source_url", "last_verified_at", "evidence_origins", "unclear_reasons", "notes"];

export function toCsv(rows) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    const f = r.facts;
    const origins = [...new Set(Object.values(f.evidence).map((e) => e.origin))].join("; ");
    lines.push([
      r.tool.domain, r.tool.name, r.tool.compliance_status,
      f.trains_by_default, ev(r, "trains_by_default")?.quote, evUrl(r, "trains_by_default"),
      f.opt_out_method, f.opt_out_url, ev(r, "opt_out_method")?.quote,
      f.opt_out_available_on, ev(r, "opt_out_available_on")?.quote,
      f.retention_period, f.retention_days, ev(r, "retention_period")?.quote, evUrl(r, "retention_period"),
      f.zero_data_retention_offered, ev(r, "zero_data_retention_offered")?.quote, evUrl(r, "zero_data_retention_offered"),
      f.business_plan_differs, f.business_plan_note, ev(r, "business_plan_differs")?.quote, evUrl(r, "business_plan_differs"),
      f.source_url, f.last_verified_at, origins,
      r.unclear.map((u) => `${u.field}: ${u.reason}`).join(" | "), r.notes,
    ].map(csvCell).join(","));
  }
  return lines.join("\n") + "\n";
}

const sq = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
export /** Cards with no facts row in live D1 on 27 Dec 2026, so apply.sql would insert theirs, not update it. */
const NEW_ROWS = ["apollo.io", "asana.com", "raycast.com", "read.ai", "recraft.ai", "retool.com", "spellbook.com", "tealhq.com", "wordtune.com"];

/** Removes only the rows apply.sql adds to live D1, and only while they are still exactly as it wrote them. */
function toRollbackSql(rows) {
  const stmts = rows.filter((r) => NEW_ROWS.includes(r.tool.domain)).map((r) => `DELETE FROM tool_policy_facts
WHERE tool_id = (SELECT id FROM tools WHERE domain = ${sq(r.tool.domain)})
  AND ${FACT_FIELDS.map((k) => `${k} IS ${sq(r.facts[k])}`).join(" AND ")}
  AND evidence = ${sq(JSON.stringify(r.facts.evidence))};`);
  return `-- Rollback for apply.sql in this folder. Generated by scripts/build-policy-facts.mjs.
-- Deletes the ${stmts.length} rows apply.sql adds to live D1, each only if nothing has changed it since. Safe to run twice.
-- The other cards already had a row (as of 27 Dec 2026) with the same fact values. apply.sql can still
-- refresh their evidence JSON, and this file can't put that back: use D1 Time Travel for it.

${stmts.join("\n\n")}
`;
}

function toApplySql(rows) {
  const head = `-- PROPOSED, NOT RUN. Structured policy facts for ${rows.length} tools (30 Nov 2026).
-- Generated by scripts/build-policy-facts.mjs from facts.source.mjs; every quote
-- was checked word for word against stored vendor text before this was written.
-- Order at deploy time (Elliot's explicit OK needed for each remote step):
--   1. backend/migrations/2026-11-30-add-tool-policy-facts.sql
--   2. this file
--   3. verify.sql
--   4. scripts/refresh-site.mjs (regenerates tools.json, now with policy_facts)
-- Rollback: rollback.sql in this folder. Never empty or drop the table: it holds live facts.
-- Each statement is keyed on tools.domain and is safe to run twice (upsert).
`;
  const stmts = rows.map((r) => {
    const f = r.facts;
    const cols = [...FACT_FIELDS, "evidence"];
    const vals = [...FACT_FIELDS.map((k) => sq(f[k])), sq(JSON.stringify(f.evidence))];
    return `INSERT INTO tool_policy_facts (tool_id, ${cols.join(", ")})
SELECT id, ${vals.join(", ")} FROM tools WHERE domain = ${sq(r.tool.domain)}
ON CONFLICT(tool_id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(", ")}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');`;
  });
  return head + "\n" + stmts.join("\n\n") + "\n";
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const ctx = await loadInputs();
  if (args.has("--verify-d1")) {
    let bad = 0;
    for (const r of ctx.d1) {
      const raw = JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "policypeek-db", "--remote", "--json", "--command", `SELECT raw_fetch FROM pending_checks WHERE id = ${Number(r.id)};`], { cwd: join(REPO, "backend"), encoding: "utf8", maxBuffer: 20_000_000 }))[0].results[0]?.raw_fetch ?? "";
      const flat = raw.replace(/\s+/g, " ");
      for (const s of r.sentences) if (!flat.includes(s)) { bad++; console.error(`NOT FOUND #${r.id} ${r.domain}: ${s.slice(0, 80)}`); }
    }
    console.log(bad ? `${bad} sentence(s) not found` : "All d1-evidence.json sentences found in policypeek-db (read-only check).");
    process.exit(bad ? 1 : 0);
  }
  const { rows, errors } = buildAll(ctx);
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  const count = (k, v) => rows.filter((r) => r.facts[k] === v).length;
  console.log(`${rows.length} tools. trains_by_default yes/no/unclear: ${count("trains_by_default", "yes")}/${count("trains_by_default", "no")}/${count("trains_by_default", "unclear")}. ZDR yes: ${count("zero_data_retention_offered", "yes")}. Business plan differs yes: ${count("business_plan_differs", "yes")}. Retention with days: ${rows.filter((r) => r.facts.retention_days != null).length}.`);
  if (args.has("--write")) {
    writeFileSync(join(DIR, "proposed-policy-facts.csv"), toCsv(rows));
    writeFileSync(join(DIR, "apply.sql"), toApplySql(rows));
    writeFileSync(join(DIR, "rollback.sql"), toRollbackSql(rows));
    const tools = ctx.tools.map((t) => ({ ...t, policy_facts: withoutEvidence(rows.find((r) => r.tool.domain === t.domain).facts) }));
    writeFileSync(TOOLS_PATH, escapeNonAscii(JSON.stringify(tools, null, 2)) + "\n");
    writeFileSync(EVIDENCE_PATH, escapeNonAscii(JSON.stringify(evidenceByDomain(rows), null, 2)) + "\n");
    console.log("Wrote proposed-policy-facts.csv, apply.sql, rollback.sql, policy_facts into frontend/data/tools.json and frontend/data/policy-facts-evidence.json. D1 not touched.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
