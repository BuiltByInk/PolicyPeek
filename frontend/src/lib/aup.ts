// "AI acceptable use policy" on /stack/#aup: AI-ACCEPTABLE-USE-POLICY.md and the
// same policy as a print-ready HTML file. Works entirely in the browser.
//
// The visitor's own input and the vendor data are both treated as hostile. The
// policy is built once as plain data, then each format escapes every value.
import type { EvaluationData } from "./stackImport";
import { escapeXml } from "../vendorBadge.ts";
import { ATTRIBUTION, clean, day, mdHref, mdText, safeLink } from "./subprocessors.ts";
import { PLAN_NAMES } from "./trustReport.ts";

const SITE = "https://getpolicypeek.com";
export const AUP_MD_FILE = "AI-ACCEPTABLE-USE-POLICY.md";
export const AUP_HTML_FILE = "AI-ACCEPTABLE-USE-POLICY.html";
export const DEFAULT_COMPANY = "[Your Company]";
export const DEFAULT_CONTACT = "[Security contact email]";
const TITLE = "AI Acceptable Use Policy";
export const DISCLAIMER =
  "Operational template based on PolicyPeek's verified vendor policy facts — have legal counsel review before adopting as formal policy.";

export interface AupInput {
  domains: readonly string[];
  plan: string;
  data: EvaluationData;
  /** YYYY-MM-DD */
  created: string;
  company?: string;
  email?: string;
  /** Geist as base64 WOFF2, so the HTML file needs no network. */
  font?: string | null;
}

export type AupGroup = "approved" | "opt_out" | "restricted" | "pending";
type Evaluation = EvaluationData["contexts"][string][number];

/** A plan we didn't check separately is always pending, whatever the consumer verdict is. */
export function aupGroup(e: Pick<Evaluation, "effective_status" | "tier_verified"> | undefined): AupGroup {
  if (!e?.tier_verified) return "pending";
  if (e.effective_status === "compliant") return "approved";
  if (e.effective_status === "compliant_with_caveats") return "opt_out";
  if (e.effective_status === "not_compliant") return "restricted";
  return "pending";
}

const EMAIL = String.raw`[A-Za-z0-9](?:[A-Za-z0-9._+-]{0,62}[A-Za-z0-9])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}`;
const ONE_EMAIL = new RegExp(`^${EMAIL}$`);

/** The address, or null when it isn't a plain one. Anything else never reaches the policy. */
export function aupEmail(raw: string | undefined): string | null {
  const s = (raw ?? "").trim();
  return s.length <= 254 && ONE_EMAIL.test(s) ? s : null;
}
const companyName = (raw: string | undefined) => [...clean((raw ?? "").slice(0, 1000))].slice(0, 100).join("") || DEFAULT_COMPANY;

interface Part {
  text: string;
  href?: string;
  bold?: boolean;
  /** An exact value, such as an address, that must survive copying. */
  code?: boolean;
}
type Inline = (string | Part)[];
type Block =
  | { type: "h2"; text: string } // our own words, never input
  | { type: "p"; body: Inline }
  | { type: "ul" | "ol"; items: Inline[] }
  | { type: "table"; head: string[]; rows: Inline[][] };

const link = (text: string, href: string): Part => ({ text, href });

/** Keeps the email addresses in an opt-out method exact. */
const method = (text: string): Inline =>
  clean(text)
    .split(new RegExp(`(${EMAIL})`))
    .filter(Boolean)
    .map((s) => (ONE_EMAIL.test(s) ? { text: s, code: true } : s));

function policyLinks(e: Evaluation | undefined): Inline {
  const urls = new Map((e?.source_urls ?? []).map(safeLink).flatMap((u) => (u ? [[u.href, u]] : [])));
  if (!urls.size) return ["Not on file"];
  return [...urls.values()].flatMap((u, i) => [...(i ? [", "] : []), link(u.hostname.replace(/^www\./, ""), u.href)]);
}

function optOut(e: Evaluation): Inline {
  const url = safeLink(e.opt_out_url);
  const how: Inline = e.opt_out_method ? method(e.opt_out_method) : [];
  if (url) return [...how, ...(how.length ? [". "] : []), link("Opt-out page", url.href)];
  if (how.length) return how;
  return ["No opt-out steps on file. Ask the vendor, and don't use it for work data until the opt-out is confirmed"];
}

function pendingReason(e: Evaluation | undefined, plan: string): string {
  if (!e) return "No policy data on file";
  if (e.effective_status === "shared_domain_unverified") return "Only a company-wide policy was found, not one for this product";
  if (!e.tier_verified) return `The ${plan} terms have not been checked separately`;
  return "The published policy doesn't clearly say whether customer data is used for training";
}

function blocks(input: AupInput): Block[] {
  const { domains, data, created } = input;
  const plan = PLAN_NAMES[input.plan] ?? "chosen";
  const company = companyName(input.company);
  const email = aupEmail(input.email);
  const contact: Part = email ? link(email, `mailto:${email}`) : { text: DEFAULT_CONTACT };

  const byDomain = new Map((data.contexts[input.plan] ?? []).map((e) => [e.domain, e]));
  const tools = [...new Set(domains)]
    .map((domain) => ({ domain, e: byDomain.get(domain) }))
    .sort((a, b) => (a.e?.name ?? a.domain).localeCompare(b.e?.name ?? b.domain));

  const group = (id: AupGroup, column: string, detail: (e: Evaluation | undefined) => Inline): Block => {
    const rows = tools
      .filter((t) => aupGroup(t.e) === id)
      .map(({ domain, e }): Inline[] => [
        [{ text: e?.name ?? domain, bold: true }, ` (${domain})`],
        detail(e),
        policyLinks(e),
        // For an unchecked plan the date on file is for the consumer terms, so it isn't shown.
        [e?.tier_verified || e?.effective_status === "shared_domain_unverified" ? day(e.last_verified_at) : "Not checked for this plan"],
      ]);
    return rows.length ? { type: "table", head: ["Tool", column, "Vendor policy", "Last checked"], rows } : { type: "p", body: ["No tools in this group."] };
  };

  return [
    { type: "p", body: [{ text: "Company:", bold: true }, " ", company] },
    { type: "p", body: [{ text: "Security / IT contact:", bold: true }, " ", contact] },
    { type: "p", body: [{ text: "Plan these rules apply to:", bold: true }, ` ${plan}`] },
    { type: "p", body: [{ text: "Created:", bold: true }, ` ${day(created)}, from PolicyPeek data last checked ${day(data.snapshot_date)}`] },

    { type: "h2", text: "1. Purpose and Scope" },
    { type: "p", body: [`This policy says which AI tools may be used for work at ${company}, and what data may go into them. It applies to everyone who works for or on behalf of ${company}.`] },
    {
      type: "ul",
      items: [
        [`Each tool is grouped by its ${plan} terms. The rules don't cover other plans or personal accounts of the same tool.`],
        ["The groups answer one question: does the vendor's published policy say it trains AI on customer data? They don't assess security, retention or contracts."],
        ["A tool that isn't listed here is not approved. Request it first (section 6)."],
        ["Never put passwords, API keys or other secrets into any AI tool."],
      ],
    },

    { type: "h2", text: "2. Approved for Work Data" },
    { type: "p", body: ["You may use these tools for work data on the plan above. Their published terms say customer data isn't used for training by default. Don't switch on any setting that shares data for training."] },
    group("approved", "Rule", () => ["Approved on this plan"]),

    { type: "h2", text: "3. Approved Only With Training Opt-Out Enabled" },
    { type: "p", body: ["These tools train on customer data by default. Complete the opt-out before you enter any work data. If you can't confirm it is in place, treat the tool as restricted."] },
    group("opt_out", "How to opt out", (e) => optOut(e!)),

    { type: "h2", text: "4. Restricted — Do Not Input Customer or Confidential Data" },
    { type: "p", body: ["These tools train on customer data by default, and no opt-out was found. Never enter customer, personal or confidential data."] },
    group("restricted", "Rule", () => ["No customer or confidential data"]),

    { type: "h2", text: "5. Pending Security Review" },
    { type: "p", body: ["There isn't enough verified information to approve these tools. Don't use them for work data until the security contact has reviewed them."] },
    group("pending", "Why it is pending", (e) => [pendingReason(e, plan)]),

    { type: "h2", text: "6. How to Request a New AI Tool" },
    {
      type: "ol",
      items: [
        ["Look the tool up on ", link("getpolicypeek.com", `${SITE}/tools/`), ". If it isn't listed, submit it there for a check."],
        ["Send ", contact, " the tool's name, the plan you need, what you'll use it for and what data will go into it."],
        ["Wait for a written answer and for the tool to be added to this policy before you use it for work data."],
      ],
    },

    { type: "h2", text: "7. Review & Monitoring Cadence" },
    {
      type: "ul",
      items: [
        ["The security contact reviews this policy at least every three months, and whenever a tool or plan is added or changed."],
        ["Between reviews, the security contact checks vendor policy changes each month, for example at ", link("getpolicypeek.com/changes", `${SITE}/changes/`), "."],
        ["If the wrong data goes into an AI tool, tell ", contact, " straight away."],
      ],
    },

    { type: "h2", text: "Disclaimer" },
    { type: "p", body: [`${DISCLAIMER} `, link(ATTRIBUTION, `${SITE}/`), "."] },
  ];
}

/** Which group each picked tool lands in, for the summary on the page. */
export function aupCounts({ domains, plan, data }: Pick<AupInput, "domains" | "plan" | "data">): Record<AupGroup, number> {
  const counts = { approved: 0, opt_out: 0, restricted: 0, pending: 0 };
  for (const d of new Set(domains)) counts[aupGroup(data.contexts[plan]?.find((e) => e.domain === d))]++;
  return counts;
}

/** A validated address needs only its Markdown characters escaped. */
const mdEmail = (s: string) => s.replace(/_/g, "\\_");

function mdInline(body: Inline): string {
  return body
    .map((p) => {
      if (typeof p === "string") return mdRun(p);
      if (p.code) return `\`${p.text}\``;
      if (p.href?.startsWith("mailto:")) return `[${mdEmail(p.text)}](${p.href})`;
      if (p.href) return `[${mdText(p.text)}](${mdHref(p.href)})`;
      return p.bold ? `**${mdText(p.text)}**` : mdText(p.text);
    })
    .join("");
}
/** mdText trims, which would join a run to its neighbours. "& " can't start an entity, so it stays readable. */
const mdRun = (s: string) => `${/^\s/.test(s) ? " " : ""}${mdText(s).replace(/\\&(?=\s)/g, "&")}${/\S\s+$/.test(s) ? " " : ""}`;

export function aupMarkdown(input: AupInput): string {
  const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const body = blocks(input).map((b) => {
    if (b.type === "h2") return `## ${b.text}`;
    if (b.type === "p") return mdInline(b.body);
    if (b.type === "table") return [row(b.head), row(b.head.map(() => "---")), ...b.rows.map((r) => row(r.map(mdInline)))].join("\n");
    return b.items.map((it, i) => `${b.type === "ol" ? `${i + 1}.` : "-"} ${mdInline(it)}`).join("\n");
  });
  return `${[`# ${TITLE}`, ...body].join("\n\n")}\n`;
}

const htmlText = (s: string) => escapeXml(s.replace(/[\p{Cc}\p{Cf}]/gu, ""));
const htmlInline = (body: Inline) =>
  body
    .map((p) => {
      if (typeof p === "string") return htmlText(p);
      const text = htmlText(p.text);
      if (p.href) return `<a href="${escapeXml(p.href)}">${text}</a>`;
      return p.code ? `<code>${text}</code>` : p.bold ? `<strong>${text}</strong>` : text;
    })
    .join("");

// Always light: this is a document to print. Printed opt-out links show their address.
const CSS = `:root{color-scheme:light}
*{box-sizing:border-box}
body{max-width:52rem;margin:0 auto;padding:2.5rem 1.25rem;background:#fff;color:#0c111d;font:400 1rem/1.55 "Geist",system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
h1{margin:0 0 1.25rem;font-size:2rem;line-height:1.15;letter-spacing:-.03em}
h2{margin:2rem 0 .5rem;font-size:1.2rem;line-height:1.3;letter-spacing:-.015em}
p,ul,ol{margin:0 0 .75rem}
ul,ol{padding-left:1.4rem}
li{margin-bottom:.3rem}
a{color:#1d4ed8}
code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.92em}
table{width:100%;margin:0 0 1rem;border-collapse:collapse;table-layout:fixed;font-size:.88rem}
th,td{padding:.5rem .6rem;border:1px solid #c9ced8;text-align:left;vertical-align:top}
thead th{background:#f3f4f7}
th[scope="row"]{font-weight:400}
th:nth-child(1){width:24%}
th:nth-child(2){width:36%}
th:nth-child(4){width:16%}
@media screen and (max-width:600px){
thead{display:none}
table,tbody,tr,th,td{display:block;width:auto!important}
tr{margin-bottom:.75rem;border:1px solid #c9ced8}
th,td{border:0;padding:.3rem .7rem}
td:nth-child(3)::before{content:"Vendor policy: "}
td:nth-child(4)::before{content:"Last checked: "}
}
@page{margin:18mm 16mm}
@media print{
body{max-width:none;padding:0;font-size:10.5pt}
h2{break-after:avoid}
tr,li{break-inside:avoid}
thead{display:table-header-group}
thead th{background:none}
a{color:inherit}
td:nth-child(2) a::after{content:" (" attr(href) ")";font-size:.85em}
}`;

/** A whole file with no script. Its own CSP stops anything from running or loading, even so. */
export function aupHtml(input: AupInput): string {
  const font = input.font && /^[A-Za-z0-9+/]+=*$/.test(input.font) ? `@font-face{font-family:"Geist";font-weight:100 900;src:url("data:font/woff2;base64,${input.font}") format("woff2")}\n` : "";
  const body = blocks(input).map((b) => {
    if (b.type === "h2") return `<h2>${htmlText(b.text)}</h2>`;
    if (b.type === "p") return `<p>${htmlInline(b.body)}</p>`;
    if (b.type !== "table") return `<${b.type}>\n${b.items.map((it) => `<li>${htmlInline(it)}</li>`).join("\n")}\n</${b.type}>`;
    const head = b.head.map((h) => `<th scope="col">${htmlText(h)}</th>`).join("");
    const rows = b.rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${htmlInline(c)}</td>` : `<th scope="row">${htmlInline(c)}</th>`)).join("")}</tr>`);
    return `<table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows.join("\n")}\n</tbody>\n</table>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${htmlText(`${TITLE} - ${companyName(input.company)}`)}</title>
<style>
${font}${CSS}
</style>
</head>
<body>
<h1>${TITLE}</h1>
${body.join("\n")}
</body>
</html>
`;
}
