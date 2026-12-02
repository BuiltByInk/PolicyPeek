// Optional "vendor feedback" line on tool pages (2 Dec 2026, Elliot).
//
// OFF by default. Turn it on by setting SHOW_VENDOR_FEEDBACK to true in a
// reviewed PR. Data comes only from data/vendor-feedback.json, which holds
// nothing but a domain -> { outcome, date } map built by
// scripts/vendor-feedback-from-csv.mjs from Elliot's private challenge-log CSV
// export. Questions, notes, contact addresses and disputed or unanswered
// challenges never reach this file or the site.
import data from "../data/vendor-feedback.json";

export const SHOW_VENDOR_FEEDBACK = false;

export interface VendorFeedback {
  outcome: "confirmed" | "corrected";
  date: string; // YYYY-MM-DD
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function vendorFeedbackFor(domain: string, show = SHOW_VENDOR_FEEDBACK, source: Record<string, unknown> = data as Record<string, unknown>): VendorFeedback | null {
  if (!show) return null;
  const e = source[domain] as Partial<VendorFeedback> | undefined;
  if (!e || (e.outcome !== "confirmed" && e.outcome !== "corrected") || typeof e.date !== "string" || !DAY.test(e.date)) return null;
  return { outcome: e.outcome, date: e.date };
}

export function vendorFeedbackText(f: VendorFeedback, fmt: (iso: string) => string): string {
  return f.outcome === "confirmed" ? `Vendor confirmed on ${fmt(f.date)}` : `Corrected after vendor feedback on ${fmt(f.date)}`;
}
