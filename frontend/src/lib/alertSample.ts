// The sample alert on /pricing/. A real, public policy change (GitHub Copilot, April 2026)
// shown in the format our alerts have. The page says that we never sent this one.
//
// alertEmail() and alertSlack() mirror formatChangeAlertText() in backend/src/watchlistAlerts.ts
// and slackPayload() in backend/src/webhooks.ts. tests/plan-preview.test.mjs runs the
// backend's own code and fails if the two differ.
import { VERDICTS, type Status } from "../verdicts.ts";

const SITE = "https://getpolicypeek.com";
export const SAMPLE_DOMAIN = "github.com";
export const SAMPLE_WATCHLIST = "Primary AI Stack";

export interface SampleChange {
  name: string;
  domain: string;
  from: Status;
  to: Status;
  /** ISO time, as the change log stores it. */
  changedAt: string;
  summary: string;
  watchlist: string;
}

/**
 * Before: GitHub's documentation for individual plans, as quoted by a GitHub maintainer on 9 May 2025.
 * After: GitHub's Copilot settings page, read 30 December 2026. The same quote is on the Copilot card in the catalog.
 */
export const COPILOT_CHANGE = {
  effective: "2026-04-24",
  before: {
    quote: "By default, GitHub, its affiliates, and third parties will not use your data, including prompts, suggestions, and code snippets, for AI model training.",
    source: "https://github.com/orgs/community/discussions/152229",
    label: "GitHub maintainer quoting the docs, 9 May 2025",
  },
  after: {
    quote: "Starting on April 24, 2026, if you have a Copilot Free, Copilot Pro, Copilot Pro+, or Copilot Max plan, GitHub may use your interactions with GitHub features and services—including inputs, outputs, code snippets, and associated context—to train and improve AI models.",
    source: "https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies",
    label: "GitHub Copilot docs, checked 30 December 2026",
  },
  optOutUrl: "https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies",
} as const;

const label = (s: Status) => VERDICTS.find((v) => v.status === s)!.label;
const reportUrl = (c: SampleChange) => `${SITE}/tools/${encodeURIComponent(c.domain)}/`;
/** Like the backend's cutAtWord(value, 300): one line, ending on a whole word. */
function cut(s: string): string {
  const points = [...s.replace(/\s+/g, " ").trim()];
  if (points.length <= 300) return points.join("");
  return `${points.slice(0, 300).join("").replace(/\s\S*$/, "").replace(/[\s.,;:—–-]+$/, "")}…`;
}

const subject = (c: SampleChange) => `[PolicyPeek Alert] ${c.name} (${c.domain}) changed from "${label(c.from)}" to "${label(c.to)}"`;

export function alertEmail(c: SampleChange): { subject: string; body: string } {
  return {
    subject: subject(c),
    body: [
      `PolicyPeek Watchlist Alert — ${c.watchlist}`,
      "",
      `Tool: ${c.name} (${c.domain})`,
      `Previous verdict: ${label(c.from)}`,
      `New verdict: ${label(c.to)}`,
      `Recorded at: ${c.changedAt}`,
      `Summary: ${cut(c.summary)}`,
      "",
      `How to opt out: ${COPILOT_CHANGE.optOutUrl}`,
      `Tool report: ${reportUrl(c)}`,
      `Public change log: ${SITE}/changes/`,
      "",
      "PolicyPeek extracts facts from published vendor policies and applies deterministic rules. This alert is informational and is not legal advice.",
    ].join("\n"),
  };
}

export function alertSlack(c: SampleChange): { title: string; lines: string[] } {
  return { title: subject(c), lines: [`Watchlist: ${c.watchlist}`, reportUrl(c)] };
}

export const sampleChange = (tool: { name: string; domain: string; summary?: string | null }): SampleChange => ({
  name: tool.name,
  domain: tool.domain,
  from: "compliant",
  to: "compliant_with_caveats",
  changedAt: `${COPILOT_CHANGE.effective}T03:30:00.000Z`,
  summary: tool.summary ?? "",
  watchlist: SAMPLE_WATCHLIST,
});
