// Live "State of AI Policies" benchmark calculations (CT-07 / Moat #4).
// Pure, deterministic functions over frontend/data/tools.json — never calls
// any live API and never invents numbers outside the published catalog.
import { CATEGORIES, toolsInCategory } from "./categories.ts";
import { splitOf, type PlanContrast, type Split } from "./planContrast.ts";
import type { Tool } from "./types";

export const BENCHMARKS_URL = "https://getpolicypeek.com/benchmarks/";

export interface BenchmarkMetric {
  count: number;
  pct: number;
}

export interface CategoryBenchmark {
  slug: string;
  label: string;
  total: number;
  trainsByDefaultCount: number;
  trainsByDefaultPct: number;
  doesNotTrainCount: number;
  doesNotTrainPct: number;
  split: Split;
}

export interface BenchmarkStats {
  totalTools: number;
  latestCheckedDate: string;
  trainsByDefault: BenchmarkMetric;
  noOptOut: BenchmarkMetric;
  optOutAvailable: BenchmarkMetric;
  doesNotTrain: BenchmarkMetric;
  unclearOrShared: BenchmarkMetric;
  businessPlanDiffers: BenchmarkMetric;
  categories: CategoryBenchmark[];
}

function pctOf(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}

function metric(count: number, total: number): BenchmarkMetric {
  return { count, pct: pctOf(count, total) };
}

function extractDateSlice(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const slice = raw.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slice)) return null;
  const parsed = Date.parse(`${slice}T00:00:00Z`);
  return Number.isNaN(parsed) ? null : slice;
}

export function computeBenchmarks(tools: Tool[]): BenchmarkStats {
  const aiTools = tools.filter((t) => t.compliance_status !== "not_ai_tool");
  const totalTools = aiTools.length;

  let noOptOutCount = 0;
  let optOutAvailableCount = 0;
  let doesNotTrainCount = 0;
  let unclearOrSharedCount = 0;
  let businessPlanDiffersCount = 0;
  let latestCheckedDate = "";

  for (const t of aiTools) {
    switch (t.compliance_status) {
      case "not_compliant":
        noOptOutCount += 1;
        break;
      case "compliant_with_caveats":
        optOutAvailableCount += 1;
        break;
      case "compliant":
        doesNotTrainCount += 1;
        break;
      case "unrated":
      case "shared_domain_unverified":
        unclearOrSharedCount += 1;
        break;
    }

    if (t.policy_facts?.business_plan_differs === "yes") {
      businessPlanDiffersCount += 1;
    }

    const d = extractDateSlice(t.last_checked_at);
    if (d && d > latestCheckedDate) {
      latestCheckedDate = d;
    }
  }

  const trainsByDefaultCount = noOptOutCount + optOutAvailableCount;

  const categories: CategoryBenchmark[] = CATEGORIES.map((cat) => {
    const catTools = toolsInCategory(cat, aiTools);
    const total = catTools.length;
    const catTrainsByDefault = catTools.filter(
      (t) => t.compliance_status === "not_compliant" || t.compliance_status === "compliant_with_caveats"
    ).length;
    const catDoesNotTrain = catTools.filter((t) => t.compliance_status === "compliant").length;
    return {
      slug: cat.slug,
      label: cat.name,
      total,
      trainsByDefaultCount: catTrainsByDefault,
      trainsByDefaultPct: pctOf(catTrainsByDefault, total),
      doesNotTrainCount: catDoesNotTrain,
      doesNotTrainPct: pctOf(catDoesNotTrain, total),
      split: splitOf(catTools.map((t) => t.compliance_status)),
    };
  });

  return {
    totalTools,
    latestCheckedDate,
    trainsByDefault: metric(trainsByDefaultCount, totalTools),
    noOptOut: metric(noOptOutCount, totalTools),
    optOutAvailable: metric(optOutAvailableCount, totalTools),
    doesNotTrain: metric(doesNotTrainCount, totalTools),
    unclearOrShared: metric(unclearOrSharedCount, totalTools),
    businessPlanDiffers: metric(businessPlanDiffersCount, totalTools),
    categories,
  };
}

export function buildBenchmarkCitation(stats: BenchmarkStats): string {
  const datePart = stats.latestCheckedDate ? `data checked through ${stats.latestCheckedDate}` : "live catalog";
  return (
    `PolicyPeek, "State of AI Privacy" (${datePart}, n=${stats.totalTools} AI tools): ` +
    `${stats.trainsByDefault.pct}% (${stats.trainsByDefault.count}/${stats.totalTools}) train on user data by default, ` +
    `${stats.noOptOut.pct}% (${stats.noOptOut.count}/${stats.totalTools}) have no opt-out found, and ` +
    `${stats.doesNotTrain.pct}% (${stats.doesNotTrain.count}/${stats.totalTools}) do not train by default. ` +
    `Source: ${BENCHMARKS_URL} (CC BY 4.0).`
  );
}

export interface Snippet {
  id: string;
  label: string;
  text: string;
}

/** Ready-to-paste texts for each audience. Every figure comes from `stats` and `plans`. */
export function buildSnippets(stats: BenchmarkStats, plans: PlanContrast[]): Snippet[] {
  const { totalTools: n, trainsByDefault: t, noOptOut: no, optOutAvailable: opt, doesNotTrain: d, unclearOrShared: u } = stats;
  const of = (m: BenchmarkMetric) => `${m.pct}% (${m.count}/${n})`;
  const business = plans.find((p) => p.context === "business_team");
  const consumerTrains = business ? business.consumer.noOptOut + business.consumer.optOut : 0;
  const planLine = business?.total
    ? `Plan matters: of the ${business.total} tools whose business terms we checked separately, ${consumerTrains} train by default on the consumer plan and ${business.plan.noOptOut + business.plan.optOut} on the business plan.`
    : "";
  const asOf = stats.latestCheckedDate ? ` Policies last checked ${stats.latestCheckedDate}.` : "";
  const method = "An AI model extracts the facts from each published policy, then fixed rules decide the verdict. It covers what policies say, not what companies do.";
  return [
    { id: "cite-research", label: "Citation", text: buildBenchmarkCitation(stats) },
    {
      id: "cite-press",
      label: "Journalists",
      text: [`${of(t)} of the AI tools checked by PolicyPeek have a published policy that allows training on user data by default. For ${of(no)}, PolicyPeek found no way to opt out.`, planLine, `${method}${asOf}`, `Source: PolicyPeek, State of AI Privacy, ${BENCHMARKS_URL}`].filter(Boolean).join("\n\n"),
    },
    {
      id: "cite-hn",
      label: "Show HN",
      text: [`Show HN: ${t.pct}% of ${n} AI tools train on your data by default`, `The split, from each tool's own published policy: ${no.count} train with no opt-out found, ${opt.count} train unless you opt out, ${d.count} don't train by default, and ${u.count} are unclear or only have a company-wide policy.`, planLine, `${method} The data is open (CC BY 4.0).${asOf}`, BENCHMARKS_URL].filter(Boolean).join("\n\n"),
    },
    {
      id: "cite-linkedin",
      label: "LinkedIn",
      text: [`Does your AI tool train on your data? For ${t.pct}% of the ${n} AI tools PolicyPeek has checked, the published policy says yes, by default.`, `• ${no.pct}%: no opt-out found\n• ${opt.pct}%: you can opt out\n• ${d.pct}%: don't train by default\n• ${u.pct}%: unclear, or a company-wide policy only`, planLine, `Full report, by category and plan: ${BENCHMARKS_URL}`].filter(Boolean).join("\n\n"),
    },
  ];
}
