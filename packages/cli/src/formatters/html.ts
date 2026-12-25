import { PRESET_NOTICE, type AiPbomVendorEntry, type PolicyRulePreset, type PolicyViolation } from "../../../core/src/index.ts";
import { PRESET_TEXT } from "../commands/init.ts";
import type { ScanRun } from "../commands/scan.ts";
import { CONTEXT_LABEL, FEATURE_LABEL, REPORT_DISCLAIMER, STATUS_LABEL, toolUrl, violationText } from "../labels.ts";
import { presetLabel } from "../policy.ts";
import { plain } from "./pretty.ts";

/** Safe as text and inside a quoted attribute. Every value that is not a constant here goes through it. */
export const esc = (value: unknown): string =>
  plain(String(value ?? ""))
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/`/g, "&#96;");

/** The normalised address, or null unless it is plain https with no login in it. */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000 || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
}
const anchor = (url: unknown, text?: string): string => {
  const href = safeUrl(url);
  return href ? `<a href="${esc(href)}" rel="noopener noreferrer">${esc(text ?? href)}</a>` : "";
};
const date = (value: unknown): string => /^\d{4}-\d{2}-\d{2}/.exec(typeof value === "string" ? value : "")?.[0] ?? "";
/** The label for a fixed value. Anything the API sends that is not one of them is not shown. */
const label = (labels: Record<string, string>, value: string, fallback: string) => (Object.hasOwn(labels, value) ? labels[value]! : fallback);

const TRAINING: Record<string, string> = { yes: "Yes", no: "No", not_applicable: "Not applicable", unclear: "Not verified" };
const OPT_OUT: Record<string, string> = { yes: "Available", no: "None", not_applicable: "Not needed", unclear: "Not verified" };
const DPA: Record<string, string> = { ...FEATURE_LABEL, yes: "Available", no: "None", enterprise_only: "Enterprise plans only", not_applicable: "Not applicable", unclear: "Not verified" };

type Tone = "pass" | "warn" | "fail" | "none";
const TONE: Record<string, Tone> = {
  compliant: "pass",
  compliant_with_caveats: "warn",
  not_compliant: "fail",
  unrated: "none",
  shared_domain_unverified: "none",
  not_ai_tool: "none",
  unknown: "none",
};
const tag = (tone: Tone, text: string) => `<span class="tag ${tone}">${esc(text)}</span>`;

const CSS = `
:root{--ink:#14213d;--soft:#55607a;--line:#d9deea;--bg:#f4f6fa;--pass:#14663b;--warn:#8a5300;--fail:#a61b1b;--none:#4a5468}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 -apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
main{max-width:1120px;margin:32px auto;padding:44px 48px;background:#fff;border:1px solid var(--line)}
header{display:flex;justify-content:space-between;gap:32px;padding-bottom:20px;border-bottom:3px solid var(--ink)}
h1{margin:0;font-size:27px;line-height:1.2;letter-spacing:-.01em}
h2{margin:36px 0 10px;font-size:17px}
p{margin:0 0 10px;max-width:80ch}
a{color:#1d4ed8;overflow-wrap:anywhere}
.project{margin:6px 0 0;font-size:16px;color:var(--soft);overflow-wrap:anywhere}
.meta{margin:0;display:grid;grid-template-columns:auto auto;gap:2px 14px;align-content:start;font-size:12.5px}
.meta dt{color:var(--soft)}.meta dd{margin:0;max-width:260px;overflow-wrap:anywhere}
.posture{margin:24px 0 0;padding:18px 22px;border:1px solid;border-left-width:8px}
.posture strong{display:block;font-size:21px}
.posture p{margin:4px 0 0;color:var(--ink)}
.posture.pass{color:var(--pass);background:#eff8f2}.posture.warn{color:var(--warn);background:#fff8e8}.posture.fail{color:var(--fail);background:#fdf1f1}
.counts{list-style:none;display:grid;grid-template-columns:repeat(5,1fr);margin:18px 0 0;padding:0;border:1px solid var(--line)}
.counts li{padding:12px 14px;border-left:1px solid var(--line);font-size:12.5px;color:var(--soft)}
.counts li:first-child{border-left:0}
.counts b{display:block;font-size:24px;line-height:1.2;color:var(--ink)}
.wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th,td{padding:9px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
thead th{border-bottom:2px solid var(--ink);font-size:12px;white-space:nowrap}
tbody th{font-size:13.5px;min-width:130px}
small{display:block;font-weight:400;font-size:11.5px;color:var(--soft);overflow-wrap:anywhere}
.tag{display:inline-block;padding:2px 8px;border:1px solid;border-radius:3px;font-weight:600;font-size:12px}
.tag.pass{color:var(--pass);background:#eff8f2}.tag.warn{color:var(--warn);background:#fff8e8}.tag.fail{color:var(--fail);background:#fdf1f1}.tag.none{color:var(--none);background:#f3f4f7}
ul.plain{margin:0;padding-left:18px;max-width:90ch}ul.plain li{margin-bottom:5px}
.disclaimer{margin-top:36px;padding-top:16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--soft)}
.disclaimer strong{color:var(--ink);font-size:13.5px}
@media (max-width:760px){main{margin:0;padding:24px 18px;border:0}header{display:block}.meta{margin-top:16px}.counts{grid-template-columns:1fr 1fr}.counts li{border-left:0}}
@page{size:A4 landscape;margin:13mm}
@media print{
body{background:#fff;font-size:10.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
main{max-width:none;margin:0;padding:0;border:0}
header{display:flex}.counts{grid-template-columns:repeat(5,1fr)}
.wrap{overflow:visible}table{font-size:8.5pt}thead{display:table-header-group}
tr,.posture,.counts,.disclaimer,li{break-inside:avoid}h2{break-after:avoid}
a{color:var(--ink)}
}`;

function vendorRow(v: AiPbomVendorEntry, context: string, approved: boolean): string {
  const shared = v.effective_status === "shared_domain_unverified";
  const fallback = v.in_catalog && !v.tier_verified && !shared;
  const tier = !v.in_catalog ? "No published facts yet" : v.tier_verified ? "Verified for this plan" : shared ? "Not verified" : "Not verified, consumer terms shown";
  const sources = v.source_urls.map((u) => anchor(u, URL.canParse(u) ? new URL(u).hostname.replace(/^www\./, "") : "")).filter(Boolean);
  const known = (labels: Record<string, string>, value: string) => esc(label(labels, v.in_catalog ? value : "unclear", "Not verified"));
  return `<tr>
<th scope="row">${v.in_catalog ? anchor(toolUrl(v.domain), v.name) : esc(v.name)}<small>${esc(v.domain)}</small>${approved ? "<small>Approved exception to the policy</small>" : ""}</th>
<td>${esc(context)}<small>${tier}</small></td>
<td>${tag(TONE[v.effective_status] ?? "none", label(STATUS_LABEL, v.effective_status, STATUS_LABEL.unrated))}</td>
<td>${known(TRAINING, v.trains_by_default)}${fallback ? "<small>consumer terms</small>" : ""}</td>
<td>${known(OPT_OUT, v.opt_out_available)}<small>${anchor(v.opt_out_url, "How to opt out")}</small></td>
<td>${known(DPA, v.dpa_available)}<small>${anchor(v.dpa_url, "View DPA")}</small></td>
<td>${sources.slice(0, 2).join("<br>") || "–"}</td>
<td>${date(v.last_verified_at) || "–"}</td>
</tr>`;
}

function finding(v: PolicyViolation, run: ScanRun): string {
  const { context, evaluations } = run.result;
  let text = violationText(v, context);
  // The core messages for these two name raw field values.
  if (v.rule_id === "policypeek/require-dpa") {
    const dpa = evaluations.find((e) => e.domain === v.domain)?.dpa_available ?? "unclear";
    text = `${v.tool_name} (${v.domain}): DPA ${label(DPA, dpa, "Not verified").toLowerCase()}, on ${CONTEXT_LABEL[context]} terms.`;
  } else if (v.rule_id === "policypeek/unverified-tier") {
    text = `${v.tool_name} (${v.domain}): ${CONTEXT_LABEL[context]} terms not verified by PolicyPeek.`;
  }
  return `<li>${tag(v.severity === "error" ? "fail" : "warn", v.severity === "error" ? "Fail" : "Warning")} ${esc(text)}</li>`;
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One self-contained page: no scripts, no external files, made to be printed to PDF. */
export function formatHtml(run: ScanRun): string {
  const { result, config, snapshotDate, pbom, warnings } = run;
  const { vendors, project, generated_at } = pbom.payload;
  const { summary } = result;
  const context = label(CONTEXT_LABEL, result.context, "Unknown");
  const approved = new Set((config.rules?.allow_domains ?? []).map((d) => d.toLowerCase().trim()));
  const denied = new Set((config.rules?.deny_domains ?? []).map((d) => d.toLowerCase().trim()));
  const isException = (domain: string) => approved.has(domain.toLowerCase()) && !denied.has(domain.toLowerCase());
  const exceptions = vendors.filter((v) => isException(v.domain));

  const posture: Tone = !result.passed ? "fail" : summary.warning_count || exceptions.length || warnings.length ? "warn" : "pass";
  const headline = { fail: "Fail: action needed", warn: "Pass with warnings", pass: "Pass", none: "" }[posture];
  const detail = !vendors.length
    ? "No known AI vendors were found in this project."
    : [
        `${count(vendors.length, "AI vendor")} reviewed on ${context} terms: ${count(summary.error_count, "policy failure")} and ${count(summary.warning_count, "warning")}.`,
        exceptions.length ? `${count(exceptions.length, "vendor is", "vendors are")} exempt from the policy as an approved exception.` : "",
      ].join(" ");

  const preset: PolicyRulePreset = config.preset ?? "startup-default";
  const custom = presetLabel(config) === "custom";
  const ignored = config.ignore_paths?.length ?? 0;
  const sources = vendors.map((v) => ({ v, urls: [...new Set([...v.source_urls, v.dpa_url, v.opt_out_url].map(safeUrl))].filter((u) => u !== null) })).filter((s) => s.urls.length);
  const meta: [string, string][] = [
    ["Report date", date(generated_at)],
    ["Catalog date", date(snapshotDate)],
    ["Plan reviewed", context],
    ["Policy", custom ? `${preset}, customised` : preset],
    ["Repository", project.repository ?? ""],
    ["Commit", project.commit_sha?.slice(0, 12) ?? ""],
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Executive AI Privacy Report: ${esc(project.name)}</title>
<style>${CSS}
</style>
</head>
<body>
<main>
<header>
<div><h1>Executive AI Privacy Report</h1><p class="project">${esc(project.name)}</p></div>
<dl class="meta">${meta.filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
</header>
<section class="posture ${posture}"><strong>${headline}</strong><p>${esc(detail)}</p></section>
<ul class="counts">
<li><b>${summary.compliant}</b>${STATUS_LABEL.compliant}</li>
<li><b>${summary.compliant_with_caveats}</b>${STATUS_LABEL.compliant_with_caveats}</li>
<li><b>${summary.not_compliant}</b>${STATUS_LABEL.not_compliant}</li>
<li><b>${summary.unrated + summary.shared_domain_unverified}</b>Policy unclear or company-wide</li>
<li><b>${summary.unknown}</b>${STATUS_LABEL.unknown}</li>
</ul>
<h2>Vendors</h2>
${
  vendors.length
    ? `<div class="wrap"><table>
<thead><tr><th scope="col">Vendor</th><th scope="col">Plan tier</th><th scope="col">Verdict</th><th scope="col">Trains by default</th><th scope="col">Opt-out</th><th scope="col">DPA</th><th scope="col">Sources</th><th scope="col">Last checked</th></tr></thead>
<tbody>
${vendors.map((v) => vendorRow(v, context, isException(v.domain))).join("\n")}
</tbody></table></div>`
    : "<p>No known AI vendors were found.</p>"
}
<h2>Policy findings</h2>
${result.violations.length ? `<ul class="plain">${result.violations.map((v) => finding(v, run)).join("\n")}</ul>` : "<p>No failures or warnings under this policy.</p>"}
<h2>Scope and method</h2>
<ul class="plain">
<li>Vendors were found by matching dependency files, configuration and source code against PolicyPeek's list of known AI services. Services used outside this code are not covered.</li>
<li>Verdicts describe what each vendor publishes for the ${esc(context)} plan. The report cannot show how a service is configured or which contract is in place.</li>
<li>Where a plan's terms have not been verified, the consumer terms are shown and marked. "Not verified" means PolicyPeek has no confirmed answer, not that the answer is no.</li>
<li>Policy applied: ${esc(preset)} (${esc(PRESET_TEXT[preset])})${custom ? ", changed by this project's own rules" : ""}. ${esc(PRESET_NOTICE)}</li>
${ignored ? `<li>${count(ignored, "path pattern")} excluded from the scan by this project's configuration.</li>` : ""}
${warnings.length ? `<li>${count(warnings.length, "file or folder", "files or folders")} could not be fully scanned.</li>` : ""}
</ul>
${sources.length ? `<h2>Source links</h2>\n<ul class="plain">${sources.map(({ v, urls }) => `<li><strong>${esc(v.name)}</strong><br>${urls.map((u) => anchor(u)).join("<br>")}</li>`).join("\n")}</ul>` : ""}
<footer class="disclaimer"><p><strong>${esc(REPORT_DISCLAIMER)}.</strong></p><p>Vendor policies change. Check the linked sources before relying on this report. Generated with ${anchor("https://getpolicypeek.com/", "PolicyPeek")}.</p></footer>
</main>
</body>
</html>
`;
}
