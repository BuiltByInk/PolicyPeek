// Live "State of AI Policies" benchmark calculations (CT-07 / Moat #4).
// Pure, deterministic functions over frontend/data/tools.json — never calls
// any live API and never invents numbers outside the published catalog.
import { CATEGORIES, toolsInCategory } from "./categories.ts";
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
    `PolicyPeek, "State of AI privacy policies" (${datePart}, n=${stats.totalTools} AI tools): ` +
    `${stats.trainsByDefault.pct}% (${stats.trainsByDefault.count}/${stats.totalTools}) train on user data by default, ` +
    `${stats.noOptOut.pct}% (${stats.noOptOut.count}/${stats.totalTools}) have no opt-out found, and ` +
    `${stats.doesNotTrain.pct}% (${stats.doesNotTrain.count}/${stats.totalTools}) do not train by default. ` +
    `Source: ${BENCHMARKS_URL} (CC BY 4.0).`
  );
}
