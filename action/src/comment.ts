import {
  cell,
  code,
  CONTEXT_LABEL,
  DISCLAIMER,
  FEATURE_LABEL,
  link,
  place,
  STATUS_LABEL,
  toolUrl,
  violationText,
  type AuditOutput,
} from "../../packages/cli/src/index.ts";
import type { AiPbomVendorEntry } from "../../packages/core/src/index.ts";
import { MARKER } from "./github.ts";

/** GitHub refuses a comment over 65,536 characters. */
const MAX_ROWS = 60;
const MAX_FIXES = 20;

export interface CommentInput {
  audit: AuditOutput;
  /** Null: not a pull request, or the base could not be read. */
  newDomains: string[] | null;
  isPullRequest: boolean;
  policyChanged: boolean;
  preset: string;
}

const ICON: Record<AiPbomVendorEntry["effective_status"], string> = {
  compliant: "🟢",
  compliant_with_caveats: "🟡",
  not_compliant: "🔴",
  unrated: "⚪",
  shared_domain_unverified: "⚪",
  not_ai_tool: "⚪",
  unknown: "⚪",
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function vendorRow(v: AiPbomVendorEntry, isNew: boolean): string {
  const optOut = link("opt out", v.opt_out_url);
  const dpa = link("DPA", v.dpa_url) || (v.dpa_available === "unclear" ? "" : `DPA: ${FEATURE_LABEL[v.dpa_available]}`);
  const diff = !v.in_catalog
    ? "–"
    : !v.tier_verified
      ? "Consumer terms shown, this plan not verified"
      : v.baseline_status === v.effective_status
        ? "Same as consumer"
        : `Consumer: ${STATUS_LABEL[v.baseline_status]}`;
  const found = v.detected_via.slice(0, 3).map((s) => code(place(s).slice(0, 200))).join("<br>");
  return `| ${[
    `${v.in_catalog ? link(cell(v.name), toolUrl(v.domain)) : cell(v.name)}${isNew ? " **new**" : ""}`,
    `${ICON[v.effective_status]} ${STATUS_LABEL[v.effective_status]}`,
    diff,
    [optOut, dpa].filter(Boolean).join(", ") || "–",
    link(`source${v.last_verified_at ? `, ${v.last_verified_at.slice(0, 10)}` : ""}`, v.source_urls[0] ?? null) || "–",
    found + (v.detected_via.length > 3 ? ` +${v.detected_via.length - 3}` : ""),
  ].join(" | ")} |`;
}

export function buildComment({ audit, newDomains, isPullRequest, policyChanged, preset }: CommentInput): string {
  const { result, pbom, snapshotDate } = audit;
  const { summary: s } = result;
  const fresh = new Set(newDomains ?? []);
  const vendors = [...pbom.payload.vendors].sort((a, b) => Number(fresh.has(b.domain)) - Number(fresh.has(a.domain)));
  const added = vendors.filter((v) => fresh.has(v.domain));
  const out: string[] = [MARKER];

  out.push(result.passed ? "## ✅ PolicyPeek: AI vendor check passed" : `## ❌ PolicyPeek: ${plural(s.error_count, "policy violation")}`);
  const counts = [
    [s.compliant, "don't train on your data"],
    [s.compliant_with_caveats, "train by default with an opt-out"],
    [s.not_compliant, "train with no opt-out"],
    [s.unrated + s.shared_domain_unverified, "unclear"],
    [s.unknown, "not rated"],
  ].filter(([n]) => n);
  out.push(
    `${plural(s.total_vendors, "AI vendor")} found${counts.length ? `: ${counts.map(([n, t]) => `${n} ${t}`).join(", ")}` : ""}. Policy \`${preset}\`, judged on ${CONTEXT_LABEL[result.context]} terms.`,
  );
  if (policyChanged) out.push("⚠️ **This pull request changes the policy file.** The result uses the new version.");

  if (isPullRequest) {
    out.push("### New AI vendors in this pull request");
    if (newDomains === null) out.push("Could not compare with the base branch. Give `actions/checkout` `fetch-depth: 0` to turn this on.");
    else if (!added.length) out.push("None.");
    else out.push(added.map((v) => `- **${cell(v.name)}** (${ICON[v.effective_status]} ${STATUS_LABEL[v.effective_status]}), in ${code(v.detected_via[0] ? place(v.detected_via[0]).slice(0, 200) : v.domain)}`).join("\n"));
  }

  if (vendors.length) {
    out.push("### All AI vendors");
    out.push(
      [
        "| Vendor | Published policy says | Compared with consumer terms | Opt-out and DPA | Evidence | Found in |",
        "|---|---|---|---|---|---|",
        ...vendors.slice(0, MAX_ROWS).map((v) => vendorRow(v, fresh.has(v.domain))),
      ].join("\n"),
    );
    if (vendors.length > MAX_ROWS) out.push(`${vendors.length - MAX_ROWS} more are in the AI-PBOM file.`);
  }

  const problems = [...result.violations].sort((a, b) => Number(b.severity === "error") - Number(a.severity === "error"));
  if (problems.length) {
    out.push(result.passed ? "### Warnings" : "### What to do");
    out.push(problems.slice(0, MAX_FIXES).map((v) => `- ${v.severity === "error" ? "**Fails:**" : "Warning:"} ${cell([violationText(v, result.context), v.remediation].filter(Boolean).join(" "))}`).join("\n"));
    if (problems.length > MAX_FIXES) out.push(`${problems.length - MAX_FIXES} more are in the SARIF file.`);
  }
  out.push(`<sub>${DISCLAIMER} [PolicyPeek](https://getpolicypeek.com/)${snapshotDate ? `, catalog checked ${snapshotDate}` : ""}</sub>`);
  return `${out.join("\n\n")}\n`;
}
