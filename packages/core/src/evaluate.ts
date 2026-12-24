import type {
  ComplianceStatus,
  ContextEvaluation,
  PolicyConfig,
  PolicyEvaluationResult,
  PolicyRulePreset,
  PolicyRules,
  PolicyViolation,
  TierFeatureState,
  TierTrainingState,
  ToolRecordV2,
  UsageContext,
} from "./types.ts";

/**
 * Pure deterministic context evaluator.
 *
 * Sacred invariant:
 * - Never calls an LLM and never modifies `tools.compliance_status`.
 * - `shared_domain_unverified` and `not_ai_tool` always short-circuit.
 * - When verified `tool_tier_facts` exist for the requested `UsageContext`,
 *   derives the effective status deterministically from `trains_by_default`
 *   and `opt_out_available` using the exact same rules as `computeVerdict()`.
 * - When `tool_tier_facts` are missing for a non-default context (`api_sdk`,
 *   `business_team`, `paid_personal`), falls back transparently to the
 *   consumer baseline and emits a clear unverified-tier warning (never guesses).
 */
export function evaluateContext(
  tool: ToolRecordV2,
  context: UsageContext = "consumer_free",
): ContextEvaluation {
  const baseline = tool.compliance_status;
  const tierFacts = tool.tier_facts?.[context];
  const policyFacts = tool.policy_facts;

  const warnings: string[] = [];
  const reasons: string[] = [];

  if (tool.shared_domain || baseline === "shared_domain_unverified") {
    return {
      domain: tool.domain,
      name: tool.name,
      context,
      baseline_status: baseline,
      effective_status: "shared_domain_unverified",
      differs_from_baseline: false,
      tier_verified: false,
      trains_by_default: "unclear",
      opt_out_available: "unclear",
      opt_out_method: null,
      opt_out_url: null,
      zero_data_retention: "unclear",
      retention_days: null,
      dpa_available: "unclear",
      dpa_url: null,
      eu_data_residency: "unclear",
      reasons: [
        "Tool policy lives on a shared corporate domain; verdict cannot be scoped safely to one product without manual verification.",
      ],
      warnings: ["Shared corporate domain: check product-specific enterprise/API addendum directly."],
      source_urls: tool.source_urls,
      last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at,
    };
  }

  if (baseline === "not_ai_tool") {
    return {
      domain: tool.domain,
      name: tool.name,
      context,
      baseline_status: baseline,
      effective_status: "not_ai_tool",
      differs_from_baseline: false,
      tier_verified: true,
      trains_by_default: "not_applicable",
      opt_out_available: "not_applicable",
      opt_out_method: null,
      opt_out_url: null,
      zero_data_retention: "not_applicable",
      retention_days: null,
      dpa_available: "not_applicable",
      dpa_url: null,
      eu_data_residency: "not_applicable",
      reasons: ["Published policy shows no indication this is an AI/ML product."],
      warnings: [],
      source_urls: tool.source_urls,
      last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at,
    };
  }

  // Case 1: Verified per-tier facts exist for the requested usage context.
  if (tierFacts) {
    const effective = statusFromTierFacts(tierFacts.trains_by_default, tierFacts.opt_out_available);
    const differs = effective !== baseline;

    if (tierFacts.trains_by_default === "no") {
      reasons.push(`Verified ${context} policy states vendor does not train on customer data by default.`);
    } else if (tierFacts.trains_by_default === "yes" && tierFacts.opt_out_available === "yes") {
      reasons.push(`Verified ${context} policy trains by default, with a documented opt-out.`);
    } else if (tierFacts.trains_by_default === "yes") {
      reasons.push(`Verified ${context} policy trains by default with no documented opt-out.`);
    } else {
      reasons.push(`Verified ${context} policy is unclear or not applicable regarding default model training.`);
    }

    if (differs) {
      reasons.push(`Differs from baseline consumer verdict (${baseline} -> ${effective} on ${context}).`);
    }

    const mergedSources = dedupeStrings([tierFacts.source_url, ...tool.source_urls]);

    return {
      domain: tool.domain,
      name: tool.name,
      context,
      baseline_status: baseline,
      effective_status: effective,
      differs_from_baseline: differs,
      tier_verified: true,
      trains_by_default: tierFacts.trains_by_default,
      opt_out_available: tierFacts.opt_out_available,
      opt_out_method: tierFacts.opt_out_method,
      opt_out_url: tierFacts.opt_out_url,
      zero_data_retention: tierFacts.zero_data_retention,
      retention_days: tierFacts.retention_days,
      dpa_available: tierFacts.dpa_available,
      dpa_url: tierFacts.dpa_url,
      eu_data_residency: tierFacts.eu_data_residency,
      reasons,
      warnings,
      source_urls: mergedSources,
      last_verified_at: tierFacts.last_verified_at,
    };
  }

  // Case 2: No dedicated `tool_tier_facts` row for this context.
  // Fall back transparently to baseline `tools` + `tool_policy_facts` without guessing.
  const trainsByDefault: TierTrainingState =
    policyFacts?.trains_by_default ??
    (tool.trains_on_user_data === true
      ? "yes"
      : tool.trains_on_user_data === false
        ? "no"
        : "unclear");

  const optOutAvailable: TierTrainingState =
    trainsByDefault === "no"
      ? "not_applicable"
      : tool.opt_out_available === true
        ? "yes"
        : tool.opt_out_available === false
          ? "no"
          : policyFacts?.opt_out_available_on === "none"
            ? "no"
            : policyFacts?.opt_out_available_on === "free" ||
                policyFacts?.opt_out_available_on === "paid" ||
                policyFacts?.opt_out_available_on === "business"
              ? "yes"
              : "unclear";

  const zdr: TierFeatureState =
    policyFacts?.zero_data_retention_offered === "yes"
      ? "yes"
      : policyFacts?.zero_data_retention_offered === "no"
        ? "no"
        : "unclear";

  const tierVerified = context === "consumer_free";
  if (!tierVerified) {
    warnings.push(
      `No separately verified ${context} tier facts in catalog yet; falling back to baseline consumer verdict (${baseline}).`,
    );
    if (policyFacts?.business_plan_differs === "yes") {
      warnings.push(
        policyFacts.business_plan_note
          ? `Vendor notes business/API terms differ: ${policyFacts.business_plan_note}`
          : "Vendor indicates business/API terms differ from consumer terms; verify vendor API/DPA terms.",
      );
    }
  }

  reasons.push(
    tool.summary ??
      `Baseline catalog verdict is ${baseline} (checked ${tool.last_checked_at ?? "date unavailable"}).`,
  );

  return {
    domain: tool.domain,
    name: tool.name,
    context,
    baseline_status: baseline,
    effective_status: baseline,
    differs_from_baseline: false,
    tier_verified: tierVerified,
    trains_by_default: trainsByDefault,
    opt_out_available: optOutAvailable,
    opt_out_method: policyFacts?.opt_out_method ?? null,
    opt_out_url: policyFacts?.opt_out_url ?? null,
    zero_data_retention: zdr,
    retention_days: policyFacts?.retention_days ?? null,
    dpa_available: "unclear",
    dpa_url: null,
    eu_data_residency: "unclear",
    reasons,
    warnings,
    source_urls: tool.source_urls,
    last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at,
  };
}

function statusFromTierFacts(
  trains: TierTrainingState,
  optOut: TierTrainingState,
): ComplianceStatus {
  if (trains === "no") return "compliant";
  if (trains === "yes") {
    return optOut === "yes" ? "compliant_with_caveats" : "not_compliant";
  }
  return "unrated";
}

// ---------------------------------------------------------------------------
// Policy-as-Code Presets & Deterministic Rule Evaluation
// ---------------------------------------------------------------------------

/** Show this wherever a preset is offered or its result is reported. */
export const PRESET_NOTICE =
  "Presets are PolicyPeek training-policy guardrails, not legal certification. Passing one does not mean a vendor, or your use of it, complies with GDPR or any other law.";

/**
 * Named rule sets. They describe how strict the check is, not a legal finding.
 *
 * - `dpa-required`: no default training, and a DPA on business/API plans (see
 *   `resolvePolicyRules`). A DPA nobody has verified counts as missing. Unrated
 *   and unknown vendors only warn.
 * - `enterprise-audit`: no default training, no unverified plan, no unknown vendor.
 * - `strict-gdpr`: the older, broader preset. Also fails on unclear policies and
 *   retention over 30 days, and wants a DPA on every plan.
 */
export const POLICY_PRESETS: Record<PolicyRulePreset, PolicyRules> = {
  "strict-gdpr": {
    fail_on_status: [
      "not_compliant",
      "compliant_with_caveats",
      "unrated",
      "shared_domain_unverified",
    ],
    warn_on_status: [],
    fail_on_unknown: true,
    fail_on_unverified_tier: true,
    require_zero_data_retention: false,
    require_dpa: true,
    allow_enterprise_only_dpa: true,
    require_eu_data_residency: false,
    max_retention_days: 30,
    allow_domains: [],
    deny_domains: [],
  },
  "api-zero-training": {
    fail_on_status: ["not_compliant", "compliant_with_caveats"],
    warn_on_status: ["unrated", "shared_domain_unverified"],
    fail_on_unknown: false,
    fail_on_unverified_tier: false,
    require_zero_data_retention: false,
    require_dpa: false,
    require_eu_data_residency: false,
    max_retention_days: null,
    allow_domains: [],
    deny_domains: [],
  },
  "startup-default": {
    fail_on_status: ["not_compliant"],
    warn_on_status: [
      "compliant_with_caveats",
      "unrated",
      "shared_domain_unverified",
    ],
    fail_on_unknown: false,
    fail_on_unverified_tier: false,
    require_zero_data_retention: false,
    require_dpa: false,
    require_eu_data_residency: false,
    max_retention_days: null,
    allow_domains: [],
    deny_domains: [],
  },
  "dpa-required": {
    fail_on_status: ["not_compliant", "compliant_with_caveats"],
    warn_on_status: ["unrated", "shared_domain_unverified"],
    fail_on_unknown: false,
    fail_on_unverified_tier: false,
    require_zero_data_retention: false,
    require_dpa: true,
    allow_enterprise_only_dpa: true,
    require_eu_data_residency: false,
    max_retention_days: null,
    allow_domains: [],
    deny_domains: [],
  },
  "enterprise-audit": {
    fail_on_status: ["not_compliant", "compliant_with_caveats"],
    warn_on_status: ["unrated", "shared_domain_unverified"],
    fail_on_unknown: true,
    fail_on_unverified_tier: true,
    require_zero_data_retention: false,
    require_dpa: false,
    require_eu_data_residency: false,
    max_retention_days: null,
    allow_domains: [],
    deny_domains: [],
  },
};

/** Vendors publish DPAs for business and API customers, not for personal plans. */
const DPA_CONTEXTS: readonly UsageContext[] = ["business_team", "api_sdk"];

/** Without a `context`, `dpa-required` keeps its DPA rule. */
export function resolvePolicyRules(
  config: Pick<PolicyConfig, "preset" | "rules"> & Partial<Pick<PolicyConfig, "context">>,
): PolicyRules {
  const preset = config.preset ?? "startup-default";
  const base = { ...POLICY_PRESETS[preset] };
  if (preset === "dpa-required" && config.context && !DPA_CONTEXTS.includes(config.context)) {
    base.require_dpa = false;
  }
  return {
    ...base,
    ...config.rules,
    fail_on_status: config.rules?.fail_on_status ?? base.fail_on_status,
    warn_on_status: config.rules?.warn_on_status ?? base.warn_on_status ?? [],
    allow_domains: (config.rules?.allow_domains ?? base.allow_domains ?? []).map((d) =>
      d.toLowerCase().trim(),
    ),
    deny_domains: (config.rules?.deny_domains ?? base.deny_domains ?? []).map((d) =>
      d.toLowerCase().trim(),
    ),
  };
}

export function evaluatePolicyRules(
  evaluations: ContextEvaluation[],
  unknownDomains: string[],
  config: Pick<PolicyConfig, "context" | "preset" | "rules">,
): PolicyEvaluationResult {
  const rules = resolvePolicyRules(config);
  const allowSet = new Set(rules.allow_domains ?? []);
  const denySet = new Set(rules.deny_domains ?? []);
  const failStatuses = new Set(rules.fail_on_status);
  const warnStatuses = new Set(rules.warn_on_status ?? []);

  const violations: PolicyViolation[] = [];

  for (const ev of evaluations) {
    const domain = ev.domain.toLowerCase();
    const primarySource = ev.source_urls[0] ?? null;

    if (denySet.has(domain)) {
      violations.push({
        rule_id: "policypeek/deny-domain",
        severity: "error",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) is explicitly listed in deny_domains.`,
        remediation: `Remove ${ev.name} from your stack or update policypeek.json.`,
        source_url: primarySource,
      });
      continue;
    }

    if (allowSet.has(domain)) {
      continue;
    }

    if (ev.effective_status === "not_ai_tool") {
      continue;
    }

    if (failStatuses.has(ev.effective_status)) {
      violations.push({
        rule_id: `policypeek/status-${ev.effective_status}`,
        severity: "error",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) has effective ${ev.context} status '${ev.effective_status}'.`,
        remediation: remediationFor(ev),
        source_url: primarySource,
      });
    } else if (warnStatuses.has(ev.effective_status)) {
      violations.push({
        rule_id: `policypeek/status-${ev.effective_status}`,
        severity: "warning",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) has effective ${ev.context} status '${ev.effective_status}'.`,
        remediation: remediationFor(ev),
        source_url: primarySource,
      });
    }

    if (rules.fail_on_unverified_tier && !ev.tier_verified) {
      violations.push({
        rule_id: "policypeek/unverified-tier",
        severity: "error",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) lacks verified ${ev.context} tier facts in PolicyPeek.`,
        remediation: `Verify ${ev.name}'s ${ev.context} terms manually or add an explicit allow_domains entry with internal sign-off.`,
        source_url: primarySource,
      });
    }

    if (rules.require_zero_data_retention) {
      const ok =
        ev.zero_data_retention === "yes" ||
        (rules.allow_enterprise_only_zdr === true &&
          ev.zero_data_retention === "enterprise_only");
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-zdr",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) zero_data_retention is '${ev.zero_data_retention}' for ${ev.context}.`,
          remediation: "Switch to a Zero Data Retention (ZDR) tier or an alternative ZDR-verified provider.",
          source_url: primarySource,
        });
      }
    }

    if (rules.require_dpa) {
      const ok =
        ev.dpa_available === "yes" ||
        (rules.allow_enterprise_only_dpa === true &&
          ev.dpa_available === "enterprise_only");
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-dpa",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) DPA availability is '${ev.dpa_available}' for ${ev.context}.`,
          remediation: "Execute a vendor Data Processing Addendum (DPA) or choose a provider with a published DPA.",
          source_url: ev.dpa_url ?? primarySource,
        });
      }
    }

    if (rules.require_eu_data_residency) {
      const ok =
        ev.eu_data_residency === "yes" ||
        (rules.allow_enterprise_only_eu_residency === true &&
          ev.eu_data_residency === "enterprise_only");
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-eu-residency",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) EU data residency is '${ev.eu_data_residency}' for ${ev.context}.`,
          remediation: "Enable EU regional endpoints/residency or migrate to an EU-resident AI provider.",
          source_url: primarySource,
        });
      }
    }

    if (
      typeof rules.max_retention_days === "number" &&
      ev.retention_days !== null &&
      ev.retention_days > rules.max_retention_days
    ) {
      violations.push({
        rule_id: "policypeek/max-retention-days",
        severity: "error",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) states ${ev.retention_days}-day retention, exceeding max_retention_days (${rules.max_retention_days}).`,
        remediation: "Configure shorter retention / ZDR with the vendor or adjust policy limits.",
        source_url: primarySource,
      });
    }
  }

  for (const unknownDomain of unknownDomains) {
    const normalized = unknownDomain.toLowerCase();
    if (allowSet.has(normalized)) continue;
    violations.push({
      rule_id: "policypeek/unknown-vendor",
      severity: rules.fail_on_unknown ? "error" : "warning",
      domain: normalized,
      tool_name: normalized,
      message: `${normalized} is not yet rated in the PolicyPeek catalog.`,
      remediation: `Submit ${normalized}'s privacy policy via 'policypeek lookup ${normalized}' or https://getpolicypeek.com/tools/.`,
      source_url: null,
    });
  }

  const countStatus = (s: ComplianceStatus) =>
    evaluations.filter((e) => e.effective_status === s).length;
  const errorCount = violations.filter((v) => v.severity === "error").length;
  const warningCount = violations.filter((v) => v.severity === "warning").length;

  return {
    passed: errorCount === 0,
    context: config.context,
    summary: {
      total_vendors: evaluations.length + unknownDomains.length,
      compliant: countStatus("compliant"),
      compliant_with_caveats: countStatus("compliant_with_caveats"),
      not_compliant: countStatus("not_compliant"),
      unrated: countStatus("unrated"),
      shared_domain_unverified: countStatus("shared_domain_unverified"),
      unknown: unknownDomains.length,
      error_count: errorCount,
      warning_count: warningCount,
    },
    evaluations,
    unknown_domains: [...unknownDomains],
    violations,
  };
}

function remediationFor(ev: ContextEvaluation): string {
  if (ev.effective_status === "compliant_with_caveats") {
    if (ev.opt_out_url) {
      return `Exercise the vendor opt-out at ${ev.opt_out_url}${ev.opt_out_method ? ` (${ev.opt_out_method})` : ""}, or switch to a non-training API/business plan.`;
    }
    if (ev.opt_out_method) {
      return `Exercise opt-out: ${ev.opt_out_method}`;
    }
    return "Exercise the vendor's documented training opt-out or upgrade to a non-training business/API plan.";
  }
  if (ev.effective_status === "not_compliant") {
    return "Do not send sensitive or personal data; replace with a non-training provider (use PolicyPeek MCP `search_safe_alternatives`).";
  }
  if (ev.effective_status === "shared_domain_unverified") {
    return "Review the product-specific privacy addendum manually before sending sensitive data.";
  }
  return "Review the vendor's published privacy policy or request a fresh PolicyPeek check.";
}

function dedupeStrings(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}
