// The "compare any 2 tools" picker on /compare/: browser-safe helpers, no DOM.
// The data is /compare/tools.json, built from the catalog by comparePickerData.ts.

/** Same four plans as "Verdict by Plan" (planMatrix.ts); a test keeps them equal. */
export const COMPARE_PLANS = [
  { context: "consumer_free", label: "Consumer Free" },
  { context: "paid_personal", label: "Paid Personal" },
  { context: "business_team", label: "Business & Team" },
  { context: "api_sdk", label: "API & SDK" },
] as const;
export type ComparePlan = (typeof COMPARE_PLANS)[number]["context"];

/** What we hold on one tool for one plan. Every string is plain text. */
export interface PlanCell {
  status: string;
  trains: string;
  optOut: string;
  /** How to opt out, when the vendor says. */
  optOutHow: string | null;
  dpa: string;
  dpaUrl: string | null;
  retention: string;
  sources: string[];
  /** YYYY-MM-DD */
  verified: string | null;
}
export interface PickerTool {
  domain: string;
  name: string;
  /** Former names and the vendor's other hosts, lower case. */
  aliases: string[];
  path: string;
  /** null = that plan's terms were not checked separately, so there is no verdict. */
  plans: Record<ComparePlan, PlanCell | null>;
}
export interface PickerData {
  labels: Record<string, string>;
  tools: PickerTool[];
  /** Published /compare/<slug>/ pages. */
  pages: { slug: string; a: string; b: string }[];
}

/** The text a tool has in the search list. */
export const optionText = (t: Pick<PickerTool, "name" | "domain">) => `${t.name} (${t.domain})`;

export const isPlan = (v: string | null | undefined): v is ComparePlan => COMPARE_PLANS.some((p) => p.context === v);

const tidy = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
/** "https://www.openai.com/x" -> "openai.com" */
const hostOf = (s: string) => tidy(s).replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "");

/** An exact match only: list entry, domain or pasted link, alias, or full name. */
export function exactTool<T extends PickerTool>(tools: readonly T[], query: string): T | null {
  const q = tidy(query);
  if (!q) return null;
  const host = hostOf(q);
  return tools.find((t) => tidy(optionText(t)) === q || t.domain === host)
    ?? tools.find((t) => tidy(t.name) === q || t.aliases.includes(q) || t.aliases.includes(host))
    ?? null;
}

/** Exact match, else the only tool whose name, domain or alias contains the text. */
export function findTool<T extends PickerTool>(tools: readonly T[], query: string): T | null {
  const exact = exactTool(tools, query);
  const q = tidy(query);
  if (exact || q.length < 2) return exact;
  const hits = tools.filter((t) => [t.name.toLowerCase(), t.domain, ...t.aliases].some((s) => s.includes(q)));
  return hits.length === 1 ? hits[0] : null;
}

/** Reads ?a=&b=&plan=. An unknown plan becomes Consumer Free. */
export function parseCompareQuery(search: string): { a: string; b: string; plan: ComparePlan } {
  const p = new URLSearchParams(search);
  const plan = p.get("plan");
  const text = (k: string) => (p.get(k) ?? "").trim().slice(0, 100);
  return { a: text("a"), b: text("b"), plan: isPlan(plan) ? plan : "consumer_free" };
}

/** /compare/?a=openai.com&b=claude.com&plan=api_sdk */
export const comparePickerPath = (a: string, b: string, plan: ComparePlan) => `/compare/?${new URLSearchParams({ a, b, plan })}`;

export const pageFor = (data: PickerData, a: string, b: string) =>
  data.pages.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a)) ?? null;
