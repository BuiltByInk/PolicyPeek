// Pure catalog-count helpers. No filesystem access, so Astro can prerender
// pages that import this module. The Node wrapper (catalog-counts.mjs) reads
// tools.json for the Vite plugin and tests.
//
// Single source of truth (10 Dec 2026): every count, list, table and date a
// page, guide, llms.txt or meta description shows about the catalogue comes
// from tokensFrom(tools.json). Nothing in src/ should type a catalogue figure.
import { toolUrl } from "../src/toolPaths.mjs";

const STATUSES = ["compliant", "compliant_with_caveats", "not_compliant", "unrated", "shared_domain_unverified", "not_ai_tool"];

// Badge labels, same strings as VERDICTS in src/verdicts.ts (kept here because
// this module must load in plain Node; tests/catalog-tokens.test.mjs checks the
// two agree).
export const BADGE_LABEL = {
  compliant: "Doesn't train on your data",
  compliant_with_caveats: "Trains by default, you can opt out",
  not_compliant: "Trains on your data, no opt-out",
  unrated: "Policy unclear",
  shared_domain_unverified: "Company-wide policy",
  not_ai_tool: "Not an AI tool",
};

const validDate = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
/** "2 December 2026" (UTC). */
export const longDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Latest last_checked_at among `tools`, as a Date, or null. */
export function latestChecked(tools) {
  const ds = tools.map((t) => validDate(t.last_checked_at)).filter(Boolean).sort((a, b) => a - b);
  return ds.at(-1) ?? null;
}

const byName = (a, b) => a.name.localeCompare(b.name, "en");
const listNames = (names) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cell = (s) => String(s ?? "").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
const clampWords = (s, max) => {
  const t = cell(s);
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/[\s,;:.]+\S*$/, "") + "…";
};
const firstHttp = (urls) => (urls ?? []).find((u) => /^https?:\/\//.test(u)) ?? null;

/** Markdown table of every tool with `status`: name (linked to its card),
 *  badge, PolicyPeek's stored summary, source, last checked. Built from the
 *  catalogue, so a verdict change in tools.json moves the row by itself. */
export function statusTable(tools, status) {
  const rows = tools.filter((t) => t.compliance_status === status).sort(byName);
  const head = "| Tool | PolicyPeek verdict | What the policy says (PolicyPeek summary) | Source | Last checked |\n|---|---|---|---|---|";
  return [head, ...rows.map((t) => {
    const src = firstHttp(t.source_urls);
    const d = validDate(t.last_checked_at);
    return `| [${cell(t.name)}](${toolUrl(t.domain)}) | **${BADGE_LABEL[status]}** | ${clampWords(t.summary, 260) || "See the tool page."} | ${src ? `[policy](${src})` : "Not recorded"} | ${d ? d.toISOString().slice(0, 10) : "Not recorded"} |`;
  })].join("\n");
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The same table as statusTable(), as HTML, for the guide page Astro compiles
 *  from the Markdown before tokens are filled (see astro.config.mjs). */
export function statusTableHtml(tools, status) {
  const rows = tools.filter((t) => t.compliance_status === status).sort(byName);
  const body = rows.map((t) => {
    const src = firstHttp(t.source_urls);
    const d = validDate(t.last_checked_at);
    const summary = clampWords(t.summary, 260).replace(/\\\|/g, "|") || "See the tool page.";
    return `<tr>\n<td><a href="${esc(toolUrl(t.domain))}">${esc(t.name)}</a></td>\n<td><strong>${esc(BADGE_LABEL[status])}</strong></td>\n<td>${esc(summary)}</td>\n<td>${src ? `<a href="${esc(src)}">policy</a>` : "Not recorded"}</td>\n<td>${d ? d.toISOString().slice(0, 10) : "Not recorded"}</td>\n</tr>`;
  }).join("\n");
  return `<table>\n<thead>\n<tr>\n<th>Tool</th>\n<th>PolicyPeek verdict</th>\n<th>What the policy says (PolicyPeek summary)</th>\n<th>Source</th>\n<th>Last checked</th>\n</tr>\n</thead>\n<tbody>\n${body}\n</tbody>\n</table>`;
}

export function tokensFrom(tools) {
  const countByStatus = (s) => tools.filter((t) => t.compliance_status === s).length;
  const rated = tools.filter((t) => t.compliance_status !== "not_ai_tool");
  const latest = latestChecked(tools);
  const out = {
    TOOL_COUNT: String(tools.length),
    RATED_COUNT: String(rated.length),
    // "Train by default" = the two badges where the policy allows training unless you act.
    TRAINS_BY_DEFAULT_COUNT: String(countByStatus("compliant_with_caveats") + countByStatus("not_compliant")),
    LATEST_CHECKED: latest ? longDate(latest) : "",
    LATEST_CHECKED_ISO: latest ? latest.toISOString().slice(0, 10) : "",
  };
  for (const s of STATUSES) {
    const of = tools.filter((t) => t.compliance_status === s);
    const l = latestChecked(of);
    out[`COUNT_${s}`] = String(countByStatus(s));
    out[`LIST_${s}`] = listNames([...of].sort(byName).map((t) => t.name));
    out[`LATEST_CHECKED_${s}`] = l ? longDate(l) : "";
    out[`LATEST_CHECKED_ISO_${s}`] = l ? l.toISOString().slice(0, 10) : "";
    out[`TABLE_${s}`] = statusTable(tools, s);
  }
  return out;
}

export const applyCountsWith = (tokens, s) =>
  s.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (all, key) => tokens[key] ?? all);

// Marketing wording (20 Nov 2026), matching llms.txt: "68 AI tools rated, plus
// 1 checked site that isn't an AI tool (69 in total)". Every number comes from
// tokensFrom(); the "plus …" part is left out when there are no such sites.
export function totalPhrase(tokens) {
  const rated = Number(tokens.RATED_COUNT), notAi = Number(tokens.COUNT_not_ai_tool), total = Number(tokens.TOOL_COUNT);
  const head = `${rated} AI tool${rated === 1 ? "" : "s"} rated`;
  if (!notAi) return head;
  return `${head}, plus ${notAi} checked site${notAi === 1 ? " that isn't an AI tool" : "s that aren't AI tools"} (${total} in total)`;
}

/** One line that makes the arithmetic obvious to a parser (llms.txt, /data/):
 *  "72 AI tools rated (43 train by default: 29 with opt-out, 14 with no opt-out;
 *  18 don't train; 8 policy unclear; 3 company-wide policy)." */
export function breakdownPhrase(tokens) {
  const c = (s) => Number(tokens[`COUNT_${s}`]);
  return `${tokens.RATED_COUNT} AI tools rated (${tokens.TRAINS_BY_DEFAULT_COUNT} train by default: ${c("compliant_with_caveats")} with opt-out, ${c("not_compliant")} with no opt-out; ${c("compliant")} don't train; ${c("unrated")} policy unclear; ${c("shared_domain_unverified")} company-wide policy).`;
}

/** "1 additional checked site (hancocyber.com) is excluded from the dataset as
 *  a non-AI tool (73 entries total)." or "" when there are none. */
export function excludedPhrase(tools) {
  const out = tools.filter((t) => t.compliance_status === "not_ai_tool").map((t) => t.domain).sort();
  if (!out.length) return "";
  const n = out.length;
  return `${n} additional checked site${n === 1 ? "" : "s"} (${listNames(out)}) ${n === 1 ? "is" : "are"} excluded from the dataset as ${n === 1 ? "a non-AI tool" : "non-AI tools"} (${tools.length} entries total).`;
}
