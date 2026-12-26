// A team's policypeek.json, kept in chrome.storage.local and never sent anywhere.
// Same file and same meaning as the PolicyPeek CLI, for the rules a browser can check.
import { aliasTarget } from "./aliases.js";
import { BADGE_COPY } from "./badgeCopy.js";
import { isVerdict, PLANS } from "./plans.js";

export const POLICY_KEY = "teamPolicy";
export const BLOCKED = "Blocked by your team's PolicyPeek policy";
const MAX_LENGTH = 200_000;

// The verdict rules of POLICY_PRESETS in packages/core/src/evaluate.ts. A test keeps them equal.
export const PRESETS = {
  "strict-gdpr": { fail_on_status: ["not_compliant", "compliant_with_caveats", "unrated", "shared_domain_unverified"], fail_on_unverified_tier: true },
  "api-zero-training": { fail_on_status: ["not_compliant", "compliant_with_caveats"], fail_on_unverified_tier: false },
  "startup-default": { fail_on_status: ["not_compliant"], fail_on_unverified_tier: false },
  "dpa-required": { fail_on_status: ["not_compliant", "compliant_with_caveats"], fail_on_unverified_tier: false },
  "enterprise-audit": { fail_on_status: ["not_compliant", "compliant_with_caveats"], fail_on_unverified_tier: true },
};

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const bool = (v) => typeof v === "boolean";
const statuses = (v) => Array.isArray(v) && v.every(isVerdict);
const domains = (v) => Array.isArray(v) && v.every((d) => typeof d === "string" && DOMAIN.test(d));
const RULES = {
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
  max_retention_days: (v) => v === null || (Number.isInteger(v) && v >= 0),
  allow_domains: domains,
  deny_domains: domains,
};
const KEYS = ["$schema", "version", "context", "preset", "rules", "ignore_paths", "custom_mappings"];

/** Strict, like the CLI: a misspelled key would silently weaken the policy. */
export function parsePolicy(source) {
  const fail = (why) => {
    throw new Error(why);
  };
  if (source.length > MAX_LENGTH) fail("That file is too large.");
  let raw;
  try {
    raw = JSON.parse(source);
  } catch {
    fail("That isn't valid JSON.");
  }
  if (!isObject(raw)) fail("The policy must be a JSON object.");
  for (const key of Object.keys(raw)) if (!KEYS.includes(key)) fail(`Unknown key "${key.slice(0, 60)}".`);
  if (raw.version !== "1") fail('"version" must be "1".');
  if (raw.context !== undefined && !(typeof raw.context === "string" && Object.hasOwn(PLANS, raw.context))) fail(`"context" must be one of ${Object.keys(PLANS).join(", ")}.`);
  if (raw.preset !== undefined && !(typeof raw.preset === "string" && Object.hasOwn(PRESETS, raw.preset))) fail(`"preset" must be one of ${Object.keys(PRESETS).join(", ")}.`);
  if (raw.rules !== undefined && !isObject(raw.rules)) fail('"rules" must be an object.');
  for (const [key, value] of Object.entries(raw.rules ?? {})) {
    if (!Object.hasOwn(RULES, key)) fail(`Unknown rule "${key.slice(0, 60)}".`);
    if (!RULES[key](value)) fail(`Invalid value for rule "${key}".`);
  }
  // The CLI's default plan, so one file means the same thing in both places.
  return { ...raw, context: raw.context ?? "api_sdk" };
}

export async function loadPolicy() {
  return (await chrome.storage.local.get(POLICY_KEY))[POLICY_KEY] ?? null;
}

/** Rules in the file that this extension can't check, so the popup can say so. */
export function uncheckedRules(policy) {
  const rules = policy.rules ?? {};
  const strict = policy.preset === "strict-gdpr";
  // As in packages/core, dpa-required wants a DPA on business and API plans only.
  const dpa = strict || (policy.preset === "dpa-required" && ["business_team", "api_sdk"].includes(policy.context));
  return [
    (rules.fail_on_unknown ?? (strict || policy.preset === "enterprise-audit")) && "vendors PolicyPeek hasn't rated",
    rules.require_zero_data_retention && "zero data retention",
    (rules.require_dpa ?? dpa) && "DPA",
    rules.require_eu_data_residency && "EU data residency",
    typeof (rules.max_retention_days === undefined && strict ? 30 : rules.max_retention_days) === "number" && "retention limit",
  ].filter(Boolean);
}

/** The listed domain that covers a host: the host itself, a parent of it, or the domain it is an alias of. */
function covering(list, hostname) {
  const hosts = [hostname.toLowerCase().replace(/\.$/, ""), aliasTarget(hostname)].filter(Boolean).map((h) => `.${h}`);
  return (list ?? []).map((d) => d.toLowerCase().replace(/^www\./, "")).find((d) => hosts.some((h) => h.endsWith(`.${d}`)));
}

/**
 * Why the policy blocks this site, or null. A deny entry always wins, then an
 * allow entry passes, then the verdict for the team's plan decides.
 */
export function violation(policy, hostname, views) {
  if (!policy) return null;
  const { rules = {}, context } = policy;
  const denied = covering(rules.deny_domains, hostname);
  if (denied) return `${denied} is on your team's deny list.`;
  if (covering(rules.allow_domains, hostname)) return null;

  const view = views?.[context];
  // google.com and the like host many unrelated products, so a page there isn't one tool.
  if (!view || view.status === "shared_domain_unverified" || view.status === "not_ai_tool") return null;
  const preset = PRESETS[policy.preset ?? "startup-default"];
  if ((rules.fail_on_status ?? preset.fail_on_status).includes(view.status)) {
    const basis = view.verified ? "" : " (consumer verdict; this plan wasn't checked separately)";
    return `${PLANS[context]} plan: ${BADGE_COPY[view.status].label}${basis}.`;
  }
  if ((rules.fail_on_unverified_tier ?? preset.fail_on_unverified_tier) && !view.verified) {
    return `${PLANS[context]} plan: its terms haven't been checked separately.`;
  }
  return null;
}

/** Marks or clears a tab's toolbar badge. A symbol, so it doesn't rely on colour. */
export async function markTab(tabId, blocked, title) {
  await chrome.action.setBadgeText({ tabId, text: blocked ? "!" : "" });
  if (blocked) await chrome.action.setBadgeBackgroundColor({ tabId, color: "#b3261e" });
  await chrome.action.setTitle({ tabId, title: blocked ? BLOCKED : title });
}
