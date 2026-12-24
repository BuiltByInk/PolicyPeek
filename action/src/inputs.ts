import { CliError, parseContext, parsePreset } from "../../packages/cli/src/index.ts";
import type { PolicyConfig } from "../../packages/core/src/index.ts";

export interface Inputs {
  path: string;
  config: string;
  context: PolicyConfig["context"] | undefined;
  preset: PolicyConfig["preset"];
  failOnViolation: boolean;
  commentOnPr: boolean;
  sarifFile: string;
  pbomFile: string;
  offline: boolean;
  apiBase: string;
  apiKey: string;
  signPbom: boolean;
  githubToken: string;
}
export const DEFAULT_CONFIG = "policypeek.json";

export function readInputs(env: Record<string, string | undefined>): Inputs {
  const get = (name: string) => (env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
  const flag = (name: string, fallback: boolean) => {
    const v = get(name).toLowerCase();
    if (v === "") return fallback;
    // A typo here could switch the gate off, so only two spellings are accepted.
    if (v !== "true" && v !== "false") throw new CliError(`Input ${name} must be true or false`);
    return v === "true";
  };
  const inputs: Inputs = {
    path: get("path") || ".",
    config: get("config") || DEFAULT_CONFIG,
    context: get("context") ? parseContext(get("context")) : undefined,
    preset: get("preset") ? parsePreset(get("preset")) : undefined,
    failOnViolation: flag("fail-on-violation", true),
    commentOnPr: flag("comment-on-pr", true),
    sarifFile: get("sarif-file"),
    pbomFile: get("pbom-file"),
    offline: flag("offline", false),
    apiBase: get("api-base") || "https://api.getpolicypeek.com",
    apiKey: get("api-key"),
    signPbom: flag("sign-pbom", false),
    githubToken: get("github-token"),
  };
  if (inputs.signPbom && inputs.offline) throw new CliError("sign-pbom needs the live catalog, so it cannot be used with offline: true");
  if (inputs.signPbom && !inputs.apiKey) throw new CliError("sign-pbom needs api-key, a Pro API key");
  return inputs;
}
