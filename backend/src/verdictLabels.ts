// The badge wording for each status code. Mirrors frontend/src/verdicts.ts;
// frontend/tests/watchlist-dashboard.test.mjs fails if they drift.
export const VERDICT_LABELS: Record<string, string> = {
  not_compliant: "Trains on your data, no opt-out",
  compliant_with_caveats: "Trains by default, you can opt out",
  unrated: "Policy unclear",
  shared_domain_unverified: "Company-wide policy",
  compliant: "Doesn't train on your data",
  not_ai_tool: "Not an AI tool",
};

export function verdictLabel(status: string | null | undefined): string {
  if (!status) return "No published badge";
  return VERDICT_LABELS[status] ?? status;
}
