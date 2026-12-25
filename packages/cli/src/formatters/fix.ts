import type { UsageContext } from "../../../core/src/index.ts";
import type { VendorFix } from "../fix.ts";
import { CONTEXT_LABEL, DISCLAIMER, violationText } from "../labels.ts";
import { cell, code, link } from "./markdown.ts";
import { plain, type Paint } from "./pretty.ts";

export interface FixReport {
  context: UsageContext;
  preset: string;
  snapshotDate: string;
  fixes: VendorFix[];
}

const NOTHING = "Nothing to fix: no vendor fails or warns under your policy.";
const EXCEPTION_HELP = "Merge into policypeek.json, and record who approved it and why. For several vendors, put every domain in the one list.";
const DENIED = "Not possible: this vendor is in deny_domains, which overrides allow_domains.";
const PLAN_NOTE = "Confirm the plan covers how you use it, then check with:";
const optOutNote = (context: UsageContext) => `From the vendor's general terms, not checked for ${CONTEXT_LABEL[context]} terms.`;
const altNote = (a: VendorFix["options"]["alternatives"][number], context: UsageContext) =>
  [
    !a.tier_verified && `${CONTEXT_LABEL[context]} terms not separately verified`,
    !a.passes_policy && "does not pass your policy as it stands",
  ].filter(Boolean).join("; ");
const summary = (fixes: VendorFix[]) => {
  const failing = fixes.filter((f) => f.severity === "error").length;
  return `${failing} failing, ${fixes.length - failing} with warnings`;
};

export function formatFixPretty({ context, preset, snapshotDate, fixes }: FixReport, paint: Paint): string {
  const lines = ["", paint("bold", `PolicyPeek fix: ${summary(fixes)}, judged on ${CONTEXT_LABEL[context]} terms (${preset})`), ""];
  if (!fixes.length) lines.push(`  ${paint("green", NOTHING)}`, "");
  for (const f of fixes) {
    const { upgrade_plans, opt_out, alternatives, exception } = f.options;
    lines.push(`${f.severity === "error" ? paint("red", "FAIL") : paint("yellow", "WARN")}  ${paint("bold", plain(f.name))} ${paint("gray", plain(f.domain))}`);
    for (const v of f.violations) lines.push(`  ${plain(violationText(v, context))}`);
    if (f.found_in.length) lines.push(paint("gray", `  found in ${f.found_in.slice(0, 3).map(plain).join(", ")}${f.found_in.length > 3 ? ` and ${f.found_in.length - 3} more` : ""}`));

    lines.push("", `  ${paint("cyan", "Upgrade plan")}`);
    for (const p of upgrade_plans) {
      lines.push(`    ${CONTEXT_LABEL[p.tier]}: doesn't train by default`, `      "${plain(p.quote)}"`, `      ${plain(p.source_url)} (read ${plain(p.checked)})`, `      ${PLAN_NOTE} policypeek scan --context ${p.tier}`);
    }
    if (!upgrade_plans.length) lines.push("    No higher plan verified as not training by default.");

    lines.push(`  ${paint("cyan", "Opt out")}`);
    if (opt_out) {
      lines.push(`    ${plain(opt_out.url)}`);
      if (opt_out.method) lines.push(`    ${plain(opt_out.method)}`);
      if (!opt_out.verified_for_context) lines.push(`    ${optOutNote(context)}`);
    } else lines.push("    No opt-out link in the catalog that applies.");

    lines.push(`  ${paint("cyan", "Alternatives that don't train by default")}`);
    for (const a of alternatives) {
      const note = altNote(a, context);
      lines.push(`    ${plain(a.name)}  ${a.policypeek_url}${note ? paint("gray", ` (${note})`) : ""}`);
    }
    if (!alternatives.length) lines.push("    None in the same category in the bundled catalog.");

    lines.push(`  ${paint("cyan", "Documented exception")}`);
    if (exception) lines.push(...JSON.stringify(exception, null, 2).split("\n").map((l) => `    ${l}`));
    else lines.push(`    ${DENIED}`);
    lines.push("");
  }
  if (fixes.some((f) => f.options.exception)) lines.push(`  ${EXCEPTION_HELP}`);
  lines.push(paint("gray", `  Bundled catalog, ${snapshotDate}. ${DISCLAIMER}`), "");
  return lines.join("\n");
}

export function formatFixMarkdown({ context, preset, snapshotDate, fixes }: FixReport): string {
  const out = ["# PolicyPeek fixes", "", `${summary(fixes)}, judged on ${CONTEXT_LABEL[context]} terms (${code(preset)}).`, ""];
  if (!fixes.length) out.push(NOTHING, "");
  for (const f of fixes) {
    const { upgrade_plans, opt_out, alternatives, exception } = f.options;
    out.push(`## ${f.severity === "error" ? "Fail" : "Warning"}: ${link(cell(f.name), f.policypeek_url) || cell(f.name)}`, "");
    for (const v of f.violations) out.push(`- ${cell(violationText(v, context))}`);
    if (f.found_in.length) out.push(`- Found in ${f.found_in.slice(0, 3).map(code).join(", ")}${f.found_in.length > 3 ? ` +${f.found_in.length - 3}` : ""}`);

    out.push("", "**Upgrade plan**", "");
    for (const p of upgrade_plans) {
      out.push(`- ${CONTEXT_LABEL[p.tier]}: doesn't train by default. "${cell(p.quote)}" (${link("source", p.source_url)}, read ${cell(p.checked)}). ${PLAN_NOTE} ${code(`policypeek scan --context ${p.tier}`)}`);
    }
    if (!upgrade_plans.length) out.push("No higher plan verified as not training by default.");

    out.push("", "**Opt out**", "");
    if (opt_out) {
      out.push([`- ${link(cell(opt_out.url), opt_out.url)}`, opt_out.method && cell(opt_out.method), !opt_out.verified_for_context && optOutNote(context)].filter(Boolean).join(" – "));
    } else out.push("No opt-out link in the catalog that applies.");

    out.push("", "**Alternatives that don't train by default**", "");
    for (const a of alternatives) {
      const note = altNote(a, context);
      out.push(`- ${link(cell(a.name), a.policypeek_url)}${note ? ` (${note})` : ""}`);
    }
    if (!alternatives.length) out.push("None in the same category in the bundled catalog.");

    out.push("", "**Documented exception**", "");
    if (exception) out.push(EXCEPTION_HELP, "", "```json", JSON.stringify(exception, null, 2), "```");
    else out.push(DENIED);
    out.push("");
  }
  out.push(`Bundled catalog, ${snapshotDate}. ${DISCLAIMER}`, "");
  return out.join("\n");
}
