import type { PolicyConfig, TierTrainingState } from "../../core/src/index.ts";
import type { AuditOutput } from "../../cli/src/audit.ts";
import { safeUrl } from "../../cli/src/formatters/html.ts";
import { plain } from "../../cli/src/formatters/pretty.ts";
import { CONTEXT_LABEL, STATUS_LABEL, violationText } from "../../cli/src/labels.ts";
import type { Finding } from "./findings.ts";
import { FEATURE, ICON, NONE, TRAINS } from "./hover.ts";

/** What the sidebar shows, without the VS Code API, so it can be tested alone. */
export interface TreeNode {
  id: string;
  kind: "folder" | "group" | "vendor" | "fact" | "place" | "problem";
  label: string;
  description?: string;
  tooltip?: string;
  /** A built-in VS Code icon, and one of its theme colours. */
  icon?: string;
  color?: string;
  children?: TreeNode[];
  /** On a vendor and everything under it. */
  links?: VendorLink[];
  /** On a "place": where in the workspace it is. Columns are 0-based, lines 1-based. */
  at?: { folder: string; file: string; line: number; columns: [number, number] };
}
export interface VendorLink {
  title: string;
  url: string;
}

export type Group = "error" | "warning" | "ok" | "unknown";
export const GROUPS: Record<Group, { label: string; icon: string; color?: string }> = {
  error: { label: "Errors / Policy Violations", icon: "error", color: "list.errorForeground" },
  warning: { label: "Warnings / Caveats", icon: "warning", color: "list.warningForeground" },
  ok: { label: "Compliant / Allowed", icon: "pass", color: "testing.iconPassed" },
  unknown: { label: "Unknown Vendors", icon: "question" },
};

const isAllowed = (f: Finding, config: PolicyConfig) =>
  f.severity === "info" && (config.rules?.allow_domains ?? []).some((d) => d.toLowerCase().trim() === f.domain.toLowerCase());

/** The policy decides first. A verdict that isn't clean never lands in "ok" just because the policy ignores it. */
export function groupOf(f: Finding, config: PolicyConfig): Group {
  if (f.severity === "error") return "error";
  if (isAllowed(f, config)) return "ok";
  if (!f.evaluation) return "unknown";
  const status = f.evaluation.effective_status;
  return f.severity === "info" && (status === "compliant" || status === "not_ai_tool") ? "ok" : "warning";
}

/** https only. Anything else in the catalog is left out, not repaired. */
export function linksOf(f: Finding): VendorLink[] {
  const seen = new Set<string>();
  const candidates: [string, string | null | undefined][] = [
    ["Opt-out page", f.evaluation?.opt_out_url],
    ["Vendor policy", f.evaluation?.source_urls[0]],
    ["Data processing agreement", f.evaluation?.dpa_url],
  ];
  return candidates.flatMap(([title, raw]) => {
    const url = safeUrl(raw);
    if (!url || seen.has(url)) return [];
    seen.add(url);
    return [{ title, url }];
  });
}

const OPT_OUT: Record<TierTrainingState, string> = { yes: "Available", no: "None", not_applicable: "Not needed", unclear: NONE };
const OUTCOME = { error: "Fails", warning: "Warning", info: "Passes" };

function vendorNode(folder: string, all: Finding[], audit: AuditOutput, config: PolicyConfig, columns: (f: Finding) => [number, number]): TreeNode {
  const f = all[0]!;
  const ev = f.evaluation;
  const id = `${folder}\n${f.domain}`;
  const links = linksOf(f);
  const terms = CONTEXT_LABEL[audit.result.context];
  const status = STATUS_LABEL[ev?.effective_status ?? "unknown"];
  // The verdict and facts are the consumer plan's when this plan hasn't been checked.
  const borrowed = ev !== null && !ev.tier_verified && ev.effective_status !== "shared_domain_unverified";
  const fact = (key: string, label: string, description: string, icon: string, tooltip?: string | null): TreeNode => ({
    id: `${id}\n${key}`, kind: "fact", label, description: plain(description), tooltip: plain(tooltip || `${label}: ${description}`), icon, links,
  });
  const value = (text: string) => (borrowed && text !== NONE ? `${text} (consumer terms)` : text);
  const extra = audit.result.violations.filter((v) => v.domain === f.domain && !v.rule_id.startsWith("policypeek/status-") && v.rule_id !== "policypeek/unknown-vendor");
  const facts = [
    fact("verdict", `${terms} plan`, borrowed ? `Not verified. Consumer verdict: ${status}` : status, ev ? ICON[ev.effective_status].slice(2, -1) : "question", ev?.last_verified_at && `${status}. Last checked ${ev.last_verified_at.slice(0, 10)}.`),
    fact("policy", "Policy check", isAllowed(f, config) ? "Allowed in policypeek.json" : OUTCOME[f.severity], "law", f.message),
    ...extra.map((v, i) => fact(`rule${i}`, v.severity === "error" ? "Policy error" : "Policy warning", violationText(v, audit.result.context), v.severity)),
  ];
  if (ev) {
    facts.push(
      fact("trains", "Trains by default", value(TRAINS[ev.trains_by_default]), "database"),
      fact("optout", "Opt-out", value(OPT_OUT[ev.opt_out_available]), "circle-slash", ev.opt_out_method),
      fact("dpa", "DPA offered", value(FEATURE[ev.dpa_available]), "file-text"),
    );
  }
  const places = [...all].sort((a, b) => (a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1)).map((p): TreeNode => ({
    id: `${id}\n${p.file}:${p.line}:${p.identifier}`, kind: "place", label: plain(`${p.file}:${p.line}`), description: plain(p.identifier),
    tooltip: plain(`Go to ${p.file}, line ${p.line}`), links, at: { folder, file: p.file, line: p.line, columns: columns(p) },
  }));
  return {
    id, kind: "vendor", label: plain(ev?.name ?? f.domain), description: status, tooltip: plain(f.message),
    icon: ev ? ICON[ev.effective_status].slice(2, -1) : "question", links, children: [...facts, ...places],
  };
}

// Not Map.groupBy: VS Code 1.90 runs on Node 20, which doesn't have it.
function groupBy<K, V>(items: Iterable<V>, key: (item: V) => K): Map<K, V[]> {
  const out = new Map<K, V[]>();
  for (const item of items) {
    const list = out.get(key(item));
    if (list) list.push(item);
    else out.set(key(item), [item]);
  }
  return out;
}

/** The groups for one folder. Empty groups are left out. */
export function vendorGroups(folder: string, findings: Finding[], audit: AuditOutput, config: PolicyConfig, columns: (f: Finding) => [number, number] = () => [0, 0]): TreeNode[] {
  const byDomain = groupBy(findings, (f) => f.domain);
  const byGroup = groupBy(byDomain.values(), (all) => groupOf(all[0]!, config));
  return (Object.keys(GROUPS) as Group[]).flatMap((g) => {
    const vendors = byGroup.get(g);
    if (!vendors) return [];
    const children = vendors.map((all) => vendorNode(folder, all, audit, config, columns)).sort((a, b) => a.label.localeCompare(b.label));
    return [{ id: `${folder}\ngroup:${g}`, kind: "group", ...GROUPS[g], description: String(children.length), children } satisfies TreeNode];
  });
}
