import { parseArgs, type ParseArgsOptionsConfig } from "node:util";
import { diffCommand } from "./commands/diff.ts";
import { fixCommand } from "./commands/fix.ts";
import { initCommand } from "./commands/init.ts";
import { lookupCommand } from "./commands/lookup.ts";
import { reportCommand } from "./commands/report.ts";
import { scanCommand } from "./commands/scan.ts";
import { verifyCommand } from "./commands/verify.ts";
import { CliError } from "./errors.ts";
import { VERSION, type Io } from "./io.ts";

const HELP = `policypeek ${VERSION}
Find the AI vendors in a repo and check what their published policies say.

  policypeek scan [dir]          check a repo against your policy
  policypeek fix [dir]           ways to resolve each failing or warning vendor
  policypeek init [dir]          create policypeek.json, agent rules or a hook
  policypeek lookup <vendor>     one vendor, by domain or package name
  policypeek report [dir]        write an AI-PRIVACY.md disclosure, or an HTML report
  policypeek diff <base-ref>     AI vendors added since a branch, tag or commit
  policypeek verify <pbom.json>  check the signature on an AI-PBOM

scan, report, diff
  --config <path>     policy file (default: policypeek.json in the scanned dir)
  --context <plan>    api_sdk, consumer_free, paid_personal, business_team
  --preset <name>     startup-default, api-zero-training, strict-gdpr,
                      dpa-required, enterprise-audit
                      (training-policy guardrails, not legal certification)
  --offline           use the bundled catalog, no network
  --api-base <url>    another PolicyPeek API
  --out <file>        write to a file
scan
  --format <type>     pretty, json, pbom, sarif, markdown
  --sign              sign the AI-PBOM (needs --format pbom and a Pro key)
  --api-key <key>     Pro key, better set as POLICYPEEK_API_KEY
  --no-fail           exit 0 even when the policy fails
report
  --format <type>     markdown, html (print it to PDF from any browser)
  --check             exit 1 if the markdown file is out of date
diff
  --format <type>     pretty, json
  --no-fail           exit 0 even when a new vendor fails the policy
fix
  --json, --markdown  other output formats
  --config, --context, --preset, --out as above. Always offline, changes no files
init
  --yes               no questions; --context, --preset, --workflow, --force
  --agent-rules       write POLICYPEEK_AGENT_RULES.md for AI coding agents, or
                      add a block to a file: --target claude (CLAUDE.md),
                      --target cursor (.cursorrules)
  --pre-commit        print a git pre-commit hook, writes nothing
lookup
  --offline, --format pretty|json
verify
  --jwks <file>       key set to check against, instead of fetching it

Exit codes: 0 passed, 1 failed, 2 could not run.

Only vendor domain names are sent to PolicyPeek, never code or secret values.
--sign also sends the AI-PBOM itself, which lists file paths and package names.
`;

const text = { type: "string" } as const;
const flag = { type: "boolean" } as const;
const SCAN = { config: text, context: text, preset: text, offline: flag, "api-base": text, "api-key": text, out: text } as const;

const COMMANDS: Record<string, { options: ParseArgsOptionsConfig; run: (io: Io, arg: string | undefined, flags: never) => Promise<number> }> = {
  scan: { options: { ...SCAN, format: text, sign: flag, "no-fail": flag }, run: scanCommand },
  init: { options: { yes: { ...flag, short: "y" }, context: text, preset: text, workflow: flag, force: flag, "agent-rules": flag, target: text, "pre-commit": flag }, run: initCommand },
  fix: { options: { config: text, context: text, preset: text, out: text, offline: flag, json: flag, markdown: flag }, run: fixCommand },
  lookup: { options: { offline: flag, "api-base": text, format: text }, run: lookupCommand },
  verify: { options: { jwks: text, "api-base": text }, run: verifyCommand },
  report: { options: { ...SCAN, format: text, check: flag }, run: reportCommand },
  diff: { options: { ...SCAN, format: text, "no-fail": flag }, run: diffCommand },
};

export async function main(argv: string[], io: Io): Promise<number> {
  const [name, ...rest] = argv;
  if (!name || name === "help" || name === "--help" || name === "-h") {
    io.out(HELP);
    return name ? 0 : 2;
  }
  if (name === "--version" || name === "-v") {
    io.out(`${VERSION}\n`);
    return 0;
  }
  try {
    if (!Object.hasOwn(COMMANDS, name)) throw new CliError(`Unknown command "${name}". Run policypeek --help.`);
    const command = COMMANDS[name]!;
    let parsed;
    try {
      parsed = parseArgs({ args: rest, options: { ...command.options, help: { ...flag, short: "h" } }, allowPositionals: true });
    } catch (err) {
      throw new CliError((err as Error).message);
    }
    if (parsed.values.help) {
      io.out(HELP);
      return 0;
    }
    if (parsed.positionals.length > 1) throw new CliError(`Too many arguments: ${parsed.positionals.slice(1).join(" ")}`);
    return await command.run(io, parsed.positionals[0], parsed.values as never);
  } catch (err) {
    io.err(err instanceof CliError ? `error: ${err.message}` : `error: unexpected problem: ${(err as Error).name}`);
    return 2;
  }
}
