// "AI subprocessors page" on /stack/: AI-SUBPROCESSORS.md and the same list as
// an HTML snippet. Works entirely in the browser.
//
// People publish this on their own sites, so every value is treated as hostile:
// text is escaped for the format it goes into, and only https links get through.
import type { EvaluationData } from "./stackImport";
import { escapeXml } from "../vendorBadge.ts";
import { buildShareUrl } from "./stackShare.ts";
import { training } from "./stackCsv.ts";
import { NOT_ON_FILE, PLAN_NAMES, reportRows } from "./trustReport.ts";

const SITE = "https://getpolicypeek.com";
export const ATTRIBUTION = "Policy data from PolicyPeek (getpolicypeek.com)";
const TITLE = "AI Subprocessors";
const INTRO = "The AI vendors we use, and what each one's published policy says about training on customer data.";
const COLUMNS = ["Vendor", "Plan", "Verdict", "Trains by default", "Opt-out available", "DPA offered", "Official policy", "Last verified"];

export interface DisclosureInput {
  domains: readonly string[];
  plan: string;
  data: EvaluationData;
  labels: Record<string, string>;
  /** YYYY-MM-DD */
  created: string;
}

interface Part {
  text: string;
  href?: string;
}
type Cell = Part[];

/** No control, bidi or zero-width characters, and one line. */
export const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, "").trim();

/** https only, without a user name that could pass for the host. */
export function safeLink(raw: string | null | undefined): URL | null {
  try {
    const u = new URL(raw ?? "");
    return u.protocol === "https:" && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
}
export const day = (raw: string | null | undefined) => /^\d{4}-\d{2}-\d{2}/.exec(raw ?? "")?.[0] ?? NOT_ON_FILE;

function rows({ domains, plan, data, labels }: DisclosureInput): Cell[][] {
  const picked = new Set(domains);
  return (data.contexts[plan] ?? [])
    .filter((e) => picked.has(e.domain))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => {
      const [r] = reportRows([{ ...e, tier_verified: true }], labels);
      // As in the questionnaire CSV: a plan we didn't check never gets the consumer
      // answers as its own. A company-wide policy is the same on every plan.
      const checked = e.tier_verified || e.effective_status === "shared_domain_unverified";
      const fact = (text: string): Part => ({ text: checked ? text : "Not checked for this plan" });
      const optOut = checked && e.opt_out_available === "yes" ? safeLink(e.opt_out_url) : null;
      const dpa = safeLink(r.dpaUrl);
      const sources = [...new Map(e.source_urls.map(safeLink).filter((u): u is URL => u !== null).map((u) => [u.href, u])).values()];
      return [
        [{ text: `${e.name} (${e.domain})` }],
        [{ text: PLAN_NAMES[plan] ?? plan }],
        [{ text: checked ? r.verdict : `Not checked for this plan. Consumer verdict: ${r.verdict}` }],
        [fact(training(e.trains_by_default))],
        [{ ...fact(training(e.opt_out_available)), href: optOut?.href }],
        [{ text: r.dpa, href: dpa?.href }],
        sources.length ? sources.map((u) => ({ text: u.hostname, href: u.href })) : [{ text: NOT_ON_FILE }],
        [{ text: checked ? day(e.last_verified_at) : `${day(e.last_verified_at)} (consumer terms)` }],
      ];
    });
}

const notes = ({ data, created }: DisclosureInput) => [
  `Created ${day(created)} from PolicyPeek data last checked ${day(data.snapshot_date)}. Vendors change their policies, so check the linked policy for current terms.`,
  `"${NOT_ON_FILE}" means no sourced answer was found, not that the vendor has none. This is a summary of published policies, not legal advice.`,
];
const liveUrl = ({ domains, plan }: DisclosureInput) => {
  const share = buildShareUrl(SITE, [...domains]);
  return PLAN_NAMES[plan] ? `${share}&view=report&plan=${plan}` : share;
};

/** Escapes everything Markdown could act on. GitHub links bare addresses even when
 *  they are escaped, so a space breaks those up. No real vendor name has one. */
export const mdText = (s: unknown) =>
  clean(s)
    .replace(/:\/\//g, ": //")
    .replace(/www(?=\.)/gi, "$& ")
    .replace(/@/g, "@ ")
    .replace(/[\\`*_[\]<>&|~]/g, "\\$&");
export const mdHref = (u: string) => u.replace(/[()<>[\]|\\`*\s]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
const mdPart = (p: Part) => (p.href ? `[${mdText(p.text)}](${mdHref(p.href)})` : mdText(p.text));

export function disclosureMarkdown(input: DisclosureInput): string {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [
    `# ${TITLE}`,
    "",
    INTRO,
    "",
    line(COLUMNS),
    line(COLUMNS.map(() => "---")),
    ...rows(input).map((r) => line(r.map((c) => c.map(mdPart).join(", ")))),
    "",
    ...notes(input).flatMap((n) => [n, ""]),
    `<sub>[${ATTRIBUTION}](${mdHref(liveUrl(input))})</sub>`,
    "",
  ].join("\n");
}

const htmlPart = (p: Part) => (p.href ? `<a href="${escapeXml(p.href)}" rel="noopener">${escapeXml(clean(p.text))}</a>` : escapeXml(clean(p.text)));

/** No script, styles or classes to clash with: it takes on the look of the page it is pasted into. */
export function disclosureHtml(input: DisclosureInput): string {
  return [
    `<section aria-label="${TITLE}">`,
    `  <h2>${TITLE}</h2>`,
    `  <p>${escapeXml(INTRO)}</p>`,
    `  <div style="overflow-x:auto">`,
    `  <table>`,
    `    <thead>`,
    `      <tr>${COLUMNS.map((c) => `<th scope="col">${c}</th>`).join("")}</tr>`,
    `    </thead>`,
    `    <tbody>`,
    ...rows(input).map((r) => `      <tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c.map(htmlPart).join(", ")}</th>` : `<td>${c.map(htmlPart).join(", ")}</td>`)).join("")}</tr>`),
    `    </tbody>`,
    `  </table>`,
    `  </div>`,
    ...notes(input).map((n) => `  <p>${escapeXml(n)}</p>`),
    `  <p><small><a href="${escapeXml(liveUrl(input))}" rel="noopener">${ATTRIBUTION}</a></small></p>`,
    `</section>`,
    "",
  ].join("\n");
}
