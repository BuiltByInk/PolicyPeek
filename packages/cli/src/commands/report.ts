import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CliError } from "../errors.ts";
import { formatHtml } from "../formatters/html.ts";
import { formatMarkdown } from "../formatters/markdown.ts";
import type { Io } from "../io.ts";
import { runScan, type ScanFlags } from "./scan.ts";

export const REPORT_FILE = "AI-PRIVACY.md";

/** Never fails on policy violations: this describes the repo, `scan` judges it. */
export async function reportCommand(io: Io, dir: string | undefined, flags: ScanFlags & { check?: boolean }): Promise<number> {
  const format = flags.format ?? "markdown";
  if (format !== "markdown" && format !== "html") throw new CliError(`Unknown format "${format}". report supports markdown and html`);
  if (format === "html" && flags.check) throw new CliError("--check works on the markdown report only: the HTML report carries the date it was made");
  const audit = await runScan(io, dir, flags);
  if (format === "html") {
    io.write(formatHtml(audit), flags.out);
    return 0;
  }
  const text = formatMarkdown(audit);
  if (!flags.check) {
    io.write(text, flags.out);
    return 0;
  }
  const target = flags.out ?? (dir ? `${dir.replace(/\/+$/, "")}/${REPORT_FILE}` : REPORT_FILE);
  const path = resolve(io.cwd, target);
  const current = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null;
  if (current === text) {
    io.out(`${target} is up to date\n`);
    return 0;
  }
  io.err(current === null ? `${target} does not exist. Create it with: policypeek report --out ${target}` : `${target} is out of date. Update it with: policypeek report --out ${target}`);
  return 1;
}
