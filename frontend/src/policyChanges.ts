// Public /changes/ log, its RSS/Atom feeds and each tool page's "Policy
// history". Only real, published watcher records belong here: exported by
// scripts/export-policy-changes.mjs from policypeek-watcher's
// v_public_change_history (approved by Elliot; never raw proposals).
// Verdict-direction changes need elliotApproved before they may appear.
import rowsData from "../data/policy-changes.json" with { type: "json" };
import type { Tool } from "./types";

type Status = Tool["compliance_status"];

export interface PolicyChange {
  id: string;
  date: string; // YYYY-MM-DD (UTC) the change was published
  detectedAt?: string; // YYYY-MM-DD the watcher saw the new wording
  toolName: string;
  toolDomain: string;
  summary: string;
  sourceUrl: string;
  verdictDirectionChanged: boolean;
  elliotApproved?: boolean;
  /** Short word-for-word excerpts of the old and new policy wording (max 300 chars each). */
  oldExcerpt?: string | null;
  newExcerpt?: string | null;
  verdictBefore?: Status | null;
  verdictAfter?: Status | null;
}

export const MAX_EXCERPT = 300;
export const SITE_ORIGIN = "https://getpolicypeek.com";

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;
const isSafeId = (id: string) => Boolean(id && SAFE_ID.test(id) && !id.includes(".."));
const isHttps = (u: string) => { try { return new URL(u).protocol === "https:"; } catch { return false; } };
const okExcerpt = (s: string | null | undefined) => s == null || (s.trim().length > 0 && s.length <= MAX_EXCERPT);

export function changePath(id: string): string {
  return `/changes/${encodeURIComponent(id)}/`;
}

export function changeUrl(id: string): string {
  return `${SITE_ORIGIN}${changePath(id)}`;
}

export function isPublishable(c: PolicyChange): boolean {
  if (!isSafeId(c.id)) return false;
  if (c.verdictDirectionChanged && !c.elliotApproved) return false;
  if (c.verdictDirectionChanged && (!c.verdictBefore || !c.verdictAfter || c.verdictBefore === c.verdictAfter)) return false;
  // Verdicts that differ on a row not flagged as a verdict change never got the manual OK.
  if (!c.verdictDirectionChanged && c.verdictBefore && c.verdictAfter && c.verdictBefore !== c.verdictAfter) return false;
  if (!okExcerpt(c.oldExcerpt) || !okExcerpt(c.newExcerpt)) return false;
  return Boolean(c.date && c.toolDomain && c.summary && c.sourceUrl && isHttps(c.sourceUrl));
}

export function publishedChanges(rows: PolicyChange[]): PolicyChange[] {
  return rows.filter(isPublishable).sort((a, b) => b.date.localeCompare(a.date) || a.toolDomain.localeCompare(b.toolDomain) || a.id.localeCompare(b.id));
}

/** PP_CHANGES_TEST (JSON) replaces the data for test builds only; never set in a real build or deploy. */
export function loadChanges(): PolicyChange[] {
  const env = globalThis.process?.env?.PP_CHANGES_TEST;
  return publishedChanges(env ? (JSON.parse(env) as PolicyChange[]) : (rowsData as PolicyChange[]));
}

export function changesForDomain(domain: string): PolicyChange[] {
  return loadChanges().filter((c) => c.toolDomain === domain);
}

// --- "AI Privacy Drift Pulse" (24 Dec 2026) ---
// Direction comes only from the published before/after verdicts, never from
// reading the wording. The three verdicts that answer the training question have
// an order; the others don't, so a move to or from them has no direction.
const PROTECTION: Partial<Record<Status, number>> = { not_compliant: 1, compliant_with_caveats: 2, compliant: 3 };

export type Drift = "tightening" | "loosening" | "undirected" | "wording_only";

export const DRIFT_LABEL: Record<Drift, string> = {
  tightening: "Tightened",
  loosening: "Loosened",
  undirected: "Verdict changed, no direction",
  wording_only: "Wording only",
};

export function driftOf(c: PolicyChange): Drift {
  if (!c.verdictDirectionChanged) return "wording_only";
  const from = c.verdictBefore && PROTECTION[c.verdictBefore];
  const to = c.verdictAfter && PROTECTION[c.verdictAfter];
  if (!from || !to) return "undirected";
  return to > from ? "tightening" : "loosening";
}

export interface DriftPulse {
  total: number;
  counts: Record<Drift, number>;
  /** Distinct tools, most recently published change first. */
  recent: { toolName: string; toolDomain: string; date: string }[];
}

/** Filters again itself, so a raw or unapproved row can't be counted even if one is passed in. */
export function driftPulse(rows: PolicyChange[], maxRecent = 6): DriftPulse {
  const changes = publishedChanges(rows);
  const counts: Record<Drift, number> = { tightening: 0, loosening: 0, undirected: 0, wording_only: 0 };
  const recent = new Map<string, DriftPulse["recent"][number]>();
  for (const c of changes) {
    counts[driftOf(c)]++;
    if (!recent.has(c.toolDomain)) recent.set(c.toolDomain, { toolName: c.toolName, toolDomain: c.toolDomain, date: c.date });
  }
  return { total: changes.length, counts, recent: [...recent.values()].slice(0, maxRecent) };
}
