// After `astro build`: warn (never fail) when a tool page's <title> or meta
// description is missing a verdict or a checked date, is outside the length
// targets, or when og:/twitter:/JSON-LD/Markdown twin copies don't match.
// Read-only: runs after page-markdown and csp, and touches no file.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readToolPage, readMarkdownTwin, checkToolPage } from "./tool-seo-check-core.mjs";

export function checkToolPagesIn(root) {
  const toolsDir = join(root, "tools");
  const warnings = [];
  let pages = 0;
  if (!existsSync(toolsDir)) return { pages, warnings };
  for (const d of readdirSync(toolsDir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const file = join(toolsDir, d.name, "index.html");
    if (!existsSync(file)) continue;
    pages++;
    const twinFile = join(toolsDir, `${d.name}.md`);
    const twin = existsSync(twinFile) ? readMarkdownTwin(readFileSync(twinFile, "utf8")) : null;
    warnings.push(...checkToolPage(`/tools/${d.name}/`, readToolPage(readFileSync(file, "utf8")), twin));
  }
  return { pages, warnings };
}

export default function toolSeoCheck() {
  return {
    name: "tool-seo-check",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const { pages, warnings } = checkToolPagesIn(fileURLToPath(dir));
        const log = logger ?? console;
        if (!warnings.length) { log.info(`tool-seo-check: ${pages} tool pages, titles and descriptions OK`); return; }
        log.warn(`tool-seo-check: ${warnings.length} warning(s) across ${pages} tool pages (build not failed)`);
        for (const w of warnings) log.warn(`  ${w}`);
      },
    },
  };
}
