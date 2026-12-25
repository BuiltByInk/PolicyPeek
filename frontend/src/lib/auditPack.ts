import { VERDICTS } from "../verdicts.ts";

/** The badge wording for a status code, or a plain line for a tool we don't list. */
export function verdictText(status: string | null): string {
  if (!status) return "Not in the catalog yet";
  return VERDICTS.find((v) => v.status === status)?.label ?? status;
}

export interface AuditPackItem {
  domain: string;
  tool_name: string | null;
  compliance_status: string | null;
  last_checked_at: string | null;
  custom_policy_url: string | null;
  added_at: string;
}

export interface AuditPackInput {
  watchlistName: string;
  accountEmail: string;
  plan: string;
  generatedAt: string;
  items: AuditPackItem[];
}

/**
 * Escapes a single CSV field (RFC 4180) and neutralizes spreadsheet formula
 * injection (cells starting with =, +, -, @, tab, or CR) so downloaded audit
 * packs are safe to open in Excel or Google Sheets.
 */
export function csvCell(raw: unknown): string {
  let s = raw === null || raw === undefined ? "" : String(raw);
  s = s.replace(/\r\n|\r|\n/g, " ");
  if (/^[ \t]*[=+\-@\t]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildAuditPackCsv(input: AuditPackInput): string {
  const header = [
    "watchlist_name",
    "account_email",
    "plan",
    "generated_at_utc",
    "domain",
    "tool_name",
    "verdict",
    "compliance_status",
    "last_checked_at",
    "custom_policy_url",
    "added_at",
    "report_url",
  ];

  const rows = [header.join(",")];
  for (const item of input.items) {
    const reportUrl = `https://getpolicypeek.com/tools/${encodeURIComponent(item.domain)}/`;
    rows.push(
      [
        csvCell(input.watchlistName),
        csvCell(input.accountEmail),
        csvCell(input.plan),
        csvCell(input.generatedAt),
        csvCell(item.domain),
        csvCell(item.tool_name ?? ""),
        csvCell(verdictText(item.compliance_status)),
        csvCell(item.compliance_status ?? "not_in_catalog_yet"),
        csvCell(item.last_checked_at ?? ""),
        csvCell(item.custom_policy_url ?? ""),
        csvCell(item.added_at),
        csvCell(reportUrl),
      ].join(","),
    );
  }
  return rows.join("\r\n") + "\r\n";
}

export function safeAuditFilename(watchlistName: string, generatedAt: string): string {
  const datePart = /^\d{4}-\d{2}-\d{2}/.exec(generatedAt)?.[0] ?? "audit";
  const slug = watchlistName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "watchlist";
  return `policypeek-watchlist-${slug}-${datePart}.csv`;
}
