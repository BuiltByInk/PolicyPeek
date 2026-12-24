import type { AiPbomVendorEntry } from "../../../core/src/index.ts";
import type { AuditOutput } from "../audit.ts";
import { CONTEXT_LABEL, DISCLAIMER, FEATURE_LABEL, place, STATUS_LABEL, toolUrl } from "../labels.ts";

/** Safe inside a table cell: no markup, links or line breaks from outside text. */
export const cell = (s: string) =>
  s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/([\\`*_[\]|])/g, "\\$1");

export function link(text: string, url: string | null): string {
  if (!url || !/^https:\/\/[^\s<>"]+$/.test(url)) return "";
  return `[${text}](${url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\|/g, "%7C")})`;
}
/** A code span that cannot be closed early by what is inside it. */
export const code = (s: string) => `\`${s.replace(/[`|\u0000-\u001f]/g, " ")}\``;

function row(v: AiPbomVendorEntry): string {
  const links = [link("opt out", v.opt_out_url), link("DPA", v.dpa_url)].filter(Boolean).join(", ");
  const dpa = v.dpa_available === "unclear" ? "" : `DPA: ${FEATURE_LABEL[v.dpa_available]}`;
  const verdict =
    STATUS_LABEL[v.effective_status] +
    (v.in_catalog && !v.tier_verified && v.effective_status !== "shared_domain_unverified" ? " (consumer terms, this plan not verified)" : "");
  return `| ${[
    v.in_catalog ? link(cell(v.name), toolUrl(v.domain)) : cell(v.name),
    verdict,
    [links, dpa].filter(Boolean).join("; ") || "–",
    link("source", v.source_urls[0] ?? null) || "–",
    v.last_verified_at?.slice(0, 10) ?? "–",
    v.detected_via.slice(0, 3).map((s) => code(place(s))).join(", ") + (v.detected_via.length > 3 ? ` +${v.detected_via.length - 3}` : ""),
  ].join(" | ")} |`;
}

/** The AI-PRIVACY.md disclosure. Has no run date, so --check only fails on a real change. */
export function formatMarkdown({ pbom, snapshotDate }: AuditOutput): string {
  const { vendors, project, evaluation_context } = pbom.payload;
  const badges = vendors.filter((v) => v.effective_status === "compliant" && v.baseline_status === "compliant");
  return `# AI vendors and your data

AI services found in ${cell(project.name)}, and what each vendor's published policy says
about training on user data. Judged on ${CONTEXT_LABEL[evaluation_context]} terms.

${
  vendors.length
    ? `| Vendor | Published policy says | Opt-out and DPA | Evidence | Last checked | Found in |
|---|---|---|---|---|---|
${vendors.map(row).join("\n")}`
    : "No known AI vendors were found."
}
${badges.length ? `\n${badges.map((v) => link(`![${cell(v.name)} on PolicyPeek](https://getpolicypeek.com/badges/${encodeURIComponent(v.domain)}.svg)`, toolUrl(v.domain))).join("\n")}\n` : ""}
This lists services referenced in the code. It cannot show how they are configured
or which contract you have with them.

${DISCLAIMER} Generated with [PolicyPeek](https://getpolicypeek.com/)${snapshotDate ? `, catalog checked ${snapshotDate}` : ""}.
`;
}
