// Node wrapper: reads tools.json from the repo. Used by the Vite plugin and tests.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tokensFrom, applyCountsWith, statusTableHtml } from "./catalog-counts-core.mjs";

export const tools = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../data/tools.json"), "utf8"));

export const catalogToolCount = tools.length;
export const catalogRatedCount = tools.filter((t) => t.compliance_status !== "not_ai_tool").length;
export const COUNT_TOKENS = tokensFrom(tools);
export const applyCounts = (s) => applyCountsWith(COUNT_TOKENS, s);

// Token values as they must appear inside a double-quoted JS string.
const jsEsc = (v) => JSON.stringify(v).slice(1, -1);

/** Fill tokens inside a compiled JS module (Astro's Markdown output), where
 *  the page HTML and raw Markdown sit in JS string literals. A {{TABLE_x}}
 *  paragraph in the HTML becomes the real HTML table; every other token is
 *  JS-escaped so multi-line values (tables) can't break the string. */
export function applyCountsToModule(code) {
  return code
    .replace(/<p>\{\{TABLE_([a-z_]+)\}\}<\/p>/g, (all, s) => (`TABLE_${s}` in COUNT_TOKENS ? jsEsc(statusTableHtml(tools, s)) : all))
    .replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (all, key) => (key in COUNT_TOKENS ? jsEsc(COUNT_TOKENS[key]) : all));
}
