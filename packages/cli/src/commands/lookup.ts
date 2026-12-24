import { evaluateContext, type UsageContext } from "../../../core/src/index.ts";
import { offlineCatalog, PolicyPeekApi, SNAPSHOT_DATE } from "../catalog.ts";
import { CliError } from "../errors.ts";
import { plain, verdictText } from "../formatters/pretty.ts";
import type { Io } from "../io.ts";
import { CONTEXT_LABEL, DISCLAIMER, FEATURE_LABEL, STATUS_LABEL, toolUrl } from "../labels.ts";
import { resolveVendor } from "../resolve.ts";

const ORDER: UsageContext[] = ["consumer_free", "paid_personal", "business_team", "api_sdk"];

export async function lookupCommand(
  io: Io,
  query: string | undefined,
  flags: { offline?: boolean; "api-base"?: string; format?: string },
): Promise<number> {
  if (!query) throw new CliError("Which vendor? For example: policypeek lookup openai.com");
  if (flags.format && !["pretty", "json"].includes(flags.format)) throw new CliError("lookup supports --format pretty or json");
  const domain = resolveVendor(query);
  if (!domain) throw new CliError(`No vendor known for "${plain(query)}". Try its domain, such as example.com.`);
  const catalog = flags.offline ? offlineCatalog : new PolicyPeekApi({ base: flags["api-base"], fetch: io.fetch });
  const tool = await catalog.lookup(domain);
  if (!tool) {
    io.err(`${domain} is not in the catalog yet. Submit its privacy policy at https://getpolicypeek.com/tools/`);
    return 1;
  }
  const evaluations = ORDER.map((c) => evaluateContext(tool, c));
  if (flags.format === "json") {
    io.out(`${JSON.stringify({ tool, evaluations }, null, 2)}\n`);
    return 0;
  }

  const { paint } = io;
  const lines = ["", `${paint("bold", plain(tool.name))} ${paint("gray", tool.domain)}`, ""];
  for (const ev of evaluations) {
    const label = CONTEXT_LABEL[ev.context].padEnd(17);
    if (!ev.tier_verified) {
      const why = ev.effective_status === "shared_domain_unverified" ? STATUS_LABEL.shared_domain_unverified : "not separately verified";
      lines.push(`  ${label}${paint("gray", why)}`);
      continue;
    }
    lines.push(`  ${label}${verdictText(ev, paint)}`);
    const facts = [
      ev.zero_data_retention !== "unclear" && `zero data retention: ${FEATURE_LABEL[ev.zero_data_retention]}`,
      ev.retention_days !== null && `retention: ${ev.retention_days} days`,
      ev.dpa_available !== "unclear" && `DPA: ${FEATURE_LABEL[ev.dpa_available]}`,
      ev.eu_data_residency !== "unclear" && `EU residency: ${FEATURE_LABEL[ev.eu_data_residency]}`,
    ].filter(Boolean);
    if (facts.length) lines.push(`  ${" ".repeat(17)}${facts.join(", ")}`);
    const quote = (tool.tier_facts[ev.context] ?? tool.policy_facts)?.evidence?.trains_by_default;
    if (quote) lines.push(paint("gray", `  ${" ".repeat(17)}"${plain(quote.quote)}"`), paint("gray", `  ${" ".repeat(17)}${plain(quote.url[0] ?? "")} (read ${quote.checked})`));
  }
  if (tool.policy_facts?.business_plan_note) lines.push("", `  Vendor's own note on business plans: ${plain(tool.policy_facts.business_plan_note)}`);
  const optOut = tool.policy_facts?.opt_out_url;
  if (optOut) lines.push("", `  Opt out: ${plain(optOut)}`);
  lines.push("", paint("gray", `  ${toolUrl(tool.domain)}`), paint("gray", `  ${flags.offline ? `Bundled catalog, ${SNAPSHOT_DATE}. ` : ""}${DISCLAIMER}`), "");
  io.out(lines.join("\n"));
  return 0;
}
