import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import {
  auditVendors,
  CliError,
  formatPretty,
  formatSarif,
  loadConfig,
  offlineCatalog,
  PolicyPeekApi,
  presetLabel,
  scanDirectory,
  VERSION,
} from "../../packages/cli/src/index.ts";
import type { DetectedVendor } from "../../packages/core/src/index.ts";
import { withBaseCheckout } from "./base.ts";
import { buildComment } from "./comment.ts";
import { workspacePath, writeInside } from "./files.ts";
import { upsertComment } from "./github.ts";
import { DEFAULT_CONFIG, readInputs } from "./inputs.ts";

export interface ActionIo {
  env: Record<string, string | undefined>;
  fetch: typeof fetch;
  out(line: string): void;
}

/** Message text of a workflow command. Unescaped line breaks could start another command. */
const escape = (s: string) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");

interface PullRequest {
  number: number;
  base: { sha: string };
  head: { sha: string };
}
function pullRequest(env: ActionIo["env"]): PullRequest | null {
  try {
    const pr = (JSON.parse(readFileSync(env.GITHUB_EVENT_PATH ?? "", "utf8")) as { pull_request?: PullRequest }).pull_request;
    return pr && Number.isInteger(pr.number) && typeof pr.base?.sha === "string" ? pr : null;
  } catch {
    return null;
  }
}

/** Runs the action and returns its exit code: 0 passed, 1 failed, 2 could not run. */
export async function run(io: ActionIo): Promise<number> {
  try {
    return await runAction(io);
  } catch (err) {
    io.out(`::error title=PolicyPeek could not run::${escape(err instanceof CliError ? err.message : "Unexpected error")}`);
    return 2;
  }
}

async function runAction(io: ActionIo): Promise<number> {
  const { env } = io;
  const inputs = readInputs(env);
  if (inputs.apiKey) io.out(`::add-mask::${escape(inputs.apiKey)}`);
  const warn = (text: string) => io.out(`::warning title=PolicyPeek::${escape(text)}`);

  const workspace = realpathSync(env.GITHUB_WORKSPACE || process.cwd());
  const dir = workspacePath(workspace, inputs.path);
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new CliError(`Not a directory: ${inputs.path}`);
  const prefix = relative(workspace, dir).split(sep).join("/");

  const configPath = workspacePath(workspace, inputs.config);
  const hasConfig = existsSync(configPath);
  if (!hasConfig && inputs.config !== DEFAULT_CONFIG) throw new CliError(`Config file not found: ${inputs.config}`);
  const config = hasConfig ? loadConfig(dir, configPath) : { version: "1" as const, context: "api_sdk" as const };
  if (inputs.context) config.context = inputs.context;
  // With neither, the CLI's own default applies (startup-default), so both agree.
  if (inputs.preset) config.preset = inputs.preset;

  const scan = (root: string) => scanDirectory(root, { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings });
  const { vendors: found, warnings } = scan(dir);
  for (const w of warnings) warn(w);
  // Paths from here on are relative to the repo, which is what GitHub links to.
  const vendors: DetectedVendor[] = found.map((v) => ({
    ...v,
    sources: v.sources.map((s) => ({ ...s, file_path: prefix ? `${prefix}/${s.file_path}` : s.file_path })),
  }));

  const pr = pullRequest(env);
  const base =
    pr &&
    (await withBaseCheckout(workspace, pr.base.sha, (tree) => {
      const baseDir = join(tree, prefix);
      const baseConfig = join(tree, relative(workspace, configPath));
      const text = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : null);
      return {
        domains: existsSync(baseDir) ? scan(baseDir).vendors.map((v) => v.domain) : [],
        policyChanged: text(baseConfig) !== text(configPath),
      };
    }));
  const newDomains = base ? vendors.map((v) => v.domain).filter((d) => !base.domains.includes(d)) : null;
  if (pr && !base) warn("Could not read the base commit, so new vendors are not marked. Give actions/checkout fetch-depth: 0.");

  const api = inputs.offline
    ? null
    : new PolicyPeekApi({ base: inputs.apiBase, apiKey: inputs.apiKey, fetch: io.fetch, offlineHint: " Set offline: true to check against the bundled catalog." });
  const audit = await auditVendors({
    vendors,
    config,
    catalog: api ?? offlineCatalog,
    project: {
      name: env.GITHUB_REPOSITORY?.split("/")[1] || basename(workspace),
      repository: env.GITHUB_REPOSITORY || null,
      commitSha: pr?.head?.sha ?? env.GITHUB_SHA ?? null,
    },
  });
  if (inputs.signPbom && api) audit.pbom = await api.sign(audit.pbom);

  const sarifPath = inputs.sarifFile && writeInside(workspace, inputs.sarifFile, formatSarif(audit, VERSION));
  const pbomPath = inputs.pbomFile && writeInside(workspace, inputs.pbomFile, `${JSON.stringify(audit.pbom, null, 2)}\n`);

  // File names come from the repo, so nothing printed here may act as a command.
  const resume = randomUUID();
  io.out(`::stop-commands::${resume}`);
  io.out(formatPretty(audit, (_, t) => t));
  io.out(`::${resume}::`);

  const comment = buildComment({ audit, newDomains, isPullRequest: Boolean(pr), policyChanged: base?.policyChanged ?? false, preset: presetLabel(config) });
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, comment);
  if (pr && inputs.commentOnPr) {
    if (!inputs.githubToken) warn("No github-token, so no comment was posted.");
    else {
      const target = {
        api: env.GITHUB_API_URL || "https://api.github.com",
        repository: env.GITHUB_REPOSITORY ?? "",
        pull: pr.number,
        token: inputs.githubToken,
      };
      // A pull request from a fork gets a read-only token. The check still counts.
      await upsertComment(target, comment, io.fetch).catch((err: unknown) =>
        warn(`Could not post the pull request comment (${err instanceof Error ? err.message : "error"}). It needs pull-requests: write. The result is in the job summary.`),
      );
    }
  }

  const { passed, summary } = audit.result;
  const outputs: Record<string, string> = {
    passed: String(passed),
    "vendor-count": String(summary.total_vendors),
    "violation-count": String(summary.error_count),
    "sarif-path": sarifPath,
    "pbom-path": pbomPath,
    "new-vendors-json": newDomains ? JSON.stringify(newDomains) : "",
  };
  if (env.GITHUB_OUTPUT) {
    const end = randomUUID();
    appendFileSync(env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}<<${end}\n${v}\n${end}\n`).join(""));
  }
  if (passed) return 0;
  const text = `${summary.error_count} policy violation(s). See the job summary.`;
  io.out(`::${inputs.failOnViolation ? "error" : "warning"} title=PolicyPeek::${text}`);
  return inputs.failOnViolation ? 1 : 0;
}
