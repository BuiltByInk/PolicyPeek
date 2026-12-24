import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  POLICY_PRESETS,
  type ComplianceStatus,
  type PolicyConfig,
  type PolicyRulePreset,
  type PolicyRules,
  type UsageContext,
} from "../../core/src/index.ts";
import { CliError } from "./errors.ts";
import { isRecord, parseJsonc } from "./scanner/manifests.ts";

export const CONTEXTS: readonly UsageContext[] = ["api_sdk", "consumer_free", "paid_personal", "business_team"];
export const PRESETS = Object.keys(POLICY_PRESETS) as PolicyRulePreset[];
export const CONFIG_FILE = "policypeek.json";
const STATUSES: readonly ComplianceStatus[] = [
  "not_compliant", "compliant", "compliant_with_caveats", "unrated", "shared_domain_unverified", "not_ai_tool",
];

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const bool = (v: unknown) => typeof v === "boolean";
const statuses = (v: unknown) => Array.isArray(v) && v.every((s) => STATUSES.includes(s));
const domains = (v: unknown) => Array.isArray(v) && v.every((d) => typeof d === "string" && DOMAIN.test(d));

const RULES: Record<keyof PolicyRules, (v: unknown) => boolean> = {
  fail_on_status: statuses,
  warn_on_status: statuses,
  fail_on_unknown: bool,
  fail_on_unverified_tier: bool,
  require_zero_data_retention: bool,
  allow_enterprise_only_zdr: bool,
  require_dpa: bool,
  allow_enterprise_only_dpa: bool,
  require_eu_data_residency: bool,
  allow_enterprise_only_eu_residency: bool,
  max_retention_days: (v) => v === null || (Number.isInteger(v) && (v as number) >= 0),
  allow_domains: domains,
  deny_domains: domains,
};
const KEYS = ["$schema", "version", "context", "preset", "rules", "ignore_paths", "custom_mappings"];

export function parseContext(value: string): UsageContext {
  if (!CONTEXTS.includes(value as UsageContext)) throw new CliError(`Unknown context "${value}". Use one of: ${CONTEXTS.join(", ")}`);
  return value as UsageContext;
}
export function parsePreset(value: string): PolicyRulePreset {
  if (!PRESETS.includes(value as PolicyRulePreset)) throw new CliError(`Unknown preset "${value}". Use one of: ${PRESETS.join(", ")}`);
  return value as PolicyRulePreset;
}

/** Strict on purpose: a misspelled key would silently weaken the gate. */
export function validateConfig(raw: unknown, label = CONFIG_FILE): PolicyConfig {
  const fail = (why: string): never => {
    throw new CliError(`${label}: ${why}`);
  };
  if (!isRecord(raw)) return fail("must be a JSON object");
  for (const key of Object.keys(raw)) if (!KEYS.includes(key)) fail(`unknown key "${key}"`);
  if (raw.version !== "1") fail('"version" must be "1"');
  if (raw.context !== undefined && !CONTEXTS.includes(raw.context as UsageContext)) fail(`"context" must be one of ${CONTEXTS.join(", ")}`);
  if (raw.preset !== undefined && !PRESETS.includes(raw.preset as PolicyRulePreset)) fail(`"preset" must be one of ${PRESETS.join(", ")}`);
  if (raw.rules !== undefined) {
    if (!isRecord(raw.rules)) return fail('"rules" must be an object');
    for (const [key, value] of Object.entries(raw.rules)) {
      if (!Object.hasOwn(RULES, key)) fail(`unknown rule "${key}"`);
      if (!RULES[key as keyof PolicyRules](value)) fail(`invalid value for rule "${key}"`);
    }
  }
  if (raw.ignore_paths !== undefined && !(Array.isArray(raw.ignore_paths) && raw.ignore_paths.every((p) => typeof p === "string"))) {
    fail('"ignore_paths" must be an array of strings');
  }
  if (raw.custom_mappings !== undefined && !(isRecord(raw.custom_mappings) && domains(Object.values(raw.custom_mappings)))) {
    fail('"custom_mappings" must map identifiers to domains');
  }
  return { ...raw, version: "1", context: (raw.context as UsageContext) ?? "api_sdk" } as PolicyConfig;
}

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

/** "custom" once any rule is set, because the preset alone no longer explains the result. */
export function presetLabel(config: PolicyConfig): PolicyRulePreset | "custom" {
  return config.rules && Object.keys(config.rules).length > 0 ? "custom" : (config.preset ?? "startup-default");
}
