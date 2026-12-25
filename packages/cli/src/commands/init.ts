import { PRESET_NOTICE, type PolicyRulePreset } from "../../../core/src/index.ts";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { CONFIG_FILE, CONTEXTS, parseContext, parsePreset, PRESETS } from "../policy.ts";
import { CliError } from "../errors.ts";
import type { Io } from "../io.ts";
import { CONTEXT_LABEL } from "../labels.ts";
import { scanDirectory } from "../scanner/index.ts";
import { PRE_COMMIT, writeAgentRules } from "./initExtras.ts";

export const WORKFLOW_FILE = ".github/workflows/policypeek.yml";

export const PRESET_TEXT: Record<PolicyRulePreset, string> = {
  "startup-default": "fail only on vendors that train on your data with no opt-out",
  "api-zero-training": "fail on any vendor that trains by default, even with an opt-out",
  "strict-gdpr": "also fail on unclear, unrated or unverified vendors, and require a DPA",
  "dpa-required": "fail on any default training, and on a missing or unverified DPA on business and API plans",
  "enterprise-audit": "fail on any default training, unverified plan terms, and vendors PolicyPeek has not rated",
};

export const workflowYaml = (context: string, preset: string) => `name: PolicyPeek
on:
  pull_request:
permissions:
  contents: read
  pull-requests: write
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: BuiltByInk/PolicyPeek/action@main
        with:
          context: ${context}
          preset: ${preset}
`;

export interface InitFlags {
  yes?: boolean;
  context?: string;
  preset?: string;
  workflow?: boolean;
  force?: boolean;
  "agent-rules"?: boolean;
  target?: string;
  "pre-commit"?: boolean;
}

export async function initCommand(io: Io, dirArg: string | undefined, flags: InitFlags): Promise<number> {
  const dir = resolve(io.cwd, dirArg ?? ".");
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new CliError(`Not a directory: ${dirArg}`);
  if (flags.target !== undefined && !flags["agent-rules"]) throw new CliError("--target goes with --agent-rules");
  if (flags["agent-rules"] || flags["pre-commit"]) {
    // These add to a project that may already have a policy, so policypeek.json is left alone.
    const extra = (["context", "preset", "workflow", "force"] as const).find((f) => flags[f] !== undefined);
    if (extra) throw new CliError(`--${extra} is for creating ${CONFIG_FILE}. Run policypeek init on its own for that.`);
    if (flags["agent-rules"]) writeAgentRules(io, dir, flags.target);
    if (flags["pre-commit"]) io.out(PRE_COMMIT);
    return 0;
  }
  const configPath = join(dir, CONFIG_FILE);
  if (existsSync(configPath) && !flags.force) throw new CliError(`${CONFIG_FILE} already exists. Use --force to replace it.`);
  const ask = flags.yes ? null : io.ask;
  if (!flags.yes && !ask) throw new CliError("No terminal to ask questions in. Use --yes, with --context and --preset if you want.");

  const { vendors } = scanDirectory(dir);
  io.out(vendors.length ? `Found ${vendors.length} AI vendor(s): ${vendors.map((v) => v.inferred_name).join(", ")}\n` : "No known AI vendors found yet.\n");

  const choose = async (title: string, options: readonly string[], describe: (o: string) => string, given: string | undefined, fallback: string) => {
    if (given || !ask) return given ?? fallback;
    io.out(`\n${title}\n${options.map((o, i) => `  ${i + 1}. ${o}: ${describe(o)}${o === fallback ? " (default)" : ""}`).join("\n")}\n`);
    const answer = (await ask(`Choose 1-${options.length}: `)).trim();
    if (!answer) return fallback;
    const picked = options[Number(answer) - 1] ?? options.find((o) => o === answer);
    if (!picked) throw new CliError(`Not one of the choices: ${answer}`);
    return picked;
  };
  const context = parseContext(await choose("Which vendor terms apply to this project?", CONTEXTS, (c) => CONTEXT_LABEL[c as (typeof CONTEXTS)[number]], flags.context, "api_sdk"));
  const preset = parsePreset(await choose("How strict should the check be?", PRESETS, (p) => PRESET_TEXT[p as PolicyRulePreset], flags.preset, "startup-default"));
  const workflow = flags.workflow ?? (ask ? /^y/i.test((await ask(`Also write ${WORKFLOW_FILE}? [y/N] `)).trim()) : false);

  const workflowPath = join(dir, WORKFLOW_FILE);
  if (workflow && existsSync(workflowPath) && !flags.force) throw new CliError(`${WORKFLOW_FILE} already exists. Use --force to replace it.`);
  const config = {
    $schema: "https://getpolicypeek.com/policypeek.schema.json",
    version: "1",
    context,
    preset,
    rules: {},
    ignore_paths: [],
    custom_mappings: {},
  };
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
  io.out(`Wrote ${CONFIG_FILE}\n`);
  if (workflow) {
    mkdirSync(dirname(workflowPath), { recursive: true });
    writeFileSync(workflowPath, workflowYaml(context, preset));
    io.out(`Wrote ${WORKFLOW_FILE}\n`);
  }
  io.out(`${PRESET_NOTICE}\n`);
  io.out("Next: npx policypeek scan\n");
  return 0;
}
