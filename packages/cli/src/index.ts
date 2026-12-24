/** Programmatic API, also used by the MCP server and the GitHub Action. */
export { auditVendors, type AuditInput, type AuditOutput } from "./audit.ts";
export {
  DEFAULT_API_BASE,
  offlineCatalog,
  PolicyPeekApi,
  SNAPSHOT_DATE,
  snapshotTools,
  type ApiOptions,
  type Catalog,
  type CatalogEvaluation,
} from "./catalog.ts";
export { loadConfig } from "./config.ts";
export { CliError } from "./errors.ts";
export { cell, code, formatMarkdown, link } from "./formatters/markdown.ts";
export { formatPretty } from "./formatters/pretty.ts";
export { formatSarif } from "./formatters/sarif.ts";
export { VERSION } from "./io.ts";
export { CONTEXT_LABEL, DISCLAIMER, FEATURE_LABEL, place, STATUS_LABEL, toolUrl, violationText } from "./labels.ts";
export { CONTEXTS, parseContext, parsePreset, presetLabel, PRESETS, validateConfig } from "./policy.ts";
export { resolveVendor } from "./resolve.ts";
export { scanDirectory, type ScanOptions, type ScanResult } from "./scanner/index.ts";
