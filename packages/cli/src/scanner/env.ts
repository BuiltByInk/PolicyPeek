import type { DetectionInput } from "../../../core/src/index.ts";

/**
 * Environment variable NAMES. Values are never captured by any pattern here, and
 * the scanner drops every name that is not in the public fingerprint registry, so
 * nothing from these files can reach the output except a well-known key name.
 *
 * A real `.env` is not opened at all.
 */
const ENV_TEMPLATE = /^\.env\.(example|template|sample)$|^(example|template|sample)\.env$/;
const COMPOSE = /^(docker-)?compose(\.[\w-]+)?\.ya?ml$/;
const WRANGLER = /^wrangler\.(toml|jsonc?)$/;

const NAME = "[A-Z][A-Z0-9_]{2,99}";
const PATTERNS: [RegExp, RegExp][] = [
  // KEY=, export KEY=, and the commented-out "# KEY=" that templates use for optional keys
  [ENV_TEMPLATE, new RegExp(`^\\s*(?:#\\s*)?(?:export\\s+)?(${NAME})\\s*=`)],
  // KEY: value, - KEY=value, - KEY
  [COMPOSE, new RegExp(`^\\s*(?:-\\s*)?["']?(${NAME})(?=["']?\\s*(?:[:=]|$))`)],
  // KEY = "value", "KEY": "value"
  [WRANGLER, new RegExp(`^\\s*["']?(${NAME})(?=["']?\\s*[:=])`)],
];

export const isEnvFile = (fileName: string) => PATTERNS.some(([file]) => file.test(fileName));

export function parseEnvNames(fileName: string, text: string, path: string): DetectionInput[] {
  const pattern = PATTERNS.find(([file]) => file.test(fileName))?.[1];
  if (!pattern) return [];
  return text.split(/\r?\n/).flatMap((row, i) => {
    const name = row.length > 4000 ? undefined : pattern.exec(row)?.[1];
    return name ? [{ ecosystem: "env" as const, identifier: name, file_path: path, line: i + 1 }] : [];
  });
}
