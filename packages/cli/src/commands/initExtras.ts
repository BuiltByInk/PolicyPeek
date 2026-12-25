import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
import { CliError } from "../errors.ts";
import type { Io } from "../io.ts";

export const BLOCK_START = "<!-- policypeek:start -->";
export const BLOCK_END = "<!-- policypeek:end -->";
export const RULES_FILE = "POLICYPEEK_AGENT_RULES.md";
const TARGETS: Record<string, string> = { claude: "CLAUDE.md", cursor: ".cursorrules" };
const MAX_BYTES = 2 * 1024 * 1024;

/** Fixed text. Nothing from the repo goes in, so nothing from it can leak or go stale. */
export const AGENT_RULES = `${BLOCK_START}
## AI vendors: check PolicyPeek first

Written by \`policypeek init --agent-rules\`. Running it again replaces everything between the policypeek markers.

Before you add an AI SDK or package, an AI API key or its variable name, an AI model endpoint, or an MCP server:

1. Read \`policypeek.json\` in the repo root, if there is one. \`context\` is the plan this project uses, \`preset\` and \`rules\` are its policy. Without the file, the defaults are \`api_sdk\` and \`startup-default\`.
2. Look the vendor up by domain, package name, variable name or MCP server name:
   \`npx policypeek lookup <vendor> --offline\`
   Read the line for this project's \`context\`. "Not separately verified" means nobody has checked that plan.
3. Never add a vendor in \`deny_domains\`. A vendor in \`allow_domains\` is already approved.
4. If the vendor trains on user data, is unclear, or is not in the catalog, stop and ask the user before you add it. Not in the catalog means unknown, not safe.
5. After the change, run \`npx policypeek diff HEAD --offline\`. If it fails, run \`npx policypeek fix\` and show the user the options.

Do not edit \`policypeek.json\` to make a check pass. Exceptions are for the user to approve.
Never put a key, token or other secret value in a policypeek command. Names are enough.

PolicyPeek reports what vendors publish. It is informational, not legal advice.
${BLOCK_END}
`;

const count = (text: string, part: string) => text.split(part).length - 1;

/** `current` with the block added or replaced. Every character outside the block is kept. Null when the markers are damaged. */
export function upsertBlock(current: string, block = AGENT_RULES): string | null {
  const eol = /\r\n/.test(current) ? "\r\n" : "\n";
  const text = block.trimEnd().replace(/\n/g, eol);
  const starts = count(current, BLOCK_START);
  const ends = count(current, BLOCK_END);
  if (starts === 0 && ends === 0) {
    const gap = current === "" || current === "\ufeff" ? "" : /\n\r?\n$/.test(current) ? "" : current.endsWith("\n") ? eol : eol + eol;
    return `${current}${gap}${text}${eol}`;
  }
  const from = current.indexOf(BLOCK_START);
  const to = current.indexOf(BLOCK_END);
  if (starts !== 1 || ends !== 1 || to < from) return null;
  return current.slice(0, from) + text + current.slice(to + BLOCK_END.length);
}

export function writeAgentRules(io: Io, dir: string, target: string | undefined): void {
  if (target !== undefined && !Object.hasOwn(TARGETS, target)) throw new CliError(`Unknown target "${target}". Use one of: ${Object.keys(TARGETS).join(", ")}`);
  const name = target === undefined ? RULES_FILE : TARGETS[target]!;
  const path = join(dir, name);
  if (!lstatSync(path, { throwIfNoEntry: false })) {
    try {
      // "wx" fails, rather than follows, anything that appears in the meantime.
      writeFileSync(path, AGENT_RULES, { flag: "wx" });
    } catch {
      throw new CliError(`Could not write ${name}`);
    }
    io.out(`Wrote ${name}\n`);
    return;
  }

  // A link is fine inside the project (CLAUDE.md -> AGENTS.md), never out of it.
  let real: string;
  try {
    real = realpathSync(path);
  } catch {
    throw new CliError(`${name} is a broken link. Nothing was written.`);
  }
  const inside = relative(realpathSync(dir), real);
  if (isAbsolute(inside) || inside.split(sep)[0] === "..") throw new CliError(`${name} links to a file outside the project. Nothing was written.`);
  const stat = lstatSync(real);
  if (!stat.isFile()) throw new CliError(`${name} is not a regular file. Nothing was written.`);
  if (stat.size > MAX_BYTES) throw new CliError(`${name} is too large. Nothing was written.`);

  let current: string;
  try {
    // Strict, because writing back replaced bytes would damage the file.
    current = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(readFileSync(real));
  } catch {
    throw new CliError(`${name} could not be read as UTF-8 text. Nothing was written.`);
  }
  const next = upsertBlock(current);
  if (next === null) throw new CliError(`${name} has damaged policypeek markers. Keep one "${BLOCK_START}" followed by one "${BLOCK_END}", or remove both. Nothing was written.`);
  if (next === current) {
    io.out(`${name} is up to date\n`);
    return;
  }
  try {
    writeFileSync(real, next);
  } catch {
    throw new CliError(`Could not write ${name}`);
  }
  io.out(`Updated ${name}\n`);
}

/** Printed, not written: a hook runs on every commit, so installing it is left to a person. */
export const PRE_COMMIT = `# Fails a commit that adds an AI vendor your policypeek.json does not accept.
# Use one of the two. Both need policypeek and Node.js 22 or later.

# --- Option 1: .pre-commit-config.yaml, for https://pre-commit.com ---
# If you already have the file, add only the "- repo: local" entry.
repos:
  - repo: local
    hooks:
      - id: policypeek
        name: PolicyPeek, new AI vendors
        entry: npx --yes policypeek diff HEAD --offline
        language: system
        pass_filenames: false
        always_run: true

# --- Option 2: .git/hooks/pre-commit, then chmod +x .git/hooks/pre-commit ---
#!/bin/sh
# The first commit has nothing to compare with.
git rev-parse --verify --quiet HEAD >/dev/null || exit 0
exec npx --yes policypeek diff HEAD --offline
`;
