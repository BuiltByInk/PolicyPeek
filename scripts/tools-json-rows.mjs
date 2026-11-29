// Pure helpers for generate-tools-json.mjs (split out 29 Nov 2026 so the
// row mapping can be tested without a live D1).
//
// Bug fixed here: the SELECT used to omit opt_out_available, so a
// regenerate silently dropped Midjourney's committed `false` (the only
// tools.json row that carried it). The column is now selected and every
// row gets the field, after last_checked_at (the position Midjourney's
// row already uses). NULL stays null.

export const TOOLS_SELECT_SQL =
  "SELECT name, domain, compliance_status, summary, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, auto_published, shared_domain, last_checked_at FROM tools;";

export function toBool01(v) {
  return v === null || v === undefined ? null : Boolean(v);
}

export function rowToTool(r) {
  return {
    name: r.name,
    domain: r.domain,
    compliance_status: r.compliance_status,
    summary: r.summary,
    data_retention: r.data_retention,
    trains_on_user_data: toBool01(r.trains_on_user_data),
    gdpr_mentioned: toBool01(r.gdpr_mentioned),
    source_urls: JSON.parse(r.source_urls),
    verified: toBool01(r.verified),
    auto_published: toBool01(r.auto_published),
    shared_domain: toBool01(r.shared_domain),
    last_checked_at: r.last_checked_at ?? null,
    opt_out_available: toBool01(r.opt_out_available),
  };
}

export function rowsToTools(rows) {
  return rows.map(rowToTool).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

// The existing tools.json escapes every non-ASCII character (em-dashes,
// curly quotes) as a \uXXXX sequence rather than writing raw UTF-8 bytes --
// matches an ensure_ascii=True-style JSON writer, not JS's JSON.stringify
// default. Replicate that character-by-character so a diff against the
// current file doesn't show spurious raw-vs-escaped noise.
export function escapeNonAscii(jsonString) {
  let out = "";
  for (let i = 0; i < jsonString.length; i++) {
    const code = jsonString.charCodeAt(i);
    out += code > 126 ? "\\u" + code.toString(16).padStart(4, "0") : jsonString[i];
  }
  return out;
}
