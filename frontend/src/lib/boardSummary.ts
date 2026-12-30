// "Executive / CISO board summary" on /stack/: one printable HTML page. Works
// entirely in the browser.
//
// It sorts tools with aupGroup(), so it can never disagree with the acceptable use
// policy made from the same stack. As there, every value is treated as hostile and
// a plan we didn't check is "unchecked", whatever the consumer verdict is.
import type { EvaluationData } from "./stackImport";
import { escapeXml } from "../vendorBadge.ts";
import { aupGroup, type AupGroup } from "./aup.ts";
import { ATTRIBUTION, clean, day, safeLink } from "./subprocessors.ts";
import { PLAN_NAMES } from "./trustReport.ts";

export const BOARD_FILE = "AI-PRIVACY-BOARD-SUMMARY.html";
const TITLE = "AI Privacy Board Summary";
// What still fits on one printed page, in A4 and US Letter. tests/board-summary.browser.test.mjs prints the worst case.
export const MAX_ACTIONS = 5;
export const MAX_LISTED = 15;
const MAX_NAME = 32;
const MAX_METHOD = 125;

export interface BoardInput {
  domains: readonly string[];
  plan: string;
  data: EvaluationData;
  /** YYYY-MM-DD */
  created: string;
  company?: string;
  /** Geist as base64 WOFF2, so the file needs no network. */
  font?: string | null;
}

export type Posture = "red" | "amber" | "unchecked" | "green";
type Evaluation = EvaluationData["contexts"][string][number];

const POSTURE: Record<AupGroup, Posture> = { restricted: "red", opt_out: "amber", pending: "unchecked", approved: "green" };
/** Most urgent first. */
const ORDER: Posture[] = ["red", "amber", "unchecked", "green"];
/** Card order and wording. The colour is never the only signal. */
export const CARDS: { id: Posture; name: string; text: string }[] = [
  { id: "green", name: "Green", text: "Doesn't train by default" },
  { id: "amber", name: "Amber", text: "Trains by default, opt-out available" },
  { id: "red", name: "Red", text: "Trains by default, no opt-out found" },
  { id: "unchecked", name: "Unchecked", text: "Unclear policy, or this plan not checked" },
];
export const NAME: Record<Posture, string> = { red: "Red", amber: "Amber", unchecked: "Unchecked", green: "Green" };

export interface BoardVendor {
  name: string;
  posture: Posture;
  /** YYYY-MM-DD, or null when no date applies to this plan. */
  checked: string | null;
}
export interface BoardAction {
  vendor: string;
  posture: Posture;
  text: string;
  link: { text: string; href: string } | null;
  checked: string | null;
}
export interface BoardFacts {
  counts: Record<Posture, number>;
  vendors: BoardVendor[];
  actions: BoardAction[];
  oldest: string | null;
  newest: string | null;
}

const cut = (s: string, max: number) => {
  const chars = [...s];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : s;
};
/** A long name loses its trailing "(formerly …)" before it is cut. */
function label(raw: unknown): string {
  const name = clean(String(raw ?? "").slice(0, 1000));
  return cut([...name].length > MAX_NAME ? name.replace(/\s*\([^()]*\)$/, "") : name, MAX_NAME);
}

const UPGRADE = "a business or team plan: its terms say no training by default.";

/** What to do about one tool, or null when nothing specific is known. */
function action(e: Evaluation, posture: Posture, canUpgrade: boolean): Pick<BoardAction, "text" | "link"> | null {
  if (posture === "red") {
    return { text: canUpgrade ? `Move to ${UPGRADE}` : "Keep customer and confidential data out of it, or replace it. No opt-out was found.", link: null };
  }
  if (posture === "amber") {
    const url = safeLink(e.opt_out_url);
    const how = cut(clean(e.opt_out_method), MAX_METHOD).replace(/[.\s]+$/, "");
    const text = how ? `To opt out: ${how}.` : url ? "Opt out of training." : "Ask the vendor how to opt out of training. No steps are on file.";
    return { text: canUpgrade ? `${text} Or move to ${UPGRADE}` : text, link: url ? { text: "Opt-out page", href: url.href } : null };
  }
  return posture === "unchecked" && canUpgrade ? { text: `Move to ${UPGRADE}`, link: null } : null;
}

export function boardFacts({ domains, plan, data }: Pick<BoardInput, "domains" | "plan" | "data">): BoardFacts {
  const on = (p: string) => new Map((data.contexts[p] ?? []).map((e) => [e.domain, e]));
  const [here, business] = [on(plan), on("business_team")];
  const tools = [...new Set(domains)]
    .map((domain) => {
      const e = here.get(domain);
      const posture = POSTURE[aupGroup(e)];
      // The date on file for an unchecked plan is for the consumer terms, so it isn't shown.
      const date = e && (e.tier_verified || e.effective_status === "shared_domain_unverified") ? day(e.last_verified_at) : "";
      return { domain, e, posture, name: label(e?.name) || label(domain), checked: /^\d/.test(date) ? date : null };
    })
    .sort((a, b) => ORDER.indexOf(a.posture) - ORDER.indexOf(b.posture) || a.name.localeCompare(b.name));

  const counts: Record<Posture, number> = { red: 0, amber: 0, unchecked: 0, green: 0 };
  const actions: BoardAction[] = [];
  const unconfirmed: string[] = [];
  for (const { domain, e, posture, name, checked } of tools) {
    counts[posture]++;
    if (posture === "green") continue;
    const canUpgrade = plan === "consumer_free" && aupGroup(business.get(domain)) === "approved";
    const todo = e && action(e, posture, canUpgrade);
    if (todo) actions.push({ vendor: name, posture, checked, ...todo });
    else unconfirmed.push(name);
  }
  if (unconfirmed.length) {
    const more = unconfirmed.length - 5;
    actions.push({
      vendor: unconfirmed.length === 1 ? unconfirmed[0]! : `${unconfirmed.length} vendors`,
      posture: "unchecked",
      text: `Ask ${unconfirmed.length === 1 ? "the vendor" : "each vendor"} in writing whether it trains on customer data on this plan${unconfirmed.length === 1 ? "." : `: ${unconfirmed.slice(0, 5).join(", ")}${more > 0 ? ` and ${more} more` : ""}.`}`,
      link: null,
      checked: null,
    });
  }
  const dates = tools.flatMap((t) => t.checked ?? []).sort();
  return { counts, vendors: tools.map(({ name, posture, checked }) => ({ name, posture, checked })), actions, oldest: dates[0] ?? null, newest: dates.at(-1) ?? null };
}

/** The actions that fit on the page. The "ask each vendor" row always does, because it stands for many vendors. */
export function shownActions(actions: readonly BoardAction[]): BoardAction[] {
  if (actions.length <= MAX_ACTIONS) return [...actions];
  const last = actions.at(-1)!;
  return last.checked === null && last.posture === "unchecked" ? [...actions.slice(0, MAX_ACTIONS - 1), last] : actions.slice(0, MAX_ACTIONS);
}

export function headline({ counts, vendors }: BoardFacts, plan: string): string {
  const n = vendors.length;
  const trains = counts.red + counts.amber;
  const vendorsText = `${n} AI ${n === 1 ? "vendor" : "vendors"}`;
  if (counts.unchecked === n) return `We could not confirm the training terms of ${n === 1 ? "this AI vendor" : `any of these ${vendorsText}`} on ${plan} terms.`;
  const first = trains ? `${trains} of ${vendorsText} ${trains === 1 ? "trains" : "train"} on customer data by default on ${plan} terms.` : `${counts.green} of ${vendorsText} ${counts.green === 1 ? "doesn't" : "don't"} train on customer data by default on ${plan} terms.`;
  return counts.unchecked ? `${first} ${counts.unchecked} could not be confirmed.` : first;
}

const text = (s: string) => escapeXml(s.replace(/[\p{Cc}\p{Cf}]/gu, ""));

// Always light: this is a document to print.
const CSS = `:root{color-scheme:light}
*{box-sizing:border-box}
body{max-width:52rem;margin:0 auto;padding:2.5rem 1.25rem;background:#fff;color:#0c111d;font:400 1rem/1.5 "Geist",system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
h1{margin:0;font-size:1.9rem;line-height:1.15;letter-spacing:-.03em}
h2{margin:1.5rem 0 .5rem;font-size:1.1rem;line-height:1.3;letter-spacing:-.015em}
p{margin:0 0 .6rem}
a{color:#1d4ed8}
.meta{margin:.35rem 0 1.1rem;color:#4a5262;font-size:.92rem}
.headline{font-size:1.15rem;font-weight:550;line-height:1.4;letter-spacing:-.012em}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;margin:1rem 0 0;padding:0;list-style:none}
.cards li{padding:.75rem .85rem;border:1px solid;border-radius:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cards b{display:block;font-size:2rem;font-weight:600;line-height:1.05;letter-spacing:-.04em}
.cards strong{display:block;margin-top:.3rem}
.cards span{display:block;font-size:.82rem;line-height:1.35;color:#0c111d}
.green{background:#e8f5ec;color:#1a6e2f}
.amber{background:#fdf4e3;color:#875708}
.red{background:#fdecea;color:#b3261e}
.unchecked{background:#f3f4f7;color:#40464f;border-style:dashed!important}
table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.88rem}
th,td{padding:.4rem .5rem;border-bottom:1px solid #c9ced8;text-align:left;vertical-align:top}
thead th{color:#4a5262;font-size:.8rem;font-weight:550}
th:nth-child(1){width:24%}
th:nth-child(3){width:16%}
.status{display:block;color:#4a5262;font-weight:400}
.date{white-space:nowrap}
.vendors{margin:0;padding:0;list-style:none;columns:3;column-gap:1.4rem;font-size:.82rem}
.vendors li{display:flex;gap:.4rem;align-items:center;padding:.16rem 0;break-inside:avoid;border-bottom:1px solid #e6e8ee}
.vendors b{flex:0 0 1.25em;border:1px solid;border-radius:3px;font-size:.9em;line-height:1.25;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.vendors span:nth-child(2){flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vendors .date,.small{color:#4a5262}
.small{margin-top:.5rem;font-size:.82rem}
footer{margin-top:1.2rem;padding-top:.6rem;border-top:1px solid #c9ced8;color:#4a5262;font-size:.8rem}
footer p{margin:0}
@media screen and (max-width:600px){
.cards{grid-template-columns:repeat(2,minmax(0,1fr))}
.vendors{columns:1}
thead{display:none}
table,tbody,tr,th,td{display:block;width:auto!important}
tr{padding:.5rem 0;border-bottom:1px solid #c9ced8}
th,td{border:0;padding:.1rem 0}
td:last-child::before{content:"Policy checked: "}
}
@page{margin:10mm 14mm}
@media print{
body{max-width:none;padding:0;font-size:9pt;line-height:1.35}
h1{font-size:16pt}
.meta{margin:.2rem 0 .6rem}
.headline{font-size:11pt}
h2{margin:.6rem 0 .25rem;font-size:11pt;break-after:avoid}
p{margin-bottom:.35rem}
footer{margin-top:.6rem;padding-top:.35rem}
.small{margin:.3rem 0 0}
a{color:inherit}
th,td{padding:.24rem .4rem}
.cards{margin-top:.6rem}
.cards li{padding:.4rem .6rem}
.cards b{font-size:16pt}
.cards strong{margin-top:.1rem}
tr{break-inside:avoid}
}`;

/** A whole file with no script. Its own CSP stops anything from running or loading, even so. */
export function boardHtml(input: BoardInput): string {
  const facts = boardFacts(input);
  const { counts, vendors, actions, oldest, newest } = facts;
  const plan = PLAN_NAMES[input.plan] ?? "chosen plan";
  const company = cut(clean((input.company ?? "").slice(0, 1000)), 60);
  const font = input.font && /^[A-Za-z0-9+/]+=*$/.test(input.font) ? `@font-face{font-family:"Geist";font-weight:100 900;src:url("data:font/woff2;base64,${input.font}") format("woff2")}\n` : "";

  const shown = shownActions(actions);
  const rows = shown.map(
    (a) =>
      `<tr><th scope="row">${text(a.vendor)} <span class="status">${NAME[a.posture]}</span></th><td>${text(a.text)}${a.link ? ` <a href="${escapeXml(a.link.href)}">${text(a.link.text)}</a>` : ""}</td><td class="date">${a.checked ?? "Not confirmed"}</td></tr>`,
  );
  const listed = vendors.slice(0, MAX_LISTED);
  const range = !oldest ? "No policy check applies to this plan yet." : oldest === newest ? `Every confirmed policy was last checked on <span class="date">${oldest}</span>.` : `Policies were last checked between <span class="date">${oldest}</span> and <span class="date">${newest}</span>.`;
  const hiddenActions = actions.length - shown.length;
  const hiddenVendors = vendors.length - listed.length;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(company ? `${TITLE} - ${company}` : TITLE)}</title>
<style>
${font}${CSS}
</style>
</head>
<body>
<h1>${TITLE}</h1>
<p class="meta">${company ? `${text(company)} · ` : ""}${vendors.length} AI ${vendors.length === 1 ? "vendor" : "vendors"} · Judged on ${text(plan)} terms · Created ${day(input.created)}</p>
<p class="headline">${text(headline(facts, plan))}</p>
<ul class="cards">
${CARDS.map((c) => `<li class="${c.id}"><b>${counts[c.id]}</b><strong>${c.name}</strong><span>${text(c.text)}</span></li>`).join("\n")}
</ul>
<h2>Top action items</h2>
${
  rows.length
    ? `<table>
<thead><tr><th scope="col">Vendor and status</th><th scope="col">What to do</th><th scope="col">Policy checked</th></tr></thead>
<tbody>
${rows.join("\n")}
</tbody>
</table>`
    : "<p>No action items on this plan.</p>"
}
${hiddenActions > 0 ? `<p class="small">${hiddenActions} more action ${hiddenActions === 1 ? "item isn't" : "items aren't"} shown. The full stack is at getpolicypeek.com/stack.</p>` : ""}
<h2>Policy dates</h2>
<p>${range} G is green, A amber, R red and U unchecked.</p>
<ul class="vendors">
${listed.map((v) => `<li><b class="${v.posture}" title="${NAME[v.posture]}">${NAME[v.posture][0]}</b><span>${text(v.name)}</span><span class="date">${v.checked ?? "Not confirmed"}</span></li>`).join("\n")}
</ul>
${hiddenVendors > 0 ? `<p class="small">${hiddenVendors} more ${hiddenVendors === 1 ? "vendor isn't" : "vendors aren't"} listed. All ${vendors.length} are in the counts above.</p>` : ""}
<footer><p>Based on what each vendor publishes about training AI on customer data. It doesn't assess security, retention, contracts or legal compliance. Not a certificate and not legal advice. <a href="https://getpolicypeek.com/">${text(ATTRIBUTION)}</a>.</p></footer>
</body>
</html>
`;
}
