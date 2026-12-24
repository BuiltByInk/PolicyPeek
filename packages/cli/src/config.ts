import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { PolicyConfig } from "../../core/src/index.ts";
import { CliError } from "./errors.ts";
import { CONFIG_FILE, validateConfig } from "./policy.ts";
import { parseJsonc } from "./scanner/manifests.ts";

/** An explicit path must exist. The default one is optional. */
export function loadConfig(dir: string, explicit?: string): PolicyConfig {
  const path = explicit ? resolve(explicit) : join(dir, CONFIG_FILE);
  if (!existsSync(path)) {
    if (explicit) throw new CliError(`Config file not found: ${explicit}`);
    return { version: "1", context: "api_sdk" };
  }
  let raw: unknown;
  try {
    raw = parseJsonc(readFileSync(path, "utf8"));
  } catch {
    throw new CliError(`${explicit ?? CONFIG_FILE}: not valid JSON`);
  }
  return validateConfig(raw, explicit ?? CONFIG_FILE);
}
