// src/main.ts
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync as existsSync3, readFileSync as readFileSync3, realpathSync as realpathSync2, statSync as statSync2 } from "node:fs";
import { basename, join as join4, relative as relative2, sep as sep2 } from "node:path";

// ../packages/core/src/types.ts
var AI_PBOM_SPEC_VERSION = "policypeek.ai-pbom/v1";

// ../packages/core/src/evaluate.ts
function evaluateContext(tool, context = "consumer_free") {
  const baseline = tool.compliance_status;
  const tierFacts = tool.tier_facts?.[context];
  const policyFacts = tool.policy_facts;
  const warnings = [];
  const reasons = [];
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
        "Tool policy lives on a shared corporate domain; verdict cannot be scoped safely to one product without manual verification."
      ],
      warnings: ["Shared corporate domain: check product-specific enterprise/API addendum directly."],
      source_urls: tool.source_urls,
      last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at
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
      last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at
    };
  }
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
      last_verified_at: tierFacts.last_verified_at
    };
  }
  const trainsByDefault = policyFacts?.trains_by_default ?? (tool.trains_on_user_data === true ? "yes" : tool.trains_on_user_data === false ? "no" : "unclear");
  const optOutAvailable = trainsByDefault === "no" ? "not_applicable" : tool.opt_out_available === true ? "yes" : tool.opt_out_available === false ? "no" : policyFacts?.opt_out_available_on === "none" ? "no" : policyFacts?.opt_out_available_on === "free" || policyFacts?.opt_out_available_on === "paid" || policyFacts?.opt_out_available_on === "business" ? "yes" : "unclear";
  const zdr = policyFacts?.zero_data_retention_offered === "yes" ? "yes" : policyFacts?.zero_data_retention_offered === "no" ? "no" : "unclear";
  const tierVerified = context === "consumer_free";
  if (!tierVerified) {
    warnings.push(
      `No separately verified ${context} tier facts in catalog yet; falling back to baseline consumer verdict (${baseline}).`
    );
    if (policyFacts?.business_plan_differs === "yes") {
      warnings.push(
        policyFacts.business_plan_note ? `Vendor notes business/API terms differ: ${policyFacts.business_plan_note}` : "Vendor indicates business/API terms differ from consumer terms; verify vendor API/DPA terms."
      );
    }
  }
  reasons.push(
    tool.summary ?? `Baseline catalog verdict is ${baseline} (checked ${tool.last_checked_at ?? "date unavailable"}).`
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
    last_verified_at: policyFacts?.last_verified_at ?? tool.last_checked_at
  };
}
function statusFromTierFacts(trains, optOut) {
  if (trains === "no") return "compliant";
  if (trains === "yes") {
    return optOut === "yes" ? "compliant_with_caveats" : "not_compliant";
  }
  return "unrated";
}
var POLICY_PRESETS = {
  "strict-gdpr": {
    fail_on_status: [
      "not_compliant",
      "compliant_with_caveats",
      "unrated",
      "shared_domain_unverified"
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
    deny_domains: []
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
    deny_domains: []
  },
  "startup-default": {
    fail_on_status: ["not_compliant"],
    warn_on_status: [
      "compliant_with_caveats",
      "unrated",
      "shared_domain_unverified"
    ],
    fail_on_unknown: false,
    fail_on_unverified_tier: false,
    require_zero_data_retention: false,
    require_dpa: false,
    require_eu_data_residency: false,
    max_retention_days: null,
    allow_domains: [],
    deny_domains: []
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
    deny_domains: []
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
    deny_domains: []
  }
};
var DPA_CONTEXTS = ["business_team", "api_sdk"];
function resolvePolicyRules(config) {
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
    allow_domains: (config.rules?.allow_domains ?? base.allow_domains ?? []).map(
      (d) => d.toLowerCase().trim()
    ),
    deny_domains: (config.rules?.deny_domains ?? base.deny_domains ?? []).map(
      (d) => d.toLowerCase().trim()
    )
  };
}
function evaluatePolicyRules(evaluations, unknownDomains, config) {
  const rules = resolvePolicyRules(config);
  const allowSet = new Set(rules.allow_domains ?? []);
  const denySet = new Set(rules.deny_domains ?? []);
  const failStatuses = new Set(rules.fail_on_status);
  const warnStatuses = new Set(rules.warn_on_status ?? []);
  const violations = [];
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
        source_url: primarySource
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
        source_url: primarySource
      });
    } else if (warnStatuses.has(ev.effective_status)) {
      violations.push({
        rule_id: `policypeek/status-${ev.effective_status}`,
        severity: "warning",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) has effective ${ev.context} status '${ev.effective_status}'.`,
        remediation: remediationFor(ev),
        source_url: primarySource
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
        source_url: primarySource
      });
    }
    if (rules.require_zero_data_retention) {
      const ok = ev.zero_data_retention === "yes" || rules.allow_enterprise_only_zdr === true && ev.zero_data_retention === "enterprise_only";
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-zdr",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) zero_data_retention is '${ev.zero_data_retention}' for ${ev.context}.`,
          remediation: "Switch to a Zero Data Retention (ZDR) tier or an alternative ZDR-verified provider.",
          source_url: primarySource
        });
      }
    }
    if (rules.require_dpa) {
      const ok = ev.dpa_available === "yes" || rules.allow_enterprise_only_dpa === true && ev.dpa_available === "enterprise_only";
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-dpa",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) DPA availability is '${ev.dpa_available}' for ${ev.context}.`,
          remediation: "Execute a vendor Data Processing Addendum (DPA) or choose a provider with a published DPA.",
          source_url: ev.dpa_url ?? primarySource
        });
      }
    }
    if (rules.require_eu_data_residency) {
      const ok = ev.eu_data_residency === "yes" || rules.allow_enterprise_only_eu_residency === true && ev.eu_data_residency === "enterprise_only";
      if (!ok) {
        violations.push({
          rule_id: "policypeek/require-eu-residency",
          severity: "error",
          domain: ev.domain,
          tool_name: ev.name,
          message: `${ev.name} (${ev.domain}) EU data residency is '${ev.eu_data_residency}' for ${ev.context}.`,
          remediation: "Enable EU regional endpoints/residency or migrate to an EU-resident AI provider.",
          source_url: primarySource
        });
      }
    }
    if (typeof rules.max_retention_days === "number" && ev.retention_days !== null && ev.retention_days > rules.max_retention_days) {
      violations.push({
        rule_id: "policypeek/max-retention-days",
        severity: "error",
        domain: ev.domain,
        tool_name: ev.name,
        message: `${ev.name} (${ev.domain}) states ${ev.retention_days}-day retention, exceeding max_retention_days (${rules.max_retention_days}).`,
        remediation: "Configure shorter retention / ZDR with the vendor or adjust policy limits.",
        source_url: primarySource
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
      source_url: null
    });
  }
  const countStatus = (s) => evaluations.filter((e) => e.effective_status === s).length;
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
      warning_count: warningCount
    },
    evaluations,
    unknown_domains: [...unknownDomains],
    violations
  };
}
function remediationFor(ev) {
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
function dedupeStrings(items) {
  return [...new Set(items.filter(Boolean))];
}

// ../packages/core/src/pbom.ts
var DEFAULT_PBOM_DISCLAIMER = "Generated from PolicyPeek's deterministic evaluation of published vendor privacy policies. Informational only; not legal advice.";
function buildAiPbomV1(input) {
  const detectionByDomain = /* @__PURE__ */ new Map();
  for (const d of input.detectedVendors ?? []) {
    detectionByDomain.set(d.domain.toLowerCase(), d);
  }
  const vendors = [];
  for (const ev of input.evaluationResult.evaluations) {
    const det = detectionByDomain.get(ev.domain.toLowerCase());
    vendors.push({
      domain: ev.domain,
      name: ev.name,
      in_catalog: true,
      baseline_status: ev.baseline_status,
      effective_status: ev.effective_status,
      tier_verified: ev.tier_verified,
      trains_by_default: ev.trains_by_default,
      opt_out_available: ev.opt_out_available,
      opt_out_url: ev.opt_out_url,
      zero_data_retention: ev.zero_data_retention,
      retention_days: ev.retention_days,
      dpa_available: ev.dpa_available,
      dpa_url: ev.dpa_url,
      eu_data_residency: ev.eu_data_residency,
      source_urls: ev.source_urls,
      last_verified_at: ev.last_verified_at,
      detected_via: det?.sources ?? []
    });
  }
  for (const domain of input.evaluationResult.unknown_domains) {
    const det = detectionByDomain.get(domain.toLowerCase());
    vendors.push({
      domain,
      name: det?.inferred_name ?? domain,
      in_catalog: false,
      baseline_status: "unknown",
      effective_status: "unknown",
      tier_verified: false,
      trains_by_default: "unclear",
      opt_out_available: "unclear",
      opt_out_url: null,
      zero_data_retention: "unclear",
      retention_days: null,
      dpa_available: "unclear",
      dpa_url: null,
      eu_data_residency: "unclear",
      source_urls: [],
      last_verified_at: null,
      detected_via: det?.sources ?? []
    });
  }
  vendors.sort((a, b) => a.domain.localeCompare(b.domain));
  const payload = {
    spec_version: AI_PBOM_SPEC_VERSION,
    generated_at: input.generatedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
    project: {
      name: input.projectName,
      repository: input.repository ?? null,
      commit_sha: input.commitSha ?? null
    },
    evaluation_context: input.evaluationResult.context,
    policy_preset: input.policyPreset,
    policy_passed: input.evaluationResult.passed,
    catalog_snapshot_date: input.catalogSnapshotDate,
    summary: input.evaluationResult.summary,
    vendors,
    violations: input.evaluationResult.violations,
    disclaimer: DEFAULT_PBOM_DISCLAIMER
  };
  return { payload };
}

// ../packages/core/src/registry/catalog-fingerprints.json
var catalog_fingerprints_default = {
  schema_version: "1.0.0",
  generated_at: "2026-12-24T00:00:00.000Z",
  entries: [
    {
      domain: "abacus.ai",
      name: "Abacus.AI",
      category: "llm-api",
      default_context: "api_sdk",
      pypi: ["abacusai"],
      env_keys: ["ABACUS_API_KEY"],
      api_hosts: ["api.abacus.ai"]
    },
    {
      domain: "ahrefs.com",
      name: "Ahrefs",
      category: "writing-marketing",
      default_context: "api_sdk",
      env_keys: ["AHREFS_API_KEY"],
      api_hosts: ["api.ahrefs.com"],
      mcp_servers: ["@ahrefs/mcp"]
    },
    {
      domain: "amazon.com",
      name: "Amazon Q Developer",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@aws-sdk/client-qbusiness"]
    },
    {
      domain: "apollo.io",
      name: "Apollo.io",
      category: "writing-marketing",
      default_context: "api_sdk",
      env_keys: ["APOLLO_IO_API_KEY"],
      api_hosts: ["api.apollo.io"]
    },
    {
      domain: "asana.com",
      name: "Asana AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["asana"],
      pypi: ["asana"],
      rubygems: ["asana"],
      composer: ["asana/asana"],
      env_keys: ["ASANA_ACCESS_TOKEN"],
      api_hosts: ["app.asana.com", "mcp.asana.com"],
      mcp_servers: ["https://mcp.asana.com/sse"]
    },
    {
      domain: "base44.com",
      name: "Base44",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@base44/sdk", "base44"]
    },
    {
      domain: "bolt.new",
      name: "Bolt.new",
      category: "coding-assistant",
      default_context: "api_sdk"
    },
    {
      domain: "buffer.com",
      name: "Buffer",
      category: "writing-marketing",
      default_context: "api_sdk"
    },
    {
      domain: "canva.com",
      name: "Canva Magic Studio",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["@canva/cli", "@canva/app-ui-kit", "@canva/design"],
      env_keys: ["CANVA_CLIENT_ID", "CANVA_CLIENT_SECRET"],
      api_hosts: ["api.canva.com", "mcp.canva.com"],
      mcp_servers: ["https://mcp.canva.com/mcp"]
    },
    {
      domain: "claude.com",
      name: "Claude",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["@anthropic-ai/sdk", "@anthropic-ai/claude-code", "@anthropic-ai/claude-agent-sdk", "@ai-sdk/anthropic", "@langchain/anthropic"],
      pypi: ["anthropic", "claude-agent-sdk", "langchain-anthropic", "llama-index-llms-anthropic"],
      go: ["github.com/anthropics/anthropic-sdk-go"],
      cargo: ["anthropic", "anthropic-sdk", "misanthropy"],
      rubygems: ["anthropic"],
      composer: ["anthropic-ai/sdk", "mozex/anthropic-php"],
      env_keys: ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN"],
      api_hosts: ["api.anthropic.com"]
    },
    {
      domain: "cohere.com",
      name: "Cohere",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["cohere-ai", "@ai-sdk/cohere", "@langchain/cohere"],
      pypi: ["cohere", "langchain-cohere"],
      go: ["github.com/cohere-ai/cohere-go/v2"],
      cargo: ["cohere-rust"],
      rubygems: ["cohere-ruby"],
      env_keys: ["COHERE_API_KEY", "CO_API_KEY"],
      api_hosts: ["api.cohere.com", "api.cohere.ai"]
    },
    {
      domain: "copy.ai",
      name: "Copy.ai",
      category: "writing-marketing",
      default_context: "api_sdk",
      api_hosts: ["api.copy.ai"]
    },
    {
      domain: "cursor.com",
      name: "Grok Build desktop app (formerly Cursor)",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@cursor/sdk"],
      env_keys: ["CURSOR_API_KEY"],
      api_hosts: ["api.cursor.com"]
    },
    {
      domain: "deepl.com",
      name: "DeepL",
      category: "translation",
      default_context: "api_sdk",
      npm: ["deepl-node"],
      pypi: ["deepl"],
      cargo: ["deepl"],
      rubygems: ["deepl-rb"],
      composer: ["deeplcom/deepl-php"],
      env_keys: ["DEEPL_AUTH_KEY", "DEEPL_API_KEY"],
      api_hosts: ["api.deepl.com", "api-free.deepl.com"],
      mcp_servers: ["deepl-mcp-server"]
    },
    {
      domain: "deepseek.com",
      name: "DeepSeek",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["@ai-sdk/deepseek", "@langchain/deepseek"],
      pypi: ["langchain-deepseek"],
      env_keys: ["DEEPSEEK_API_KEY"],
      api_hosts: ["api.deepseek.com"]
    },
    {
      domain: "descript.com",
      name: "Descript",
      category: "audio-voice",
      default_context: "api_sdk"
    },
    {
      domain: "duckduckgo.com",
      name: "Duck.ai (DuckDuckGo AI Chat)",
      category: "llm-api",
      default_context: "api_sdk"
    },
    {
      domain: "dust.tt",
      name: "Dust",
      category: "automation-agents",
      default_context: "api_sdk",
      npm: ["@dust-tt/client", "@dust-tt/dust-cli"],
      env_keys: ["DUST_API_KEY", "DUST_WORKSPACE_ID"]
    },
    {
      domain: "elevenlabs.io",
      name: "ElevenLabs",
      category: "audio-voice",
      default_context: "api_sdk",
      npm: ["elevenlabs", "@elevenlabs/elevenlabs-js", "@elevenlabs/client", "@elevenlabs/react", "@elevenlabs/react-native", "@ai-sdk/elevenlabs"],
      pypi: ["elevenlabs"],
      cargo: ["elevenlabs_rs"],
      rubygems: ["elevenlabs"],
      env_keys: ["ELEVENLABS_API_KEY", "ELEVEN_API_KEY", "XI_API_KEY"],
      api_hosts: ["api.elevenlabs.io"],
      mcp_servers: ["elevenlabs-mcp"]
    },
    {
      domain: "figma.com",
      name: "Figma AI",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["@figma/rest-api-spec", "@figma/plugin-typings", "@figma/code-connect"],
      env_keys: ["FIGMA_API_KEY", "FIGMA_ACCESS_TOKEN"],
      api_hosts: ["api.figma.com", "mcp.figma.com"],
      mcp_servers: ["https://mcp.figma.com/mcp", "figma-developer-mcp"]
    },
    {
      domain: "fireflies.ai",
      name: "Fireflies.ai",
      category: "meetings-notes",
      default_context: "api_sdk",
      env_keys: ["FIREFLIES_API_KEY"],
      api_hosts: ["api.fireflies.ai"]
    },
    {
      domain: "frase.io",
      name: "Frase",
      category: "writing-marketing",
      default_context: "api_sdk"
    },
    {
      domain: "freshdesk.com",
      name: "Freshdesk Freddy",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["freshdesk-api"],
      pypi: ["python-freshdesk"],
      env_keys: ["FRESHDESK_API_KEY"]
    },
    {
      domain: "github.com",
      name: "GitHub Copilot",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@github/copilot", "@github/copilot-sdk", "@github/copilot-language-server"],
      pypi: ["github-copilot-sdk"],
      go: ["github.com/github/copilot-sdk/go"],
      env_keys: ["COPILOT_GITHUB_TOKEN"],
      api_hosts: ["api.githubcopilot.com"]
    },
    {
      domain: "google.com",
      name: "Gemini",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["@google/genai", "@google/generative-ai", "@google/gemini-cli", "@ai-sdk/google", "@langchain/google-genai"],
      pypi: ["google-genai", "google-generativeai", "langchain-google-genai"],
      go: ["google.golang.org/genai", "github.com/google/generative-ai-go"],
      cargo: ["gemini-rust", "google-generative-ai-rs"],
      rubygems: ["gemini-ai"],
      composer: ["google-gemini-php/client"],
      env_keys: ["GEMINI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"],
      api_hosts: ["generativelanguage.googleapis.com"]
    },
    {
      domain: "grammarly.com",
      name: "Grammarly",
      category: "writing-marketing",
      default_context: "api_sdk",
      npm: ["@grammarly/editor-sdk"],
      env_keys: ["GRAMMARLY_CLIENT_ID"],
      api_hosts: ["api.grammarly.com"]
    },
    {
      domain: "granola.ai",
      name: "Granola",
      category: "meetings-notes",
      default_context: "api_sdk"
    },
    {
      domain: "harvey.ai",
      name: "Harvey",
      category: "productivity-saas",
      default_context: "api_sdk"
    },
    {
      domain: "heygen.com",
      name: "HeyGen",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["@heygen/streaming-avatar", "@heygen/liveavatar-web-sdk"],
      env_keys: ["HEYGEN_API_KEY"],
      api_hosts: ["api.heygen.com", "mcp.heygen.com"]
    },
    {
      domain: "hubspot.com",
      name: "HubSpot",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@hubspot/api-client", "@hubspot/cli"],
      pypi: ["hubspot-api-client"],
      rubygems: ["hubspot-api-client"],
      composer: ["hubspot/api-client"],
      env_keys: ["HUBSPOT_ACCESS_TOKEN", "HUBSPOT_API_KEY"],
      api_hosts: ["api.hubapi.com", "mcp.hubspot.com"],
      mcp_servers: ["@hubspot/mcp-server"]
    },
    {
      domain: "ideogram.ai",
      name: "Ideogram",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["IDEOGRAM_API_KEY"],
      api_hosts: ["api.ideogram.ai"]
    },
    {
      domain: "intercom.com",
      name: "Intercom Fin",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["intercom-client", "@intercom/messenger-js-sdk"],
      pypi: ["python-intercom"],
      go: ["github.com/intercom/intercom-go"],
      rubygems: ["intercom"],
      composer: ["intercom/intercom-php"],
      env_keys: ["INTERCOM_ACCESS_TOKEN"],
      api_hosts: ["api.intercom.io", "mcp.intercom.com"],
      mcp_servers: ["https://mcp.intercom.com/mcp"]
    },
    {
      domain: "invideo.io",
      name: "InVideo",
      category: "design-media",
      default_context: "api_sdk"
    },
    {
      domain: "jasper.ai",
      name: "Jasper",
      category: "writing-marketing",
      default_context: "api_sdk",
      env_keys: ["JASPER_API_KEY"],
      api_hosts: ["api.jasper.ai"]
    },
    {
      domain: "jetbrains.com",
      name: "JetBrains AI Assistant",
      category: "coding-assistant",
      default_context: "api_sdk",
      mcp_servers: ["@jetbrains/mcp-proxy"]
    },
    {
      domain: "kagi.com",
      name: "Kagi",
      category: "search-research",
      default_context: "api_sdk",
      pypi: ["kagiapi"],
      env_keys: ["KAGI_API_KEY"],
      mcp_servers: ["kagimcp", "kagi-mcp"]
    },
    {
      domain: "kimi.com",
      name: "Kimi",
      category: "llm-api",
      default_context: "api_sdk",
      pypi: ["kimi-cli"],
      env_keys: ["MOONSHOT_API_KEY", "KIMI_API_KEY"],
      api_hosts: ["api.moonshot.ai", "api.moonshot.cn"]
    },
    {
      domain: "kling.ai",
      name: "Kling AI",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["@ai-sdk/klingai"],
      env_keys: ["KLINGAI_ACCESS_KEY", "KLINGAI_SECRET_KEY"],
      api_hosts: ["api.klingai.com"]
    },
    {
      domain: "lovable.dev",
      name: "Lovable",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["lovable-tagger", "@lovable.dev/cloud-auth-js"],
      env_keys: ["LOVABLE_API_KEY"],
      api_hosts: ["ai.gateway.lovable.dev"]
    },
    {
      domain: "lumalabs.ai",
      name: "Luma AI (Dream Machine)",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["lumaai", "@ai-sdk/luma"],
      pypi: ["lumaai"],
      env_keys: ["LUMAAI_API_KEY", "LUMA_API_KEY"],
      api_hosts: ["api.lumalabs.ai"]
    },
    {
      domain: "mailchimp.com",
      name: "Mailchimp",
      category: "writing-marketing",
      default_context: "api_sdk",
      npm: ["@mailchimp/mailchimp_marketing", "@mailchimp/mailchimp_transactional"],
      pypi: ["mailchimp-marketing", "mailchimp-transactional"],
      rubygems: ["MailchimpMarketing"],
      composer: ["mailchimp/marketing"],
      env_keys: ["MAILCHIMP_API_KEY"],
      api_hosts: ["api.mailchimp.com"]
    },
    {
      domain: "meshy.ai",
      name: "Meshy",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["MESHY_API_KEY"],
      api_hosts: ["api.meshy.ai"],
      mcp_servers: ["@meshy-ai/meshy-mcp-server"]
    },
    {
      domain: "microsoft.com",
      name: "Microsoft Copilot",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["@microsoft/agents-copilotstudio-client"]
    },
    {
      domain: "midjourney.com",
      name: "Midjourney",
      category: "design-media",
      default_context: "api_sdk"
    },
    {
      domain: "miro.com",
      name: "Miro",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@mirohq/miro-api", "@mirohq/websdk-types"],
      pypi: ["miro-api"],
      env_keys: ["MIRO_ACCESS_TOKEN"],
      api_hosts: ["api.miro.com", "mcp.miro.com"]
    },
    {
      domain: "mistral.ai",
      name: "Mistral Vibe (formerly Le Chat)",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["@mistralai/mistralai", "@ai-sdk/mistral", "@langchain/mistralai"],
      pypi: ["mistralai", "langchain-mistralai"],
      go: ["github.com/gage-technologies/mistral-go"],
      cargo: ["mistralai-client"],
      rubygems: ["mistral-ai"],
      env_keys: ["MISTRAL_API_KEY"],
      api_hosts: ["api.mistral.ai", "codestral.mistral.ai"]
    },
    {
      domain: "moises.ai",
      name: "Moises",
      category: "audio-voice",
      default_context: "api_sdk"
    },
    {
      domain: "monday.com",
      name: "Monday.com AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["monday-sdk-js", "@mondaydotcomorg/api", "@mondaydotcomorg/agent-toolkit"],
      pypi: ["monday"],
      env_keys: ["MONDAY_API_TOKEN", "MONDAY_API_KEY"],
      api_hosts: ["api.monday.com", "mcp.monday.com"],
      mcp_servers: ["@mondaydotcomorg/monday-api-mcp", "https://mcp.monday.com/mcp"]
    },
    {
      domain: "n8n.io",
      name: "n8n",
      category: "automation-agents",
      default_context: "api_sdk",
      npm: ["n8n", "n8n-core", "n8n-workflow"],
      env_keys: ["N8N_API_KEY", "N8N_ENCRYPTION_KEY"],
      mcp_servers: ["n8n-mcp"]
    },
    {
      domain: "notion.com",
      name: "Notion AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@notionhq/client"],
      pypi: ["notion-client"],
      go: ["github.com/jomei/notionapi"],
      cargo: ["notion-client"],
      rubygems: ["notion-ruby-client"],
      env_keys: ["NOTION_API_KEY", "NOTION_TOKEN"],
      api_hosts: ["api.notion.com", "mcp.notion.com"],
      mcp_servers: ["@notionhq/notion-mcp-server", "https://mcp.notion.com/mcp"]
    },
    {
      domain: "openai.com",
      name: "ChatGPT",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["openai", "@openai/agents", "@openai/codex", "@openai/codex-sdk", "@ai-sdk/openai", "@langchain/openai"],
      pypi: ["openai", "openai-agents", "langchain-openai", "llama-index-llms-openai"],
      go: ["github.com/openai/openai-go", "github.com/openai/openai-go/v3", "github.com/sashabaranov/go-openai"],
      cargo: ["async-openai", "openai-api-rs"],
      rubygems: ["openai", "ruby-openai"],
      composer: ["openai-php/client", "openai-php/laravel"],
      env_keys: ["OPENAI_API_KEY", "OPENAI_ORG_ID", "OPENAI_PROJECT_ID"],
      api_hosts: ["api.openai.com"]
    },
    {
      domain: "otter.ai",
      name: "Otter.ai",
      category: "meetings-notes",
      default_context: "api_sdk"
    },
    {
      domain: "perplexity.ai",
      name: "Perplexity AI",
      category: "search-research",
      default_context: "api_sdk",
      npm: ["@perplexity-ai/perplexity_ai", "@ai-sdk/perplexity"],
      pypi: ["perplexityai", "langchain-perplexity"],
      env_keys: ["PERPLEXITY_API_KEY", "PPLX_API_KEY"],
      api_hosts: ["api.perplexity.ai"],
      mcp_servers: ["@perplexity-ai/mcp-server", "server-perplexity-ask"]
    },
    {
      domain: "photoroom.com",
      name: "Photoroom",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["PHOTOROOM_API_KEY"],
      api_hosts: ["sdk.photoroom.com", "image-api.photoroom.com"]
    },
    {
      domain: "pictory.ai",
      name: "Pictory AI",
      category: "design-media",
      default_context: "api_sdk"
    },
    {
      domain: "pika.art",
      name: "Pika",
      category: "design-media",
      default_context: "api_sdk"
    },
    {
      domain: "poe.com",
      name: "Poe",
      category: "llm-api",
      default_context: "api_sdk",
      pypi: ["fastapi-poe"],
      env_keys: ["POE_API_KEY"],
      api_hosts: ["api.poe.com"]
    },
    {
      domain: "raycast.com",
      name: "Raycast AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@raycast/api", "@raycast/utils"]
    },
    {
      domain: "read.ai",
      name: "Read AI",
      category: "meetings-notes",
      default_context: "api_sdk"
    },
    {
      domain: "recraft.ai",
      name: "Recraft",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["RECRAFT_API_KEY"],
      api_hosts: ["external.api.recraft.ai"],
      mcp_servers: ["@recraft-ai/mcp-recraft-server"]
    },
    {
      domain: "remove.bg",
      name: "Remove.bg",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["REMOVE_BG_API_KEY", "REMOVEBG_API_KEY"],
      api_hosts: ["api.remove.bg"]
    },
    {
      domain: "replit.com",
      name: "Replit AI",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@replit/database", "@replit/object-storage", "@replit/extensions"],
      pypi: ["replit"]
    },
    {
      domain: "retool.com",
      name: "Retool AI",
      category: "developer-platform",
      default_context: "api_sdk",
      npm: ["retool-cli", "@tryretool/custom-component-support"]
    },
    {
      domain: "rev.com",
      name: "Rev",
      category: "audio-voice",
      default_context: "api_sdk",
      pypi: ["rev-ai"],
      env_keys: ["REVAI_ACCESS_TOKEN"],
      api_hosts: ["api.rev.ai"]
    },
    {
      domain: "runway.com",
      name: "Runway",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["@runwayml/sdk"],
      pypi: ["runwayml"],
      env_keys: ["RUNWAYML_API_SECRET"],
      api_hosts: ["api.dev.runwayml.com"]
    },
    {
      domain: "semrush.com",
      name: "Semrush",
      category: "writing-marketing",
      default_context: "api_sdk",
      env_keys: ["SEMRUSH_API_KEY"],
      api_hosts: ["api.semrush.com", "mcp.semrush.com"]
    },
    {
      domain: "slack.com",
      name: "Slack AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@slack/web-api", "@slack/bolt", "@slack/webhook", "@slack/socket-mode"],
      pypi: ["slack-sdk", "slack-bolt", "slackclient"],
      go: ["github.com/slack-go/slack"],
      cargo: ["slack-morphism"],
      rubygems: ["slack-ruby-client"],
      env_keys: ["SLACK_BOT_TOKEN", "SLACK_APP_TOKEN", "SLACK_SIGNING_SECRET", "SLACK_WEBHOOK_URL"],
      api_hosts: ["hooks.slack.com", "api.slack.com", "mcp.slack.com"],
      mcp_servers: ["@modelcontextprotocol/server-slack"]
    },
    {
      domain: "sourcegraph.com",
      name: "Sourcegraph Cody",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["@sourcegraph/cody", "@sourcegraph/cody-agent"],
      env_keys: ["SRC_ACCESS_TOKEN"]
    },
    {
      domain: "spellbook.com",
      name: "Spellbook",
      category: "productivity-saas",
      default_context: "api_sdk"
    },
    {
      domain: "stability.ai",
      name: "Stability AI (DreamStudio)",
      category: "design-media",
      default_context: "api_sdk",
      npm: ["stability-ai", "stability-client"],
      pypi: ["stability-sdk"],
      env_keys: ["STABILITY_API_KEY", "STABILITY_KEY"],
      api_hosts: ["api.stability.ai"]
    },
    {
      domain: "suno.com",
      name: "Suno",
      category: "audio-voice",
      default_context: "api_sdk"
    },
    {
      domain: "supabase.com",
      name: "Supabase",
      category: "developer-platform",
      default_context: "api_sdk",
      npm: ["@supabase/supabase-js", "@supabase/ssr", "supabase"],
      pypi: ["supabase"],
      go: ["github.com/supabase-community/supabase-go"],
      env_keys: ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ACCESS_TOKEN"],
      api_hosts: ["api.supabase.com", "mcp.supabase.com"],
      mcp_servers: ["@supabase/mcp-server-supabase", "https://mcp.supabase.com/mcp"]
    },
    {
      domain: "synthesia.io",
      name: "Synthesia",
      category: "design-media",
      default_context: "api_sdk",
      env_keys: ["SYNTHESIA_API_KEY"],
      api_hosts: ["api.synthesia.io"]
    },
    {
      domain: "tabnine.com",
      name: "Tabnine",
      category: "coding-assistant",
      default_context: "api_sdk"
    },
    {
      domain: "tealhq.com",
      name: "Teal",
      category: "productivity-saas",
      default_context: "api_sdk"
    },
    {
      domain: "tldv.io",
      name: "tl;dv",
      category: "meetings-notes",
      default_context: "api_sdk"
    },
    {
      domain: "v0.app",
      name: "v0",
      category: "coding-assistant",
      default_context: "api_sdk",
      npm: ["v0-sdk", "@v0-sdk/react", "@ai-sdk/vercel"],
      env_keys: ["V0_API_KEY"],
      api_hosts: ["api.v0.dev"]
    },
    {
      domain: "veed.io",
      name: "VEED",
      category: "design-media",
      default_context: "api_sdk"
    },
    {
      domain: "venice.ai",
      name: "Venice AI",
      category: "llm-api",
      default_context: "api_sdk",
      npm: ["venice-ai-sdk-provider"],
      env_keys: ["VENICE_API_KEY"],
      api_hosts: ["api.venice.ai"]
    },
    {
      domain: "windsurf.com",
      name: "Windsurf",
      category: "coding-assistant",
      default_context: "api_sdk",
      env_keys: ["WINDSURF_API_KEY"]
    },
    {
      domain: "wordtune.com",
      name: "Wordtune",
      category: "writing-marketing",
      default_context: "api_sdk"
    },
    {
      domain: "writesonic.com",
      name: "Writesonic",
      category: "writing-marketing",
      default_context: "api_sdk",
      env_keys: ["WRITESONIC_API_KEY"],
      api_hosts: ["api.writesonic.com"]
    },
    {
      domain: "you.com",
      name: "You.com",
      category: "search-research",
      default_context: "api_sdk",
      npm: ["@youdotcom-oss/sdk"],
      pypi: ["youdotcom", "langchain-youdotcom"],
      env_keys: ["YDC_API_KEY"],
      api_hosts: ["api.ydc-index.io"],
      mcp_servers: ["@youdotcom-oss/mcp"]
    },
    {
      domain: "zapier.com",
      name: "Zapier",
      category: "automation-agents",
      default_context: "api_sdk",
      npm: ["@zapier/zapier-sdk", "zapier-platform-core", "zapier-platform-cli"],
      env_keys: ["ZAPIER_NLA_API_KEY"],
      api_hosts: ["hooks.zapier.com", "mcp.zapier.com"]
    },
    {
      domain: "zendesk.com",
      name: "Zendesk AI",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["node-zendesk", "@zendesk/zcli"],
      pypi: ["zenpy"],
      rubygems: ["zendesk_api"],
      composer: ["zendesk/zendesk_api_client_php"],
      env_keys: ["ZENDESK_API_TOKEN", "ZENDESK_SUBDOMAIN"]
    },
    {
      domain: "zoom.com",
      name: "Zoom AI Companion",
      category: "productivity-saas",
      default_context: "api_sdk",
      npm: ["@zoom/meetingsdk", "@zoom/videosdk", "@zoom/appssdk", "@zoom/rtms"],
      pypi: ["zoomus"],
      env_keys: ["ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET", "ZOOM_ACCOUNT_ID"],
      api_hosts: ["api.zoom.us"]
    }
  ]
};

// ../packages/core/src/registry/index.ts
var CATALOG_REGISTRY = catalog_fingerprints_default;

// ../packages/core/src/registry.ts
var DEFAULT_REGISTRY = CATALOG_REGISTRY;
function matchDetections(inputs, registry = DEFAULT_REGISTRY, customMappings) {
  const index = buildLookupIndex(registry.entries);
  const detected = /* @__PURE__ */ new Map();
  for (const item of inputs) {
    const rawId = item.identifier.trim();
    if (!rawId) continue;
    const normalizedKey = normalizeIdentifier(item.ecosystem, rawId);
    const entry = index.get(`${item.ecosystem}:${normalizedKey}`);
    const customDomain = customMappings?.[rawId] ?? customMappings?.[normalizedKey];
    const domain = entry?.domain ?? customDomain;
    if (!domain) continue;
    const domainKey = domain.toLowerCase();
    const source = {
      ecosystem: item.ecosystem,
      identifier: rawId,
      file_path: item.file_path,
      ...item.line !== void 0 ? { line: item.line } : {}
    };
    const existing = detected.get(domainKey);
    if (existing) {
      const duplicate = existing.sources.some(
        (s) => s.ecosystem === source.ecosystem && s.identifier === source.identifier && s.file_path === source.file_path && s.line === source.line
      );
      if (!duplicate) existing.sources.push(source);
    } else {
      detected.set(domainKey, {
        domain: domainKey,
        inferred_name: entry?.name ?? domainKey,
        inferred_context: entry?.default_context ?? "api_sdk",
        sources: [source]
      });
    }
  }
  return [...detected.values()].sort((a, b) => a.domain.localeCompare(b.domain));
}
function buildLookupIndex(entries) {
  const map = /* @__PURE__ */ new Map();
  const add = (eco, values, entry) => {
    for (const v of values ?? []) {
      map.set(`${eco}:${normalizeIdentifier(eco, v)}`, entry);
    }
  };
  for (const entry of entries) {
    add("npm", entry.npm, entry);
    add("pypi", entry.pypi, entry);
    add("go", entry.go, entry);
    add("cargo", entry.cargo, entry);
    add("rubygems", entry.rubygems, entry);
    add("composer", entry.composer, entry);
    add("env", entry.env_keys, entry);
    add("host", entry.api_hosts, entry);
    add("mcp", entry.mcp_servers, entry);
  }
  return map;
}
function normalizeIdentifier(eco, raw) {
  const trimmed = raw.trim();
  if (eco === "env") return trimmed.toUpperCase();
  if (eco === "pypi") return trimmed.toLowerCase().replace(/[-_.]+/g, "-");
  return trimmed.toLowerCase();
}

// ../packages/cli/src/errors.ts
var CliError = class extends Error {
};

// ../packages/cli/src/scanner/manifests.ts
var rowsOf = (text) => text.split(/\r?\n/).map((row) => row.length > 4e3 ? "" : row);
var indexed = { text: "", starts: [0] };
function lineAt(text, index) {
  if (indexed.text !== text) {
    const starts = [0];
    for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1)) starts.push(at + 1);
    indexed = { text, starts };
  }
  let low = 0;
  let high = indexed.starts.length;
  while (low < high) {
    const mid = low + high >> 1;
    if (indexed.starts[mid] <= index) low = mid + 1;
    else high = mid;
  }
  return low;
}
function stripJsonComments(text) {
  const out = [...text];
  const blank = (from, to) => {
    for (let i = from; i < to && i < out.length; i++) if (out[i] !== "\n") out[i] = " ";
  };
  let comma = -1;
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (c === '"') {
      for (i++; i < out.length && out[i] !== '"'; i++) if (out[i] === "\\") i++;
      comma = -1;
    } else if (c === "/" && (out[i + 1] === "/" || out[i + 1] === "*")) {
      const start = i;
      if (out[i + 1] === "/") while (i < out.length && out[i] !== "\n") i++;
      else for (i += 2; i < out.length && !(out[i - 1] === "*" && out[i] === "/" && i > start + 2); ) i++;
      blank(start, i + 1);
    } else if (c === ",") comma = i;
    else if ((c === "}" || c === "]") && comma !== -1) {
      out[comma] = " ";
      comma = -1;
    } else if (!/\s/.test(c)) comma = -1;
  }
  return out.join("");
}
function parseJsonc(text) {
  return JSON.parse(stripJsonComments(text.replace(/^\uFEFF/, "")));
}
var isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function keyLine(text, section, key) {
  const start = Math.max(0, text.indexOf(`"${section}"`));
  const at = text.indexOf(`${JSON.stringify(key)}`, start + section.length);
  return lineAt(text, at === -1 ? start : at);
}
function jsonSections(text, sections) {
  const doc = parseJsonc(text);
  if (!isRecord(doc)) return [];
  const out = [];
  for (const section of sections) {
    const deps = doc[section];
    if (!isRecord(deps)) continue;
    for (const [name, value] of Object.entries(deps)) out.push({ name, value, line: keyLine(text, section, name) });
  }
  return out;
}
function parsePackageJson(text) {
  const sections = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  return jsonSections(text, sections).map(({ name, value, line }) => {
    const alias = typeof value === "string" ? /^npm:((?:@[^/]+\/)?[^@]+)/.exec(value) : null;
    return { name: alias?.[1] ?? name, line };
  });
}
var parseComposerJson = (text) => jsonSections(text, ["require", "require-dev"]).map(({ name, line }) => ({ name, line }));
var PY_NAME = /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)/;
function parseRequirementsTxt(text) {
  return rowsOf(text).flatMap((row, i) => {
    const m = PY_NAME.exec(row);
    return m ? [{ name: m[1], line: i + 1 }] : [];
  });
}
var cutComment = (row) => row.replace(/("(?:\\.|[^"\\])*"|'[^']*')|#.*$/g, (_, str) => str ?? "");
var strings = (row) => [...row.matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'/g)].map((m) => m[1] ?? m[2] ?? "");
var withoutStrings = (row) => row.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, "");
function* tomlRows(text) {
  let section = "";
  const rows = rowsOf(text);
  for (let i = 0; i < rows.length; i++) {
    const row = cutComment(rows[i]);
    const header = /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*$/.exec(row);
    if (header && !/^\s*\[\s*["']/.test(row)) section = header[1];
    yield { section: header ? `[${section}` : section, row, line: i + 1 };
  }
}
function parsePyprojectToml(text) {
  const out = [];
  let depth = 0;
  const readArray = (part, line) => {
    for (const s of strings(part)) {
      const m = PY_NAME.exec(s);
      if (m) out.push({ name: m[1], line });
    }
    const bare = withoutStrings(part);
    depth += (bare.match(/\[/g) ?? []).length - (bare.match(/\]/g) ?? []).length;
  };
  for (const { section, row, line } of tomlRows(text)) {
    if (depth > 0) {
      readArray(row, line);
      continue;
    }
    const kv = /^\s*["']?([A-Za-z0-9._-]+)["']?\s*=\s*(.*)$/.exec(row);
    if (!kv) continue;
    const [, key, value] = kv;
    const isArray = section === "project" && key === "dependencies" || section === "project.optional-dependencies" || section === "dependency-groups" || section === "tool.uv" && key === "dev-dependencies";
    if (isArray) readArray(value, line);
    else if (/^tool\.poetry\.(?:group\.[^.]+\.)?(?:dev-)?dependencies$/.test(section) && key !== "python") {
      out.push({ name: key, line });
    }
  }
  return out;
}
function parseCargoToml(text) {
  const out = [];
  for (const { section, row, line } of tomlRows(text)) {
    const header = /^\[(?:.*\.)?(?:dev-|build-)?dependencies\.["']?([A-Za-z0-9_-]+)["']?$/.exec(section);
    if (header) out.push({ name: header[1], line });
    const renamed = /(?:^|[{,\s])package\s*=\s*"([^"]+)"/.exec(row)?.[1];
    if (/^(?:.*\.)?(?:dev-|build-)?dependencies$/.test(section)) {
      const key = /^\s*["']?([A-Za-z0-9_-]+)["']?\s*(?:=|\.)/.exec(row);
      if (key) out.push({ name: renamed ?? key[1], line });
    } else if (renamed && /(?:^|\.)(?:dev-|build-)?dependencies\./.test(section)) out.push({ name: renamed, line });
  }
  return out;
}
function parseGoMod(text) {
  const out = [];
  let block = false;
  rowsOf(text).forEach((row, i) => {
    if (/^\s*require\s*\(/.test(row)) block = true;
    else if (block && /^\s*\)/.test(row)) block = false;
    else if (!/\/\/\s*indirect/.test(row)) {
      const m = (block ? /^\s*([^\s/][^\s]*)\s+v\S+/ : /^\s*require\s+(\S+)\s+v\S+/).exec(row);
      if (m) out.push({ name: m[1], line: i + 1 });
    }
  });
  return out;
}
function parseGemfile(text) {
  return rowsOf(text).flatMap((row, i) => {
    const m = /^\s*gem[\s(]+["']([^"']+)["']/.exec(row);
    return m ? [{ name: m[1], line: i + 1 }] : [];
  });
}
var PARSERS = [
  [/^package\.json$/, "npm", parsePackageJson],
  [/^requirements[\w.-]*\.txt$/, "pypi", parseRequirementsTxt],
  [/^pyproject\.toml$/, "pypi", parsePyprojectToml],
  [/^go\.mod$/, "go", parseGoMod],
  [/^Cargo\.toml$/, "cargo", parseCargoToml],
  [/^Gemfile$/, "rubygems", parseGemfile],
  [/^composer\.json$/, "composer", parseComposerJson]
];
var isManifest = (fileName) => PARSERS.some(([re]) => re.test(fileName));
function parseManifest(fileName, text, path) {
  const parser = PARSERS.find(([re]) => re.test(fileName));
  if (!parser) return [];
  const [, ecosystem, parse] = parser;
  return parse(text).map(({ name, line }) => ({ ecosystem, identifier: name, file_path: path, line }));
}

// ../packages/cli/src/policy.ts
var CONTEXTS = ["api_sdk", "consumer_free", "paid_personal", "business_team"];
var PRESETS = Object.keys(POLICY_PRESETS);
var CONFIG_FILE = "policypeek.json";
var STATUSES = [
  "not_compliant",
  "compliant",
  "compliant_with_caveats",
  "unrated",
  "shared_domain_unverified",
  "not_ai_tool"
];
var DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
var bool = (v) => typeof v === "boolean";
var statuses = (v) => Array.isArray(v) && v.every((s) => STATUSES.includes(s));
var domains = (v) => Array.isArray(v) && v.every((d) => typeof d === "string" && DOMAIN.test(d));
var RULES = {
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
  max_retention_days: (v) => v === null || Number.isInteger(v) && v >= 0,
  allow_domains: domains,
  deny_domains: domains
};
var KEYS = ["$schema", "version", "context", "preset", "rules", "ignore_paths", "custom_mappings"];
function parseContext(value) {
  if (!CONTEXTS.includes(value)) throw new CliError(`Unknown context "${value}". Use one of: ${CONTEXTS.join(", ")}`);
  return value;
}
function parsePreset(value) {
  if (!PRESETS.includes(value)) throw new CliError(`Unknown preset "${value}". Use one of: ${PRESETS.join(", ")}`);
  return value;
}
function validateConfig(raw, label = CONFIG_FILE) {
  const fail = (why) => {
    throw new CliError(`${label}: ${why}`);
  };
  if (!isRecord(raw)) return fail("must be a JSON object");
  for (const key of Object.keys(raw)) if (!KEYS.includes(key)) fail(`unknown key "${key}"`);
  if (raw.version !== "1") fail('"version" must be "1"');
  if (raw.context !== void 0 && !CONTEXTS.includes(raw.context)) fail(`"context" must be one of ${CONTEXTS.join(", ")}`);
  if (raw.preset !== void 0 && !PRESETS.includes(raw.preset)) fail(`"preset" must be one of ${PRESETS.join(", ")}`);
  if (raw.rules !== void 0) {
    if (!isRecord(raw.rules)) return fail('"rules" must be an object');
    for (const [key, value] of Object.entries(raw.rules)) {
      if (!Object.hasOwn(RULES, key)) fail(`unknown rule "${key}"`);
      if (!RULES[key](value)) fail(`invalid value for rule "${key}"`);
    }
  }
  if (raw.ignore_paths !== void 0 && !(Array.isArray(raw.ignore_paths) && raw.ignore_paths.every((p) => typeof p === "string"))) {
    fail('"ignore_paths" must be an array of strings');
  }
  if (raw.custom_mappings !== void 0 && !(isRecord(raw.custom_mappings) && domains(Object.values(raw.custom_mappings)))) {
    fail('"custom_mappings" must map identifiers to domains');
  }
  return { ...raw, version: "1", context: raw.context ?? "api_sdk" };
}
function presetLabel(config) {
  return config.rules && Object.keys(config.rules).length > 0 ? "custom" : config.preset ?? "startup-default";
}

// ../packages/cli/src/audit.ts
var REGISTRY_DOMAINS = new Set(CATALOG_REGISTRY.entries.map((e) => e.domain));
async function auditVendors(input) {
  const { vendors, config, catalog } = input;
  const mapped = new Set(Object.values(config.custom_mappings ?? {}).map((d) => d.toLowerCase()));
  const askable = vendors.map((v) => v.domain).filter((d) => input.askAll || REGISTRY_DOMAINS.has(d) || mapped.has(d));
  const local = vendors.map((v) => v.domain).filter((d) => !askable.includes(d));
  const { evaluations, unknownDomains, snapshotDate } = askable.length ? await catalog.evaluate(askable, config.context) : { evaluations: [], unknownDomains: [], snapshotDate: null };
  const result = evaluatePolicyRules(evaluations, [...unknownDomains, ...local].sort(), config);
  const pbom = buildAiPbomV1({
    projectName: input.project.name,
    repository: input.project.repository,
    commitSha: input.project.commitSha,
    policyPreset: presetLabel(config),
    catalogSnapshotDate: snapshotDate,
    evaluationResult: result,
    detectedVendors: vendors,
    ...input.generatedAt ? { generatedAt: input.generatedAt } : {}
  });
  return { result, pbom, vendors, snapshotDate };
}

// ../packages/cli/src/data/catalog-snapshot.json
var catalog_snapshot_default = {
  snapshot_date: "2026-12-23",
  tools: [
    {
      domain: "abacus.ai",
      name: "Abacus.AI",
      compliance_status: "compliant",
      summary: '"We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models."',
      shared_domain: false,
      last_checked_at: "2026-11-04T10:30:44.125Z",
      auto_published: false,
      source_urls: [
        "https://abacus.ai/privacy-policy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://abacus.ai/privacy-policy",
        last_verified_at: "2026-11-04",
        evidence: {
          trains_by_default: {
            quote: "We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models.",
            url: [
              "https://abacus.ai/privacy-policy"
            ],
            checked: "2026-11-04",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "ahrefs.com",
      name: "Ahrefs",
      compliance_status: "not_compliant",
      summary: 'Terms say "we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models"; no opt-out found.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://ahrefs.com/legal/terms"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://ahrefs.com/legal/terms",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models",
            url: [
              "https://ahrefs.com/legal/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://ahrefs.com/legal/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://ahrefs.com/legal/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "amazon.com",
      name: "Amazon Q Developer",
      compliance_status: "shared_domain_unverified",
      summary: "Policy text is shared across multiple company products \u2014 not verified as specific to this tool.",
      shared_domain: true,
      last_checked_at: "2026-11-21T04:01:16.640Z",
      auto_published: true,
      source_urls: [
        "https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/service-improvement.html"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/service-improvement.html",
        last_verified_at: "2026-11-21",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "apollo.io",
      name: "Apollo.io",
      compliance_status: "not_compliant",
      summary: "We may use information collected through the Services, including Contributor Database records and Usage Data, to train internal models.",
      shared_domain: false,
      last_checked_at: "2026-12-23T15:57:56.054Z",
      auto_published: true,
      source_urls: [
        "https://www.apollo.io/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.apollo.io/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "We may use information collected through the Services, including Contributor Database records and Usage Data, to train internal models.",
            url: [
              "https://www.apollo.io/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.apollo.io/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.apollo.io/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "asana.com",
      name: "Asana AI",
      compliance_status: "compliant_with_caveats",
      summary: 'Policy states: "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain\u2019s use of Asana to train machine learning models." and "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://asana.com/terms/privacy-statement"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Change settings in the Admin Console",
        opt_out_url: "https://asana.com/terms/privacy-statement",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://asana.com/terms/privacy-statement",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain\u2019s use of Asana to train machine learning models.",
            url: [
              "https://asana.com/terms/privacy-statement"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console.",
            url: [
              "https://asana.com/terms/privacy-statement"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://asana.com/terms/privacy-statement",
          last_verified_at: "2026-12-23",
          evidence: {
            trains_by_default: {
              quote: "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain\u2019s use of Asana to train machine learning models.",
              url: [
                "https://asana.com/terms/privacy-statement"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console.",
              url: [
                "https://asana.com/terms/privacy-statement"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_method: {
              quote: "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console.",
              url: [
                "https://asana.com/terms/privacy-statement"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "Change the data contribution setting in the Admin Console",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "base44.com",
      name: "Base44",
      compliance_status: "not_compliant",
      summary: 'Terms licence Customer Data and Generated Output "for the purpose of maintaining, providing and improving the Platform", including to "(5) train Company software tools (e.g. artificial intelligence and machine learning models)"; no training opt-out.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://base44.com/terms-of-service",
        "https://base44.com/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://base44.com/terms-of-service",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "(5) train Company software tools (e.g. artificial intelligence and machine learning models)",
            url: [
              "https://base44.com/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://base44.com/terms-of-service",
              "https://base44.com/privacy-policy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://base44.com/terms-of-service",
              "https://base44.com/privacy-policy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "bolt.new",
      name: "Bolt.new",
      compliance_status: "compliant_with_caveats",
      summary: `Bolt.new links to StackBlitz's policy, which covers "the Bolt application ( www.Bolt.new )": "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz." EEA, UK and Swiss accounts: "We do not use Bolt Model Development Content ... for AI model development".`,
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://stackblitz.com/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: "Personal information and user content retained while account active. Upon voluntary closure, data deleted or anonymized within 30 days (subject to backups, legal obligations, security requirements). Residual copies may persist in backups/logs for limited period.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: "Deleted or anonymised within 30 days of account closure, subject to backups, legal and security needs",
        retention_days: 30,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://stackblitz.com/privacy-policy",
        last_verified_at: "2026-09-06",
        evidence: {
          trains_by_default: {
            quote: "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz.",
            url: [
              "https://stackblitz.com/privacy-policy"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          retention_period: {
            quote: "We will delete or anonymize such data within a commercially reasonable period following account closure not to exceed thirty days, subject to backup retention, legal obligations, and security requirements.",
            url: [
              "https://stackblitz.com/privacy-policy"
            ],
            checked: "2026-09-06",
            origin: "d1-raw:pending_checks#2"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "buffer.com",
      name: "Buffer",
      compliance_status: "unrated",
      summary: 'Asked "Does Buffer scrape my content to train the AI?", Buffer says text entered in AI Assistant "will be shared with OpenAI" but never states whether training happens; legal pages are silent.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://buffer.com/ai-assistant"
      ],
      trains_on_user_data: null,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://buffer.com/ai-assistant",
        last_verified_at: "2026-10-24",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "canva.com",
      name: "Canva Magic Studio",
      compliance_status: "unrated",
      summary: `Rated on a personal (free) Canva account. Policy unclear: the policy does not say whether personal accounts are opted in or out by default. Canva's Trust Centre: "Canva won't use your user content to improve AI-powered features unless this is consistent with your Privacy Settings". Personal users can change this in Privacy Settings, but neither the Trust Centre nor the AI Product Terms (effective 26 June 2026) states the default. Business, Teams and Enterprise: "we don't use your business, team or enterprise content to improve AI-powered features." Sources: Canva Trust Centre privacy page and AI Product Terms, checked 1 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-01T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.canva.com/trust/privacy/",
        "https://www.canva.com/policies/ai-product-terms/"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.canva.com/trust/privacy/",
        last_verified_at: "2026-12-01",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "claude.com",
      name: "Claude",
      compliance_status: "compliant_with_caveats",
      summary: "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings. This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts.",
      shared_domain: false,
      last_checked_at: "2026-11-18T11:20:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.anthropic.com/legal/privacy",
        "https://www.anthropic.com/legal/commercial-terms"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: "You also are able to delete individual conversations, which will be removed immediately from your conversation history and automatically deleted from our back-end within 30 days.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Opt out in account settings",
        opt_out_url: "https://www.anthropic.com/legal/privacy",
        opt_out_available_on: "unclear",
        retention_period: "Deleted conversations are removed from the back-end within 30 days",
        retention_days: 30,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Commercial Terms: no training on Customer Content",
        source_url: "https://www.anthropic.com/legal/privacy",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.",
            url: [
              "https://www.anthropic.com/legal/privacy"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          opt_out_method: {
            quote: "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.",
            url: [
              "https://www.anthropic.com/legal/privacy"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          retention_period: {
            quote: "You also are able to delete individual conversations, which will be removed immediately from your conversation history and automatically deleted from our back-end within 30 days.",
            url: [
              "https://www.anthropic.com/legal/privacy"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          business_plan_differs: {
            quote: "Anthropic may not train models on Customer Content from Services.",
            url: [
              "https://www.anthropic.com/legal/commercial-terms"
            ],
            checked: "2026-11-18",
            origin: "qa-snapshot"
          }
        }
      },
      tier_facts: {
        api_sdk: {
          tier: "api_sdk",
          source_url: "https://www.anthropic.com/legal/commercial-terms",
          last_verified_at: "2026-11-18",
          evidence: {
            trains_by_default: {
              quote: "Anthropic may not train models on Customer Content from Services.",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            },
            opt_out_available: {
              quote: "Anthropic may not train models on Customer Content from Services.",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            },
            dpa_available: {
              quote: "Data submitted through the Services will be processed in accordance with the Anthropic Data Processing Addendum",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "yes",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://www.anthropic.com/legal/commercial-terms",
          last_verified_at: "2026-11-18",
          evidence: {
            trains_by_default: {
              quote: "Anthropic may not train models on Customer Content from Services.",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            },
            opt_out_available: {
              quote: "Anthropic may not train models on Customer Content from Services.",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            },
            dpa_available: {
              quote: "Data submitted through the Services will be processed in accordance with the Anthropic Data Processing Addendum",
              url: [
                "https://www.anthropic.com/legal/commercial-terms"
              ],
              checked: "2026-11-18",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-11-18-anthropic/commercial-terms.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "yes",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "cohere.com",
      name: "Cohere",
      compliance_status: "compliant",
      summary: `Policy states: "Cohere does not have access to data processed in connection with the use of Cohere models or products in Private Deployments or Deployments on Third-Party Managed AI services (e.g. on AWS, Azure, or GCP). The data remains within the enterprise customer's or the third-party cloud provider's controlled environment and is never accessible to or used by Cohere (for example, we do not train our models on it)."`,
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://cohere.com/privacy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://cohere.com/privacy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "Cohere does not have access to data processed in connection with the use of Cohere models or products in Private Deployments or Deployments on Third-Party Managed AI services (e.g. on AWS, Azure, or GCP). The data remains within the enterprise customer's or the third-party cloud provider's controlled environment and is never accessible to or used by Cohere (for example, we do not train our models on it).",
            url: [
              "https://cohere.com/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "copy.ai",
      name: "Copy.ai",
      compliance_status: "unrated",
      summary: "We retain different types of Personal Data for different periods, depending on the purposes for processing the information, our legitimate business purposes as well as pursuant to legal requirements.",
      shared_domain: false,
      last_checked_at: "2026-09-03T10:43:26.255Z",
      auto_published: false,
      source_urls: [
        "https://www.copy.ai/privacy-notice"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: true,
      data_retention: "We retain different types of Personal Data for different periods, depending on the purposes for processing the information, our legitimate business purposes as well as pursuant to legal requirements.",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.copy.ai/privacy-notice",
        last_verified_at: "2026-09-03",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "cursor.com",
      name: "Grok Build desktop app (formerly Cursor)",
      compliance_status: "unrated",
      summary: `Cursor is now the Grok Build desktop app. Its privacy help page says: "Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers." Cursor's data use page says: "If you choose to turn off \u201CPrivacy Mode\u201D: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models." On defaults, the help page says: "For teams, Privacy Mode is enabled by default for all team members." and "Privacy Mode is on by default for Enterprise teams." Neither page says whether Privacy Mode starts on or off for individual Free or Pro users, so it is unclear whether an individual account is trained on by default. To turn Privacy Mode on, open Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J), click General in the sidebar, then toggle Privacy Mode on. With Privacy Mode on, the data use page adds: "Cursor maintains zero data retention (ZDR) agreements with all providers, and AI model providers will not store or train on your data." Sources: docs.grok.com/build/agents-window/help/security-and-privacy/privacy (last updated 9 December 2026) and cursor.com/data-use (last updated 3 September 2026), re-read 13 December 2026 and again 15 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-15T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy",
        "https://cursor.com/data-use"
      ],
      trains_on_user_data: null,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: "Anysphere retains your personal data only for as long as necessary to operate the Service effectively and to support legitimate business needs such as legal compliance, safety, dispute resolution, and enforcement of our agreements. The appropriate retention period varies depending on the purpose for which the personal data was collected, its sensitivity, potential risks associated with its use or exposure, and any applicable legal requirements.",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy",
        last_verified_at: "2026-12-15",
        evidence: {}
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy",
          last_verified_at: "2026-12-15",
          evidence: {
            trains_by_default: {
              quote: "Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers. [\u2026] For teams, Privacy Mode is enabled by default for all team members.",
              url: [
                "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy"
              ],
              checked: "2026-12-15",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers. [\u2026] For teams, Privacy Mode is enabled by default for all team members.",
              url: [
                "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy"
              ],
              checked: "2026-12-15",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "deepl.com",
      name: "DeepL",
      compliance_status: "not_compliant",
      summary: `Rated on DeepL's free tier: free-tier submissions are used to train and improve DeepL's models, with no opt-out found. For DeepL Pro, API Pro and Write Pro, DeepL says "your texts will not be used to improve the quality of our services."`,
      shared_domain: false,
      last_checked_at: "2026-10-15T16:02:55.792Z",
      auto_published: false,
      source_urls: [
        "https://www.deepl.com/en/privacy",
        "https://www.deepl.com/en/terms-of-use"
      ],
      trains_on_user_data: true,
      opt_out_available: null,
      gdpr_mentioned: true,
      data_retention: "Free version: texts processed for limited period to train neural networks; Pro version: texts kept temporarily only as necessary for service delivery, then deleted after contractual performance; Voice: audio data deleted after service completion",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "DeepL Pro, API Pro and Write Pro: texts not used to improve services",
        source_url: "https://www.deepl.com/en/privacy",
        last_verified_at: "2026-10-15",
        evidence: {
          trains_by_default: {
            quote: "We process the content you upload and their translations or improvements for a limited period of time to train and improve our neural networks and algorithms.",
            url: [
              "https://www.deepl.com/en/privacy"
            ],
            checked: "2026-11-28",
            origin: "d1-raw:pending_checks#191"
          },
          business_plan_differs: {
            quote: "your texts will not be used to improve the quality of our services.",
            url: [
              "https://www.deepl.com/en/privacy",
              "https://www.deepl.com/en/terms-of-use"
            ],
            checked: "2026-10-15",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://www.deepl.com/en/privacy",
          last_verified_at: "2026-10-15",
          evidence: {
            trains_by_default: {
              quote: "your texts will not be used to improve the quality of our services.",
              url: [
                "https://www.deepl.com/en/privacy"
              ],
              checked: "2026-10-15",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "your texts will not be used to improve the quality of our services.",
              url: [
                "https://www.deepl.com/en/privacy"
              ],
              checked: "2026-10-15",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "deepseek.com",
      name: "DeepSeek",
      compliance_status: "compliant_with_caveats",
      summary: 'Uses Inputs and Outputs to improve its services; "you can opt out by turning off "Improve the model for everyone"."',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: 'Turn off "Improve the model for everyone"',
        opt_out_url: "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: null,
            url: [
              "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:compliance_status=compliant_with_caveats"
          },
          opt_out_method: {
            quote: 'you can opt out by turning off "Improve the model for everyone".',
            url: [
              "https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "descript.com",
      name: "Descript",
      compliance_status: "unrated",
      summary: `Rated on the Free plan. Policy unclear: the opt-out covers Projects "used to improve the Descript Service", not training, and the policy does not say whether it is on or off by default. Descript's privacy policy (last updated April 14, 2025) lists "research and development purposes including training our artificial intelligence models" among its uses of information, and says you can "opt out of having your Projects used to improve the Descript Service" by "disabling the Share Data with Descript setting". It does not say that this setting covers model training, what the default is, or whether plans differ. Source: Descript Privacy Policy, checked 1 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-01T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.descript.com/privacy"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.descript.com/privacy",
        last_verified_at: "2026-12-01",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "duckduckgo.com",
      name: "Duck.ai (DuckDuckGo AI Chat)",
      compliance_status: "compliant",
      summary: `"we have agreements in place with all model providers that further limit how they can use data from these anonymous requests, including not using Prompts and Outputs to develop or improve their models" "your conversations are not used to train chat models by DuckDuckGo or the underlying model providers (for example, Open AI and Anthropic)." "All of our AI features are designed with privacy first\u2014they don't track how you use them or train on your data." "You can choose to share a conversation with us when providing feedback, in which case we store and review it to improve our products." DuckDuckGo states the no-training rule company-wide for its AI features, so this badge on duckduckgo.com does not overclaim for those other AI features. If you choose to share a chat as feedback, DuckDuckGo says it will store and review it to improve its products; that is not stated as training. Listed as Duck.ai (DuckDuckGo AI Chat); product URL https://duck.ai/. Sources: Duck.ai Privacy Policy and Terms of Service, last updated 1 October 2026; the Duck.ai help page and the Optional AI help page have no page date and were fetched 10 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-10T09:24:00.000Z",
      auto_published: false,
      source_urls: [
        "https://duckduckgo.com/duckai/privacy-terms",
        "https://duckduckgo.com/duckduckgo-help-pages/duckai/ai-chat-privacy",
        "https://duckduckgo.com/duckduckgo-help-pages/optional-ai"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://duckduckgo.com/duckai/privacy-terms",
        last_verified_at: "2026-11-10",
        evidence: {
          trains_by_default: {
            quote: "your conversations are not used to train chat models by DuckDuckGo or the underlying model providers (for example, Open AI and Anthropic).",
            url: [
              "https://duckduckgo.com/duckai/privacy-terms",
              "https://duckduckgo.com/duckduckgo-help-pages/duckai/ai-chat-privacy",
              "https://duckduckgo.com/duckduckgo-help-pages/optional-ai"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "dust.tt",
      name: "Dust",
      compliance_status: "not_compliant",
      summary: "'Internal Development' means when Dust improves and better develops the Platform including testing, research, reporting, benchmarking, machine learning, performance analyses, predictions and trend analysis.",
      shared_domain: false,
      last_checked_at: "2026-12-23T15:59:55.696Z",
      auto_published: true,
      source_urls: [
        "https://dust.tt/home/platform-privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "For the agreement duration with Customers and then archived for 5 years",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://dust.tt/home/platform-privacy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: '"Internal Development" means when Dust improves and better develops the Platform including testing, research, reporting, benchmarking, machine learning, performance analyses, predictions and trend analysis.',
            url: [
              "https://dust.tt/home/platform-privacy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://dust.tt/home/platform-privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://dust.tt/home/platform-privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "elevenlabs.io",
      name: "ElevenLabs",
      compliance_status: "compliant_with_caveats",
      summary: `"We use your personal information to research, build, train and improve our AI models." "You can opt out ... by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account."`,
      shared_domain: false,
      last_checked_at: "2026-10-15T16:02:55.792Z",
      auto_published: false,
      source_urls: [
        "https://elevenlabs.io/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "'Data use' menu in the 'Terms and Privacy' section of your account",
        opt_out_url: "https://elevenlabs.io/privacy-policy",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://elevenlabs.io/privacy-policy",
        last_verified_at: "2026-10-15",
        evidence: {
          trains_by_default: {
            quote: "We use your personal information to research, build, train and improve our AI models.",
            url: [
              "https://elevenlabs.io/privacy-policy"
            ],
            checked: "2026-10-15",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You can opt out ... by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account.",
            url: [
              "https://elevenlabs.io/privacy-policy"
            ],
            checked: "2026-10-15",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "figma.com",
      name: "Figma AI",
      compliance_status: "compliant_with_caveats",
      summary: `Rated on the free Starter plan: "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings." Paid plans: "By default, content training is turned off on Organization and Enterprise plans."`,
      shared_domain: false,
      last_checked_at: "2026-11-04T10:30:44.125Z",
      auto_published: false,
      source_urls: [
        "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization",
        "https://www.figma.com/legal/privacy/"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Starter team admins switch off content training in team settings",
        opt_out_url: "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Content training is off by default on Organization and Enterprise plans",
        source_url: "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization",
        last_verified_at: "2026-11-04",
        evidence: {
          trains_by_default: {
            quote: "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings.",
            url: [
              "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization"
            ],
            checked: "2026-11-04",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Admins of a Starter team can toggle off content training at any time in the team's settings.",
            url: [
              "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization"
            ],
            checked: "2026-11-04",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "By default, content training is turned off on Organization and Enterprise plans.",
            url: [
              "https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization"
            ],
            checked: "2026-11-04",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "fireflies.ai",
      name: "Fireflies.ai",
      compliance_status: "compliant",
      summary: 'We do not use personal information for AI model training and we contractually prohibit our vendors from using this information for their own model training. "We also impose a Zero Data Retention policy for meeting content, which includes audio, video, transcripts, and summaries of the meeting, and Fireflies Talk data. This means that your meeting content and Fireflies Talk data is not: (1) stored by any third-party vendor after processing; (2) accessed by any third-party vendor once the service is completed; or (3) used for training internal or external AI models."',
      shared_domain: false,
      last_checked_at: "2026-11-08T18:06:01.777Z",
      auto_published: false,
      source_urls: [
        "https://fireflies.ai/privacy-policy"
      ],
      trains_on_user_data: false,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: "If you close your account, we will delete personal information related to your account within 30 days.",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: "Account personal information deleted within 30 days of account closure",
        retention_days: 30,
        zero_data_retention_offered: "yes",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://fireflies.ai/privacy-policy",
        last_verified_at: "2026-10-16",
        evidence: {
          trains_by_default: {
            quote: "We do not use personal information for AI model training and we contractually prohibit our vendors from using this information for their own model training.",
            url: [
              "https://fireflies.ai/privacy-policy"
            ],
            checked: "2026-12-10",
            origin: "web-fetch-2026-12-10"
          },
          retention_period: {
            quote: "If you close your account, we will delete personal information related to your account within 30 days.",
            url: [
              "https://fireflies.ai/privacy-policy"
            ],
            checked: "2026-10-16",
            origin: "d1-raw:pending_checks#78"
          },
          zero_data_retention_offered: {
            quote: "We also impose a Zero Data Retention policy for meeting content, which includes audio, video, transcripts, and summaries of the meeting, and Fireflies Talk data.",
            url: [
              "https://fireflies.ai/privacy-policy"
            ],
            checked: "2026-11-08",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "frase.io",
      name: "Frase",
      compliance_status: "compliant",
      summary: '"Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models".',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:07.587Z",
      auto_published: false,
      source_urls: [
        "https://www.frase.io/company/terms"
      ],
      trains_on_user_data: false,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.frase.io/company/terms",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models",
            url: [
              "https://www.frase.io/company/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "freshdesk.com",
      name: "Freshdesk Freddy",
      compliance_status: "compliant_with_caveats",
      summary: `"By using the AI Services, unless Customer opts-out as further set forth below and in the Documentation Customer grants Freshworks a royalty-free license to use its Customer Data and AI Output for AI Training and expressly consents to such AI Training." "Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by contacting support@freshworks.com and indicating they wish to opt out of all AI Training." Training is on by default once a business uses Freshworks' AI Services (Freddy AI in Freshdesk). Section 4(d) of the Supplemental Terms gives two opt-out levels, both by emailing support@freshworks.com: \u201COpt Out of Training Collaborative Models\u201D, which keeps the AI Services working, possibly with reduced performance, or \u201COpt Out of All AI Training\u201D, which covers both Collaborative and Custom Models. Freshworks says training stops within seven business days of the opt-out notice, and its training licence expires 180 days after the business terminates the AI Services or opts out. Only the business that holds the Freshworks account can opt out; end users and people who contact a company's Freshdesk helpdesk can't opt out themselves. The Supplemental Terms also say Freshworks will not use or permit customer data to train third-party hosted generative AI models. Where Freshworks' Freddy AI FAQ describes the opt-out differently, the Supplemental Terms take precedence. Source: Freshworks Supplemental Terms (Effective Date March 6, 2026), checked 17 November 2026; Freshworks' legal pages cover Freshdesk.`,
      shared_domain: false,
      last_checked_at: "2026-11-17T09:42:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.freshworks.com/terms/supplemental-terms/"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Account holder emails support@freshworks.com asking to opt out",
        opt_out_url: "https://www.freshworks.com/terms/supplemental-terms/",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.freshworks.com/terms/supplemental-terms/",
        last_verified_at: "2026-11-17",
        evidence: {
          trains_by_default: {
            quote: "By using the AI Services, unless Customer opts-out as further set forth below and in the Documentation Customer grants Freshworks a royalty-free license to use its Customer Data and AI Output for AI Training and expressly consents to such AI Training.",
            url: [
              "https://www.freshworks.com/terms/supplemental-terms/"
            ],
            checked: "2026-11-17",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by contacting support@freshworks.com and indicating they wish to opt out of all AI Training.",
            url: [
              "https://www.freshworks.com/terms/supplemental-terms/"
            ],
            checked: "2026-11-17",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "github.com",
      name: "GitHub Copilot",
      compliance_status: "compliant_with_caveats",
      summary: 'Rated on Copilot Free, Pro and Pro+: "from April 24 onward we will begin using interaction data\u2014specifically inputs, outputs, code snippets, and associated context\u2014from Copilot Free, Pro, and Pro+ users to train and improve our AI models unless you opt out." Opt out in settings under "Privacy". GitHub says "Copilot Business and Copilot Enterprise users are not affected by this update."',
      shared_domain: false,
      last_checked_at: "2026-10-24T16:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://github.blog/changelog/2026-03-25-updates-to-our-privacy-statement-and-terms-of-service-how-we-use-your-data/",
        "https://github.blog/news-insights/company-news/updates-to-github-copilot-interaction-data-usage-policy/",
        "https://github.com/trust-center/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Copilot Business and Copilot Enterprise are not affected by the training change",
        source_url: "https://github.blog/changelog/2026-03-25-updates-to-our-privacy-statement-and-terms-of-service-how-we-use-your-data/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "from April 24 onward we will begin using interaction data\u2014specifically inputs, outputs, code snippets, and associated context\u2014from Copilot Free, Pro, and Pro+ users to train and improve our AI models unless you opt out.",
            url: [
              "https://github.blog/changelog/2026-03-25-updates-to-our-privacy-statement-and-terms-of-service-how-we-use-your-data/",
              "https://github.blog/news-insights/company-news/updates-to-github-copilot-interaction-data-usage-policy/",
              "https://github.com/trust-center/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "from April 24 onward we will begin using interaction data\u2014specifically inputs, outputs, code snippets, and associated context\u2014from Copilot Free, Pro, and Pro+ users to train and improve our AI models unless you opt out.",
            url: [
              "https://github.blog/changelog/2026-03-25-updates-to-our-privacy-statement-and-terms-of-service-how-we-use-your-data/",
              "https://github.blog/news-insights/company-news/updates-to-github-copilot-interaction-data-usage-policy/",
              "https://github.com/trust-center/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "Copilot Business and Copilot Enterprise users are not affected by this update.",
            url: [
              "https://github.blog/changelog/2026-03-25-updates-to-our-privacy-statement-and-terms-of-service-how-we-use-your-data/",
              "https://github.blog/news-insights/company-news/updates-to-github-copilot-interaction-data-usage-policy/",
              "https://github.com/trust-center/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "google.com",
      name: "Gemini",
      compliance_status: "shared_domain_unverified",
      summary: "Policy text is shared across multiple company products \u2014 not verified as specific to this tool.",
      shared_domain: true,
      last_checked_at: "2026-12-10T04:01:05.726Z",
      auto_published: true,
      source_urls: [
        "https://support.google.com/gemini/answer/13594961"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: "Default 18 months, configurable to 3 months, 36 months, or indefinite. Chats reviewed by human reviewers retained for up to three years. Some data retained until Google Account deletion.",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://support.google.com/gemini/answer/13594961",
        last_verified_at: "2026-12-10",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "grammarly.com",
      name: "Grammarly",
      compliance_status: "compliant_with_caveats",
      summary: '"Product improvements include (1) training and validating our AI and machine learning models." "Product Improvement and Training is on for individual users by default." "For Grammarly Free and Premium Accounts: go to account.grammarly.com/security/privacy and click the Product Improvement and Training toggle to turn it off." "For Grammarly Pro accounts with one user: go to account.grammarly.com/admin/data_settings and click the Product Improvement and Training toggle to turn it off." "Only admins can change the Product Improvement and Training setting for multi-user accounts at account.grammarly.com/admin/data_settings." "When this control is turned off, none of the content a user inputs into an application or website where our product is active will be used for training or product improvement for other users. We may still collect non-content data, such as writing statistics, and may use that data for product improvement and training." Sales/Enterprise/Education (and Sales-purchased Pro/Business): Product Improvement and Training is off by default. Source: Grammarly help article Product Improvement and Training Control; fetched 9 November 2026.',
      shared_domain: false,
      last_checked_at: "2026-11-09T11:53:00.000Z",
      auto_published: false,
      source_urls: [
        "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: "Personal data retained as long as necessary to provide products, complete transactions, comply with legal obligations, and resolve disputes. User content for troubleshooting and product improvement typically retained no longer than one year, then deleted or de-identified unless user retains it or legal obligations require longer retention.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Switch off the Product Improvement and Training toggle at account.grammarly.com/security/privacy",
        opt_out_url: "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control",
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control",
        last_verified_at: "2026-11-09",
        evidence: {
          trains_by_default: {
            quote: "Product Improvement and Training is on for individual users by default.",
            url: [
              "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "For Grammarly Free and Premium Accounts: go to account.grammarly.com/security/privacy and click the Product Improvement and Training toggle to turn it off.",
            url: [
              "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "For Grammarly Free and Premium Accounts: go to account.grammarly.com/security/privacy and click the Product Improvement and Training toggle to turn it off.",
            url: [
              "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "For multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on, and an admin can opt out for their entire organization.",
              url: [
                "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/gram.txt"
            },
            opt_out_available: {
              quote: "For multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on, and an admin can opt out for their entire organization.",
              url: [
                "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/gram.txt"
            },
            opt_out_method: {
              quote: "Only admins can change the Product Improvement and Training setting for multi-user accounts at account.grammarly.com/admin/data_settings.",
              url: [
                "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "An admin turns off Product Improvement and Training at account.grammarly.com/admin/data_settings",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "granola.ai",
      name: "Granola",
      compliance_status: "compliant_with_caveats",
      summary: "We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings.",
      shared_domain: false,
      last_checked_at: "2026-10-15T16:02:55.792Z",
      auto_published: false,
      source_urls: [
        "https://docs.granola.ai/help-center/policies/privacy-policy",
        "https://docs.granola.ai/help-center/consent-security-privacy/model-training"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Opt out in Granola account settings",
        opt_out_url: "https://docs.granola.ai/help-center/consent-security-privacy/model-training",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.granola.ai/help-center/policies/privacy-policy",
        last_verified_at: "2026-12-02",
        evidence: {
          trains_by_default: {
            quote: "We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings",
            url: [
              "https://docs.granola.ai/help-center/policies/privacy-policy"
            ],
            checked: "2026-12-02",
            origin: "web-fetch-2026-12-02"
          },
          opt_out_method: {
            quote: "You can opt out at any time.",
            url: [
              "https://docs.granola.ai/help-center/consent-security-privacy/model-training"
            ],
            checked: "2026-12-02",
            origin: "web-fetch-2026-12-02"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "hancocyber.com",
      name: "hancocyber.com",
      compliance_status: "not_ai_tool",
      summary: "If you leave a comment, the comment and its metadata are retained indefinitely.",
      shared_domain: false,
      last_checked_at: "2026-09-18T19:57:27.064Z",
      auto_published: false,
      source_urls: [
        "https://hancocyber.com/privacy-policy/"
      ],
      trains_on_user_data: null,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: "Comments and metadata retained indefinitely; comment opt-in cookies last one year; login cookies last two days; screen options cookies last one year; 'Remember Me' login persists two weeks; post edit cookie expires after 1 day",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://hancocyber.com/privacy-policy/",
        last_verified_at: "2026-09-18",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "harvey.ai",
      name: "Harvey",
      compliance_status: "not_compliant",
      summary: "We use publicly available information (for example, judgments, decisions, public filings, etc.,) to develop, train, and improve our AI platform (\u201C Publicly Available Information \u201D).",
      shared_domain: false,
      last_checked_at: "2026-12-23T16:01:00.972Z",
      auto_published: true,
      source_urls: [
        "https://www.harvey.ai/legal/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.harvey.ai/legal/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "We use publicly available information (for example, judgments, decisions, public filings, etc.,) to develop, train, and improve our AI platform (\u201C Publicly Available Information \u201D).",
            url: [
              "https://www.harvey.ai/legal/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.harvey.ai/legal/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.harvey.ai/legal/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "heygen.com",
      name: "HeyGen",
      compliance_status: "compliant_with_caveats",
      summary: 'HeyGen says it "may use the input that you provide us to improve our services, for example, to train and enhance the models". "You may request to opt-out of this training and enhancement by contacting us". The opt-out is by email, not an account setting.',
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.heygen.com/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Request by contacting HeyGen (no account setting)",
        opt_out_url: "https://www.heygen.com/privacy",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.heygen.com/privacy",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "may use the input that you provide us to improve our services, for example, to train and enhance the models",
            url: [
              "https://www.heygen.com/privacy"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You may request to opt-out of this training and enhancement by contacting us",
            url: [
              "https://www.heygen.com/privacy"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "hubspot.com",
      name: "HubSpot",
      compliance_status: "compliant_with_caveats",
      summary: `HubSpot "may use customer data ... to train and improve HubSpot's own AI models." "By default, the setting will be turned on." "Super Admins can opt out of AI model training at any time". Same terms on the free CRM.`,
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:11.684Z",
      auto_published: false,
      source_urls: [
        "https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Super Admins switch off AI model training in AI settings",
        opt_out_url: "https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "HubSpot may use customer data, as defined in the HubSpot Customer Terms of Service, to train and improve HubSpot\u2019s own AI models.",
            url: [
              "https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training"
            ],
            checked: "2026-10-24",
            origin: "d1-raw:pending_checks#112"
          },
          opt_out_method: {
            quote: "Super Admins can opt out of AI model training at any time by configuring the AI model training option in your AI settings.",
            url: [
              "https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training"
            ],
            checked: "2026-10-24",
            origin: "d1-raw:pending_checks#112"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "ideogram.ai",
      name: "Ideogram",
      compliance_status: "not_compliant",
      summary: 'User information is used "as a matter of our legitimate interests, including ... training the models that power our Services"; the policy lists opt-outs only for marketing and analytics, not training.',
      shared_domain: false,
      last_checked_at: "2026-10-15T16:02:55.792Z",
      auto_published: false,
      source_urls: [
        "https://ideogram.ai/legal/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: false,
      data_retention: "We retain your information for as long as is reasonably necessary for the purposes specified in this Privacy Policy. When determining the length of time to retain information, we consider various criteria, including whether we need the information to continue to administer your account, provide the Services, resolve a dispute, enforce our contractual agreements, prevent harm",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://ideogram.ai/legal/privacy",
        last_verified_at: "2026-10-15",
        evidence: {
          trains_by_default: {
            quote: "as a matter of our legitimate interests, including ... training the models that power our Services",
            url: [
              "https://ideogram.ai/legal/privacy"
            ],
            checked: "2026-10-15",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://ideogram.ai/legal/privacy"
            ],
            checked: "2026-10-15",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://ideogram.ai/legal/privacy"
            ],
            checked: "2026-10-15",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "intercom.com",
      name: "Intercom Fin",
      compliance_status: "compliant_with_caveats",
      summary: `"The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs." "Conversations between our customers' human agents and their end-users are not used for training." "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning." "We will process all customer opt-out requests within 30 days of the submission of your request." Training on Fin conversation content is on by default for standard workspaces (with listed exclusions such as signed BAA, EU/AU regionally hosted workspaces, earlier opt-outs, negotiated contracts signed before September 2025, and trial accounts). The opt-out is workspace-level. Source: Intercom help article dated 8 September 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T09:09:24.000Z",
      auto_published: false,
      source_urls: [
        "https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Settings > Workspace > Security > AI model training and fine-tuning",
        opt_out_url: "https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning",
        last_verified_at: "2026-11-09",
        evidence: {
          trains_by_default: {
            quote: "The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs.",
            url: [
              "https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning.",
            url: [
              "https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "invideo.io",
      name: "InVideo",
      compliance_status: "not_compliant",
      summary: `"We may use your User Data to train, fine-tune or otherwise adjust the parameters of our artificial intelligence and machine-learning models. You can stop this use by deleting the relevant User Data or closing your account". There's no setting to opt out.`,
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://invideo.io/privacy-policy/"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "No setting; the vendor says deleting the data or closing the account stops this use",
        opt_out_url: "https://invideo.io/privacy-policy/",
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://invideo.io/privacy-policy/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "We may use your User Data to train, fine-tune or otherwise adjust the parameters of our artificial intelligence and machine-learning models.",
            url: [
              "https://invideo.io/privacy-policy/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You can stop this use by deleting the relevant User Data or closing your account",
            url: [
              "https://invideo.io/privacy-policy/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://invideo.io/privacy-policy/"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "jasper.ai",
      name: "Jasper",
      compliance_status: "compliant_with_caveats",
      summary: `Rated on the Creator and Pro plans (Jasper's Terms of Service, Version 4.1, effective May 30, 2025, cover these plans; Business plans have separate terms). Section 7: "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper\u2019s artificial intelligence models." Section 3(a): "For users located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving artificial intelligence models." Section 12: "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law." "To exercise this right, submit a request by contacting legal@jasper.ai." The terms describe no opt-out for users outside the UK and EU. The privacy policy (effective May 30, 2025) does not mention model training. Sources: Jasper Terms of Service and Privacy Policy, checked 2 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-02T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.jasper.ai/legal/terms",
        "https://www.jasper.ai/legal/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "UK and EU users: object by emailing legal@jasper.ai (no account setting described; no opt-out described for other regions)",
        opt_out_url: "https://www.jasper.ai/legal/terms",
        opt_out_available_on: "paid",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.jasper.ai/legal/terms",
        last_verified_at: "2026-12-02",
        evidence: {
          trains_by_default: {
            quote: "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper\u2019s artificial intelligence models.",
            url: [
              "https://www.jasper.ai/legal/terms"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law.",
            url: [
              "https://www.jasper.ai/legal/terms",
              "https://www.jasper.ai/legal/privacy"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "For users located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving artificial intelligence models.",
            url: [
              "https://www.jasper.ai/legal/terms"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "jetbrains.com",
      name: "JetBrains AI Assistant",
      compliance_status: "compliant_with_caveats",
      summary: '"Detailed code-related data can be used for product improvement and training AI models." For the free Non-commercial licence: "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings."',
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-service/",
        "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Opt out in the product settings",
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-service/",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "Detailed code-related data can be used for product improvement and training AI models.",
            url: [
              "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-service/",
              "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You may opt out in the product settings.",
            url: [
              "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-service/",
              "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        paid_personal: {
          tier: "paid_personal",
          source_url: "https://www.jetbrains.com/legal/docs/terms/product_data_collection/",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "We do not collect Detailed code-related data from our commercial users unless explicit, informed consent has been obtained in advance.",
              url: [
                "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/jbdata.txt"
            },
            opt_out_available: {
              quote: "We do not collect Detailed code-related data from our commercial users unless explicit, informed consent has been obtained in advance.",
              url: [
                "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/jbdata.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://www.jetbrains.com/legal/docs/terms/product_data_collection/",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "Detailed code-related data can be used for product improvement and training AI models. [\u2026] Additionally, collecting Detailed code-related data is disallowed by default and can only be enabled by a company admin.",
              url: [
                "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/jbdata.txt"
            },
            opt_out_available: {
              quote: "Detailed code-related data can be used for product improvement and training AI models. [\u2026] Additionally, collecting Detailed code-related data is disallowed by default and can only be enabled by a company admin.",
              url: [
                "https://www.jetbrains.com/legal/docs/terms/product_data_collection/"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/jbdata.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "kagi.com",
      name: "Kagi",
      compliance_status: "compliant",
      summary: "When using third party AI model providers, we are using privacy-respecting services that do not save the data or use it for training, whenever possible.",
      shared_domain: false,
      last_checked_at: "2026-11-18T04:01:12.184Z",
      auto_published: true,
      source_urls: [
        "https://kagi.com/privacy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "Load Balancer Logs: 7 days; Virtual Machine Logs: 7 days; Sentry: 90 days; Assistant threads: 1 day (default, auto-delete); Reported threads: 30 days; Web page summaries: max 1 day",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: "Kagi Assistant threads are deleted after one day by default",
        retention_days: 1,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://kagi.com/privacy",
        last_verified_at: "2026-11-18",
        evidence: {
          trains_by_default: {
            quote: "When using third party AI model providers, we are using privacy-respecting services that do not save the data or use it for training, whenever possible.",
            url: [
              "https://kagi.com/privacy"
            ],
            checked: "2026-11-18",
            origin: "d1-raw:pending_checks#162"
          },
          retention_period: {
            quote: "By default and unless otherwise stated, Kagi Assistant automatically deletes conversation threads after one day.",
            url: [
              "https://kagi.com/privacy"
            ],
            checked: "2026-11-18",
            origin: "d1-raw:pending_checks#162"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "kimi.com",
      name: "Kimi",
      compliance_status: "compliant_with_caveats",
      summary: `"the platform may use users' input data, instructions, and generated responses for model training." "If you do not want your conversation data to be used for training, you can contact customer support at support@moonshot.cn and submit a request. We will complete the opt-out registration within 5-7 working days after verifying your identity, and will stop using your content for model training." "Account-level opt-out: Per-conversation or per-file opt-out is not currently supported." "Once registration is complete, neither your historical conversation data nor any newly generated data will be included in the model training dataset." Kimi Business (enterprise) data does not enter the model training pipeline by default. Source: kimi.com/en/help/others/data-usage, updated 5 November 2026; fetched 9 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T11:53:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.kimi.com/en/help/others/data-usage"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Email support@moonshot.cn; registered within 5-7 working days",
        opt_out_url: "https://www.kimi.com/en/help/others/data-usage",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Kimi Business (enterprise) data does not enter the training pipeline",
        source_url: "https://www.kimi.com/en/help/others/data-usage",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "the platform may use users' input data, instructions, and generated responses for model training.",
            url: [
              "https://www.kimi.com/en/help/others/data-usage"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "If you do not want your conversation data to be used for training, you can contact customer support at support@moonshot.cn and submit a request.",
            url: [
              "https://www.kimi.com/en/help/others/data-usage"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.",
            url: [
              "https://www.kimi.com/en/help/others/data-usage"
            ],
            checked: "2026-10-24",
            origin: "d1-raw:pending_checks#114"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://www.kimi.com/en/help/others/data-usage",
          last_verified_at: "2026-10-24",
          evidence: {
            trains_by_default: {
              quote: "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.",
              url: [
                "https://www.kimi.com/en/help/others/data-usage"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.",
              url: [
                "https://www.kimi.com/en/help/others/data-usage"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "kling.ai",
      name: "Kling AI",
      compliance_status: "compliant_with_caveats",
      summary: '"Kling AI may process usage data, aggregated data, or Input for its lawful business purposes" including to "(f) create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services." "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai." That is a support-only revocation on a default-on licence. The revocation may not reach usage or aggregated data. The privacy policy says nothing about training. Sources: Kling AI User Policy and Privacy Policy, last updated / effective 21 April 2026.',
      shared_domain: false,
      last_checked_at: "2026-11-10T11:39:00.000Z",
      auto_published: false,
      source_urls: [
        "https://kling.ai/docs/user-policy",
        "https://kling.ai/docs/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Email support@kling.ai to revoke the authorisation",
        opt_out_url: "https://kling.ai/docs/user-policy",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://kling.ai/docs/user-policy",
        last_verified_at: "2026-11-10",
        evidence: {
          trains_by_default: {
            quote: "(f) create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services.",
            url: [
              "https://kling.ai/docs/user-policy"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai.",
            url: [
              "https://kling.ai/docs/user-policy"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "lovable.dev",
      name: "Lovable",
      compliance_status: "compliant_with_caveats",
      summary: 'Trains on Customer Content; "You can opt out of model training at any time in your account settings, on any plan, at no cost". Business/Enterprise content is not trained on.',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:03.657Z",
      auto_published: false,
      source_urls: [
        "https://lovable.dev/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Opt out in account settings, on any plan",
        opt_out_url: "https://lovable.dev/privacy",
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://lovable.dev/privacy",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "We use Customer Content and Usage Data \u2014 which may include Personal Data \u2014 to train, develop, fine-tune, and improve our AI models and AI-powered features",
            url: [
              "https://lovable.dev/privacy"
            ],
            checked: "2026-10-24",
            origin: "d1-raw:pending_checks#107"
          },
          opt_out_method: {
            quote: "You can opt out of model training at any time in your account settings, on any plan, at no cost",
            url: [
              "https://lovable.dev/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "You can opt out of model training at any time in your account settings, on any plan, at no cost",
            url: [
              "https://lovable.dev/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "lumalabs.ai",
      name: "Luma AI (Dream Machine)",
      compliance_status: "not_compliant",
      summary: "Train, develop, and improve the artificial intelligence, machine learning, and models that we use to support our Services",
      shared_domain: false,
      last_checked_at: "2026-10-26T04:01:07.790Z",
      auto_published: false,
      source_urls: [
        "https://lumalabs.ai/legal/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://lumalabs.ai/legal/privacy-policy",
        last_verified_at: "2026-10-26",
        evidence: {
          trains_by_default: {
            quote: "Train, develop, and improve the artificial intelligence, machine learning, and models that we use to support our Services",
            url: [
              "https://lumalabs.ai/legal/privacy-policy"
            ],
            checked: "2026-10-26",
            origin: "d1-raw:pending_checks#120"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://lumalabs.ai/legal/privacy-policy"
            ],
            checked: "2026-10-26",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://lumalabs.ai/legal/privacy-policy"
            ],
            checked: "2026-10-26",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "mailchimp.com",
      name: "Mailchimp",
      compliance_status: "unrated",
      summary: '"We may use your Inputs and Outputs, including Customer Data, for machine learning purposes in order to develop and improve the AI Model, the Services, and similar products and features, and you instruct us to process Customer Data for such purposes. You may select preferences about your data by visiting your account settings." The only documented setting (Data analytics) never mentions AI, models or training. The published pages do not clearly say whether this use is on by default, or whether that setting would stop it. Sources: Mailchimp Terms, updated 10 October 2025; Mailchimp help page Set account security options, no page date, fetched 10 November 2026.',
      shared_domain: false,
      last_checked_at: "2026-11-10T11:45:00.000Z",
      auto_published: false,
      source_urls: [
        "https://mailchimp.com/legal/terms/",
        "https://mailchimp.com/help/set-account-security-options/"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://mailchimp.com/legal/terms/",
        last_verified_at: "2026-11-10",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "meshy.ai",
      name: "Meshy",
      compliance_status: "compliant_with_caveats",
      summary: '"Meshy may use Customer Inputs and Customer Outputs (collectively, "User Content") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order. You may opt out of such use by contacting support@meshy.ai." Training is on for Free/Pro unless you email support. Enterprise is not trained on under this clause. The opt-out is by email, not an in-product setting. Source: Meshy Terms of Use, last updated 19 September 2026.',
      shared_domain: false,
      last_checked_at: "2026-11-10T11:39:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.meshy.ai/terms-of-use"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Email support@meshy.ai (no in-product setting)",
        opt_out_url: "https://www.meshy.ai/terms-of-use",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Enterprise customers are outside this training clause",
        source_url: "https://www.meshy.ai/terms-of-use",
        last_verified_at: "2026-11-10",
        evidence: {
          trains_by_default: {
            quote: 'Meshy may use Customer Inputs and Customer Outputs (collectively, "User Content") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order.',
            url: [
              "https://www.meshy.ai/terms-of-use"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You may opt out of such use by contacting support@meshy.ai.",
            url: [
              "https://www.meshy.ai/terms-of-use"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "from non-Enterprise Customers to train, validate, test, or improve Services",
            url: [
              "https://www.meshy.ai/terms-of-use"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "microsoft.com",
      name: "Microsoft Copilot",
      compliance_status: "shared_domain_unverified",
      summary: "Policy text is shared across multiple company products \u2014 not verified as specific to this tool.",
      shared_domain: true,
      last_checked_at: "2026-11-29T04:01:11.458Z",
      auto_published: true,
      source_urls: [
        "https://support.microsoft.com/en-us/microsoft-copilot/privacy-faq-for-microsoft-copilot"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: "By default, we store conversation activity for 18 months.",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://support.microsoft.com/en-us/microsoft-copilot/privacy-faq-for-microsoft-copilot",
        last_verified_at: "2026-11-29",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "midjourney.com",
      name: "Midjourney",
      compliance_status: "not_compliant",
      summary: 'Public Summary of Training Content: "Was data from user interactions with the AI model (e.g. user input and prompts) used to train the model? \u2612 Yes" (Text and Image). AB2013 Documentation: "Data from third parties and Midjourney users: Non-public data from third party providers and data our users provide through use of the Midjourney service." No training opt-out found (only robots.txt/crawler controls and CCPA sale/sharing).',
      shared_domain: false,
      last_checked_at: "2026-11-05T00:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content",
        "https://docs.midjourney.com/hc/en-us/articles/42829949256205-AB2013-Documentation"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "Personal Data retained only as long as necessary for stated purposes; Usage Data generally retained for shorter period except when used for security or functionality improvements or legally required; data retained to comply with legal obligations, resolve disputes, and enforce agreements",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content",
        last_verified_at: "2026-11-05",
        evidence: {
          trains_by_default: {
            quote: "Was data from user interactions with the AI model (e.g. user input and prompts) used to train the model? \u2612 Yes",
            url: [
              "https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content"
            ],
            checked: "2026-11-05",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content",
              "https://docs.midjourney.com/hc/en-us/articles/42829949256205-AB2013-Documentation"
            ],
            checked: "2026-11-05",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content",
              "https://docs.midjourney.com/hc/en-us/articles/42829949256205-AB2013-Documentation"
            ],
            checked: "2026-11-05",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "miro.com",
      name: "Miro",
      compliance_status: "compliant_with_caveats",
      summary: `Rated on Miro's Free plan. Miro AI Terms (effective July 17, 2024): "If your use of Miro\u2019s Service is not through a subscription to a Miro enterprise plan (e.g. if you are on a free, starter, business, or equivalent plan), and Miro seeks to use your Input and Output for improving its AI Features, including for training or fine tuning underlying models, Miro will provide you with reasonable means to object to such use." "Miro will remove direct identifiers when using Input and Output to improve AI Features consistent with industry standards." Miro's help article on Miro AI quality improvements (no printed date; Miro's Help Center shows it was last edited 15 September 2026): "Starting February 3, 2025, we will collect AI interaction data from Free Plan users to improve Miro AI features like AI summaries, diagrams and sidekicks." "Admins on a free Plan can disable data collection any time." Free-plan AI interaction data is collected by default and an admin can switch it off, so PolicyPeek rates the Free plan as training by default with an opt-out. Only an admin can switch it off. PolicyPeek counts using your data, including de-identified data, to improve AI features as training (ruling 29 November 2026), even though Miro's help pages say it does not use AI interactions to train or fine-tune models. Miro's Trust Center (undated) says only opted-in, non-enterprise user data may be used for AI improvement, which conflicts with the help article's Free-plan default. The same help article says only Free Plan interaction data is used to improve Miro AI, although the AI Terms would also let Miro use Starter and Business data, with a means to object. Enterprise customers are asked for consent first and can withdraw it. Guests and Visitors on paid and Education plans are excluded from collection. Sources: Miro AI Terms (effective July 17, 2024) and Privacy Policy (effective August 1, 2025), checked 29 November 2026. The help articles and Trust Center carry no printed date; PolicyPeek saved their text on 29 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-29T11:47:46.000Z",
      auto_published: false,
      source_urls: [
        "https://miro.com/legal/ai-features-addendum/",
        "https://miro.com/legal/privacy-policy/",
        "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements",
        "https://help.miro.com/hc/en-us/articles/11277533556626-Miro-AI-Admin-security",
        "https://trust.miro.com/"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: "Miro may retain Services Data for as long as necessary for the purposes described in this Privacy Policy.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Free-plan admins disable AI data collection",
        opt_out_url: "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements",
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "AI Terms treat enterprise plans separately from free, starter and business plans",
        source_url: "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements",
        last_verified_at: "2026-11-29",
        evidence: {
          trains_by_default: {
            quote: "Starting February 3, 2025, we will collect AI interaction data from Free Plan users to improve Miro AI features like AI summaries, diagrams and sidekicks.",
            url: [
              "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements"
            ],
            checked: "2026-11-29",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Admins on a free Plan can disable data collection any time.",
            url: [
              "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements"
            ],
            checked: "2026-11-29",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "Admins on a free Plan can disable data collection any time.",
            url: [
              "https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements"
            ],
            checked: "2026-11-29",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "If your use of Miro\u2019s Service is not through a subscription to a Miro enterprise plan (e.g. if you are on a free, starter, business, or equivalent plan), and Miro seeks to use your Input and Output for improving its AI Features, including for training or fine tuning underlying models, Miro will provide you with reasonable means to object to such use.",
            url: [
              "https://miro.com/legal/ai-features-addendum/"
            ],
            checked: "2026-11-29",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "mistral.ai",
      name: "Mistral Vibe (formerly Le Chat)",
      compliance_status: "compliant_with_caveats",
      summary: `"your input and output data (such as conversations, documents, and other user-provided content) may be included in Mistral's model training programs." "Vibe: users are not opted out by default and can opt out at any time in their settings."`,
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Vibe: opt out in your settings; Teams admins can switch it off organisation-wide",
        opt_out_url: "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Vibe Enterprise is opted out of training by default",
        source_url: "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "your input and output data (such as conversations, documents, and other user-provided content) may be included in Mistral's model training programs.",
            url: [
              "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Vibe: users are not opted out by default and can opt out at any time in their settings.",
            url: [
              "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "Vibe (Enterprise): customers are opted out of training by default",
            url: [
              "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
            ],
            checked: "2026-10-24",
            origin: "d1-raw:pending_checks#113"
          }
        }
      },
      tier_facts: {
        api_sdk: {
          tier: "api_sdk",
          source_url: "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training",
          last_verified_at: "2026-10-28",
          evidence: {
            opt_out_available: {
              quote: "You may opt out of data training for Mistral Studio and related API services by following the steps below:",
              url: [
                "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/mistral.txt"
            },
            opt_out_method: {
              quote: "In the Admin panel, open the Privacy menu in the left-hand navigation bar. Under the Anonymous improvement data section, disable the toggle to prevent API calls and related data from being used to improve Mistral's services.",
              url: [
                "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/mistral.txt"
            }
          },
          trains_by_default: "unclear",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "Admin panel > Privacy > Anonymous improvement data: turn the toggle off",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "Vibe: users are not opted out by default and can opt out at any time in their settings. [\u2026] Vibe (Teams): Administrators can disable data training usage for the entire organization.",
              url: [
                "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/mistral.txt"
            },
            opt_out_available: {
              quote: "Vibe (Teams): Administrators can disable data training usage for the entire organization.",
              url: [
                "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/mistral.txt"
            },
            opt_out_method: {
              quote: "Select Vibe under the Manage section. Under the Privacy section, disable the toggle labelled Allow your interactions to be used to train our models.",
              url: [
                "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/audit/mistral.txt"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: 'An administrator opens the Admin panel, selects Vibe, then turns off "Allow your interactions to be used to train our models" under Privacy',
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "moises.ai",
      name: "Moises",
      compliance_status: "compliant",
      summary: '"MOISES DOES NOT HAVE THE RIGHT TO AND WILL NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN OR FINE-TUNE ARTIFICIAL INTELLIGENCE OR MACHINE LEARNING MODELS UNLESS YOU HAVE EXPRESSLY AUTHORIZED SUCH USE IN WRITING OR VIA AN ELECTRONIC OPT-IN MECHANISM."',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://moises.ai/terms/",
        "https://moises.ai/privacy/"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://moises.ai/terms/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "MOISES DOES NOT HAVE THE RIGHT TO AND WILL NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN OR FINE-TUNE ARTIFICIAL INTELLIGENCE OR MACHINE LEARNING MODELS UNLESS YOU HAVE EXPRESSLY AUTHORIZED SUCH USE IN WRITING OR VIA AN ELECTRONIC OPT-IN MECHANISM.",
            url: [
              "https://moises.ai/terms/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "monday.com",
      name: "Monday.com AI",
      compliance_status: "compliant",
      summary: `"monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so." "Such data will not be shared with third parties and may be retained by us for up to 60 days." "To clarify, regardless of whether your Admin(s) opts-out, such data will not be used to train models." The admin opt-out covers using interaction data to improve monday.com's Services, not training (which the AI Terms say never happens). Source: monday AI Terms, last updated 5 May 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T09:09:24.000Z",
      auto_published: false,
      source_urls: [
        "https://monday.com/l/legal/ai/"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://monday.com/l/legal/ai/",
        last_verified_at: "2026-11-09",
        evidence: {
          trains_by_default: {
            quote: "monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so.",
            url: [
              "https://monday.com/l/legal/ai/"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "n8n.io",
      name: "n8n",
      compliance_status: "compliant",
      summary: '"We do not use any personal data, including data received through any third-party services, for developing, improving, or training AI and/or ML models."',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:16.453Z",
      auto_published: false,
      source_urls: [
        "https://n8n.io/legal/privacy/"
      ],
      trains_on_user_data: false,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://n8n.io/legal/privacy/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "We do not use any personal data, including data received through any third-party services, for developing, improving, or training AI and/or ML models.",
            url: [
              "https://n8n.io/legal/privacy/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "notion.com",
      name: "Notion AI",
      compliance_status: "compliant",
      summary: "By default, neither Notion nor our AI providers use your Customer Data to train any models.",
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.notion.com/help/notion-ai-security-practices"
      ],
      trains_on_user_data: false,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: "Free, Plus and Business: the AI provider keeps data for 30 days or fewer, then deletes it",
        retention_days: 30,
        zero_data_retention_offered: "yes",
        business_plan_differs: "yes",
        business_plan_note: "Training is the same on every plan; AI-provider retention differs (Enterprise: mostly zero data retention)",
        source_url: "https://www.notion.com/help/notion-ai-security-practices",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "By default, neither Notion nor our AI providers use your Customer Data to train any models.",
            url: [
              "https://www.notion.com/help/notion-ai-security-practices"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          retention_period: {
            quote: "Free, Plus, and Business: AI provider retains your data for 30 days or fewer, then deletes it.",
            url: [
              "https://www.notion.com/help/notion-ai-security-practices"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          zero_data_retention_offered: {
            quote: "Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward.",
            url: [
              "https://www.notion.com/help/notion-ai-security-practices"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          business_plan_differs: {
            quote: "Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward.",
            url: [
              "https://www.notion.com/help/notion-ai-security-practices"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://www.notion.com/help/notion-ai-security-practices",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "By default, neither Notion nor our AI providers use your Customer Data to train any models.",
              url: [
                "https://www.notion.com/help/notion-ai-security-practices"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/notion-ai-security-practices.txt"
            },
            opt_out_available: {
              quote: "By default, neither Notion nor our AI providers use your Customer Data to train any models.",
              url: [
                "https://www.notion.com/help/notion-ai-security-practices"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/notion-ai-security-practices.txt"
            },
            retention_days: {
              quote: "Free, Plus, and Business [\u2026] AI provider retains your data for 30 days or fewer, then deletes it.",
              url: [
                "https://www.notion.com/help/notion-ai-security-practices"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/notion-ai-security-practices.txt"
            },
            retention_note: {
              quote: "Free, Plus, and Business [\u2026] AI provider retains your data for 30 days or fewer, then deletes it.",
              url: [
                "https://www.notion.com/help/notion-ai-security-practices"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/notion-ai-security-practices.txt"
            },
            dpa_available: {
              quote: "enter into a written agreement that imposes data protection obligations consistent with our commitments to you, as described in our Data Processing Addendum",
              url: [
                "https://www.notion.com/help/notion-ai-security-practices"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/notion-ai-security-practices.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "yes",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: 30,
          retention_note: "Applies to Notion's AI providers on the Free, Plus and Business plans. Enterprise varies by model.",
          dpa_url: null
        }
      }
    },
    {
      domain: "openai.com",
      name: "ChatGPT",
      compliance_status: "compliant_with_caveats",
      summary: `"When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models." "To opt out, turn off Improve the model for everyone under Settings > Data controls in ChatGPT, or select Do not train on my content in our Privacy Portal." "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models." Conversations you give feedback on may still be used.`,
      shared_domain: false,
      last_checked_at: "2026-10-28T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
        "https://openai.com/policies/row-privacy-policy/"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: "Personal Data retained as long as needed to provide Services or for legitimate business purposes including resolving disputes, safety, security, and legal compliance. Specific retention periods vary by data type: user-deletable data removed within 30 days of deletion request unless retention needed for safety/legal reasons; Temporary Chats auto-deleted within 30 days unless safety/legal reasons require retention; some data retained longer for security, safety, or legal reasons.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: 'Turn off "Improve the model for everyone" in Settings > Data controls, or use the Privacy Portal',
        opt_out_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Business, Enterprise, Edu and API inputs and outputs are not used to improve models by default",
        source_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.",
            url: [
              "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "To opt out, turn off Improve the model for everyone under Settings > Data controls in ChatGPT, or select Do not train on my content in our Privacy Portal.",
            url: [
              "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.",
            url: [
              "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
            ],
            checked: "2026-10-28",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        api_sdk: {
          tier: "api_sdk",
          source_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.",
              url: [
                "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.",
              url: [
                "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.",
              url: [
                "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.",
              url: [
                "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "otter.ai",
      name: "Otter.ai",
      compliance_status: "compliant_with_caveats",
      summary: `"training our proprietary AI technology on de-identified audio recordings and on transcriptions (which may contain Personal Information)" "Navigate to Account Settings > Meetings. Scroll down to Feedback and Training. Next to Help improve Otter, set your preference in the drop-down to Don't allow sharing." "If your setting is set to Don't allow sharing, when submitting feedback, Otter will not access your conversation for training and product improvement." "Access to all past conversations will be removed for training. Future conversations will not be used for training." The Meetings > Feedback and Training control is account-wide. The privacy policy (effective 16 June 2026) still lists de-identified audio/transcript training as a processing purpose and does not name that control, so these steps are Otter's documented feedback/training opt-out rather than a claim that every training purpose stops. Sources: help.otter.ai Provide feedback to Otter (updated 26 August 2025); otter.ai/privacy-policy; fetched 9 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T11:53:00.000Z",
      auto_published: false,
      source_urls: [
        "https://otter.ai/privacy-policy",
        "https://help.otter.ai/hc/en-us/articles/25352082563863-Provide-feedback-to-Otter"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Account Settings > Meetings > Feedback and Training: set Help improve Otter to Don't allow sharing",
        opt_out_url: "https://help.otter.ai/hc/en-us/articles/25352082563863-Provide-feedback-to-Otter",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://otter.ai/privacy-policy",
        last_verified_at: "2026-11-09",
        evidence: {
          trains_by_default: {
            quote: "training our proprietary AI technology on de-identified audio recordings and on transcriptions (which may contain Personal Information)",
            url: [
              "https://otter.ai/privacy-policy"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Navigate to Account Settings > Meetings. Scroll down to Feedback and Training. Next to Help improve Otter, set your preference in the drop-down to Don't allow sharing.",
            url: [
              "https://help.otter.ai/hc/en-us/articles/25352082563863-Provide-feedback-to-Otter"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "perplexity.ai",
      name: "Perplexity AI",
      compliance_status: "compliant_with_caveats",
      summary: `"For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training." "To opt out of AI training: navigate to Account settings, go to the Preferences page, locate the AI data retention toggle (also called AI Data Usage), and toggle it off." "Opt-outs only apply to data collected after the opt-out date. Previously collected training data cannot be deleted or removed." "Enterprise customers' data is never used or retained for training AI models." "Data may still be processed for service operation, legal compliance, and product improvement." Sources: perplexity.ai/help-center Data Collection at Perplexity (last modified 31 August 2026) and Account Settings; fetched 9 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T11:53:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity",
        "https://www.perplexity.ai/help-center/en/articles/10352990-account-settings"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Account settings > Preferences: switch off the AI data retention toggle",
        opt_out_url: null,
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Enterprise data is never used for AI training",
        source_url: "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity",
        last_verified_at: "2026-10-28",
        evidence: {
          trains_by_default: {
            quote: "For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training.",
            url: [
              "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          opt_out_method: {
            quote: "To opt out of AI training: navigate to Account settings, go to the Preferences page, locate the AI data retention toggle (also called AI Data Usage), and toggle it off.",
            url: [
              "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity",
              "https://www.perplexity.ai/help-center/en/articles/10352990-account-settings"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training.",
            url: [
              "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          },
          business_plan_differs: {
            quote: "As a Perplexity Enterprise user, your data is never used for AI training purposes.",
            url: [
              "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
            ],
            checked: "2026-10-28",
            origin: "qa-snapshot"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity",
          last_verified_at: "2026-10-28",
          evidence: {
            trains_by_default: {
              quote: "As a Perplexity Enterprise user, your data is never used for AI training purposes.",
              url: [
                "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/perplexity-data-collection.txt"
            },
            opt_out_available: {
              quote: "As a Perplexity Enterprise user, your data is never used for AI training purposes.",
              url: [
                "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/perplexity-data-collection.txt"
            },
            retention_note: {
              quote: "Uploaded files are retained for only 7 days",
              url: [
                "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity"
              ],
              checked: "2026-10-28",
              origin: "tier-facts-2026-12-24:research/qa-sources/2026-10-28/perplexity-data-collection.txt"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: "Uploaded files are kept for 7 days. No single period is stated for other data.",
          dpa_url: null
        }
      }
    },
    {
      domain: "photoroom.com",
      name: "Photoroom",
      compliance_status: "compliant_with_caveats",
      summary: `"By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom's products and services." "You can opt-out of this at any time by changing the settings on your account in the app under Data Control."`,
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:15.948Z",
      auto_published: false,
      source_urls: [
        "https://www.photoroom.com/legal/terms-and-conditions"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "In-app account settings > Data Control",
        opt_out_url: "https://www.photoroom.com/legal/terms-and-conditions",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.photoroom.com/legal/terms-and-conditions",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom's products and services.",
            url: [
              "https://www.photoroom.com/legal/terms-and-conditions"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "You can opt-out of this at any time by changing the settings on your account in the app under Data Control.",
            url: [
              "https://www.photoroom.com/legal/terms-and-conditions"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "pictory.ai",
      name: "Pictory AI",
      compliance_status: "compliant",
      summary: '"Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing."',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://pictory.ai/terms-of-service"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://pictory.ai/terms-of-service",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing.",
            url: [
              "https://pictory.ai/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "pika.art",
      name: "Pika",
      compliance_status: "not_compliant",
      summary: '"Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models"; no training opt-out found.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://pika.art/terms-of-service"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://pika.art/terms-of-service",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models",
            url: [
              "https://pika.art/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://pika.art/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://pika.art/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "poe.com",
      name: "Poe",
      compliance_status: "not_compliant",
      summary: '"Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models." Poe account settings cover model providers, not developers; no opt-out for developer training.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://poe.com/pages/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://poe.com/pages/privacy",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models.",
            url: [
              "https://poe.com/pages/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://poe.com/pages/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://poe.com/pages/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "raycast.com",
      name: "Raycast AI",
      compliance_status: "compliant",
      summary: 'Policy states: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://www.raycast.com/privacy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: false,
      data_retention: "Generally, we store Personal Data until it is no longer necessary to provide the Service or until your account is deleted \u2013 whichever comes first. When it is no longer necessary to retain your Personal Data, we will delete or anonymise it.",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "yes",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.raycast.com/privacy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention.",
            url: [
              "https://www.raycast.com/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          },
          zero_data_retention_offered: {
            quote: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention.",
            url: [
              "https://www.raycast.com/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "read.ai",
      name: "Read AI",
      compliance_status: "not_compliant",
      summary: "Provide, maintain, and improve (consistent with your account settings) our Services, including maintaining user accounts with us and using information to train and improve our models within our Services",
      shared_domain: false,
      last_checked_at: "2026-12-23T16:02:23.697Z",
      auto_published: true,
      source_urls: [
        "https://www.read.ai/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "We store your audio and video information, including information derived therefrom, in accordance with our internal policies, but in no case for longer than 2 years. For paid accounts, we will store your data until you (i) stop paying, or (ii) request that we delete some or all of your data.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: "Audio and video stored no longer than 2 years",
        retention_days: 730,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.read.ai/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "Provide, maintain, and improve (consistent with your account settings) our Services, including maintaining user accounts with us and using information to train and improve our models within our Services",
            url: [
              "https://www.read.ai/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.read.ai/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.read.ai/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          retention_period: {
            quote: "We store your audio and video information, including information derived therefrom, in accordance with our internal policies, but in no case for longer than 2 years.",
            url: [
              "https://www.read.ai/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "recraft.ai",
      name: "Recraft",
      compliance_status: "compliant_with_caveats",
      summary: `Policy states: "We may use such information, including content you submit through our MCP server, to train Recraft's own proprietary AI models, but you may disallow such use of your information by opting out in your account profile settings."`,
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://www.recraft.ai/legal/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Opt out in account profile settings",
        opt_out_url: "https://www.recraft.ai/legal/privacy",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.recraft.ai/legal/privacy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "We may use such information, including content you submit through our MCP server, to train Recraft's own proprietary AI models, but you may disallow such use of your information by opting out in your account profile settings.",
            url: [
              "https://www.recraft.ai/legal/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "you may disallow such use of your information by opting out in your account profile settings.",
            url: [
              "https://www.recraft.ai/legal/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        api_sdk: {
          tier: "api_sdk",
          source_url: "https://www.recraft.ai/legal/privacy",
          last_verified_at: "2026-12-23",
          evidence: {
            trains_by_default: {
              quote: "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content.",
              url: [
                "https://www.recraft.ai/legal/privacy"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:data-updates/2026-12-23-wave1-facts-enrichment/web-evidence.json"
            },
            opt_out_available: {
              quote: "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content.",
              url: [
                "https://www.recraft.ai/legal/privacy"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:data-updates/2026-12-23-wave1-facts-enrichment/web-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://www.recraft.ai/legal/privacy",
          last_verified_at: "2026-12-23",
          evidence: {
            trains_by_default: {
              quote: "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content.",
              url: [
                "https://www.recraft.ai/legal/privacy"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:data-updates/2026-12-23-wave1-facts-enrichment/web-evidence.json"
            },
            opt_out_available: {
              quote: "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content.",
              url: [
                "https://www.recraft.ai/legal/privacy"
              ],
              checked: "2026-12-23",
              origin: "tier-facts-2026-12-24:data-updates/2026-12-23-wave1-facts-enrichment/web-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "remove.bg",
      name: "Remove.bg",
      compliance_status: "not_compliant",
      summary: '"We may also analyze your activity, content, media uploads and related data in your account ... to train our algorithms, models and AI products and services using machine learning to develop, improve and provide our Service." The only opt-outs offered are analytics and marketing.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://www.remove.bg/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.remove.bg/privacy",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "to train our algorithms, models and AI products and services using machine learning to develop, improve and provide our Service.",
            url: [
              "https://www.remove.bg/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.remove.bg/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.remove.bg/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "replit.com",
      name: "Replit AI",
      compliance_status: "unrated",
      summary: "We may disclose Personal Data to advertising partners to provide you with personalized ads on third-party platforms, which may constitute a 'sale' or 'sharing' of Personal Data. To opt-out of the sale or sharing of Personal Data, use the Do Not Sell link",
      shared_domain: false,
      last_checked_at: "2026-09-03T10:43:26.622Z",
      auto_published: false,
      source_urls: [
        "https://replit.com/privacy-policy"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://replit.com/privacy-policy",
        last_verified_at: "2026-09-03",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "retool.com",
      name: "Retool AI",
      compliance_status: "compliant",
      summary: 'Policy states: "With respect to Google Workspace APIs, Retool does not retain user data obtained through Google Workspace APIs to develop, improve, or train generalized AI and/or ML models."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://docs.retool.com/legal/privacy-policy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.retool.com/legal/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "With respect to Google Workspace APIs, Retool does not retain user data obtained through Google Workspace APIs to develop, improve, or train generalized AI and/or ML models.",
            url: [
              "https://docs.retool.com/legal/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "rev.com",
      name: "Rev",
      compliance_status: "compliant",
      summary: 'Policy states: "We do not permit our AI and communications service providers to use your call recordings, transcripts, or messages to train their own models or for any purpose other than providing services to Rev."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://www.rev.com/legal/privacy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "We keep call recordings and transcripts for 12 months unless needed longer to resolve a dispute or comply with law. Pre-account files are permanently deleted within 7 days after upload if not claimed.",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: "Call recordings and transcripts kept for 12 months",
        retention_days: 365,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.rev.com/legal/privacy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "We do not permit our AI and communications service providers to use your call recordings, transcripts, or messages to train their own models or for any purpose other than providing services to Rev.",
            url: [
              "https://www.rev.com/legal/privacy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          },
          retention_period: {
            quote: "We keep call recordings and transcripts for 12 months unless needed longer to resolve a dispute or comply with law.",
            url: [
              "https://www.rev.com/legal/privacy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "runway.com",
      name: "Runway",
      compliance_status: "not_compliant",
      summary: 'Terms of use: "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes)." The only opt-out in the terms is from arbitration; no training opt-out found.',
      shared_domain: false,
      last_checked_at: "2026-11-04T00:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://runway.com/terms-of-use"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://runway.com/terms-of-use",
        last_verified_at: "2026-11-04",
        evidence: {
          trains_by_default: {
            quote: "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes).",
            url: [
              "https://runway.com/terms-of-use"
            ],
            checked: "2026-11-04",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://runway.com/terms-of-use"
            ],
            checked: "2026-11-04",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://runway.com/terms-of-use"
            ],
            checked: "2026-11-04",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "semrush.com",
      name: "Semrush",
      compliance_status: "compliant",
      summary: '"Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input."',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:08.099Z",
      auto_published: false,
      source_urls: [
        "https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/"
      ],
      trains_on_user_data: false,
      opt_out_available: null,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input.",
            url: [
              "https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "slack.com",
      name: "Slack AI",
      compliance_status: "compliant_with_caveats",
      summary: `"We do not develop generative AI models using Customer Data. To develop predictive models for features such as emoji and channel recommendations, our systems analyse Customer Data (e.g. messages, content and files) submitted to Slack as well as Other Information (including usage information)" "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out." "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line 'Slack global model opt-out request'." "Slack will not use Customer Data to train generative AI models unless Customer provides affirmative opt-in consent." "Slack aggregates and disassociates Customer Data such that Slack's use of Customer Data to update the Services will never identify any of our customers or individuals as the source of any of these improvements to any third party, other than to Slack's affiliates or sub-processors." Security for AI features in Slack: "Customer data never leaves Slack-controlled infrastructure and is never used to train large language models (LLMs)." Global predictive-model training is on by default; the workspace-level opt-out must be requested by an owner. Slack does not distinguish free vs paid here. Sources have no page date; privacy principles fetched 8 November 2026 and re-checked 9 November 2026; Security for AI features fetched 9 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-09T08:53:00.000Z",
      auto_published: false,
      source_urls: [
        "https://slack.com/intl/en-gb/trust/data-management/privacy-principles",
        "https://slack.com/intl/en-gb/help/articles/28310650165907-Security-for-AI-features-in-Slack"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Workspace or org owner emails feedback@slack.com with the subject 'Slack global model opt-out request'",
        opt_out_url: "https://slack.com/intl/en-gb/trust/data-management/privacy-principles",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://slack.com/intl/en-gb/trust/data-management/privacy-principles",
        last_verified_at: "2026-11-09",
        evidence: {
          trains_by_default: {
            quote: "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.",
            url: [
              "https://slack.com/intl/en-gb/trust/data-management/privacy-principles"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line 'Slack global model opt-out request'.",
            url: [
              "https://slack.com/intl/en-gb/trust/data-management/privacy-principles"
            ],
            checked: "2026-11-09",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://slack.com/intl/en-gb/trust/data-management/privacy-principles",
          last_verified_at: "2026-11-09",
          evidence: {
            trains_by_default: {
              quote: "To develop predictive models for features such as emoji and channel recommendations, our systems analyse Customer Data (e.g. messages, content and files) submitted to Slack [\u2026] If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.",
              url: [
                "https://slack.com/intl/en-gb/trust/data-management/privacy-principles"
              ],
              checked: "2026-11-09",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.",
              url: [
                "https://slack.com/intl/en-gb/trust/data-management/privacy-principles"
              ],
              checked: "2026-11-09",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_method: {
              quote: "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line 'Slack global model opt-out request'.",
              url: [
                "https://slack.com/intl/en-gb/trust/data-management/privacy-principles"
              ],
              checked: "2026-11-09",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "A workspace or org owner emails feedback@slack.com with the workspace/org URL and the subject line 'Slack global model opt-out request'",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "sourcegraph.com",
      name: "Sourcegraph Cody",
      compliance_status: "compliant",
      summary: "Sourcegraph and Sourcegraph Partner LLMs do not use code from Cody Enterprise or Cody Pro teams to train models.",
      shared_domain: false,
      last_checked_at: "2026-11-30T04:01:07.745Z",
      auto_published: true,
      source_urls: [
        "https://sourcegraph.com/terms/cody-notice"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: "Zero Retention: Sourcegraph Partner LLMs will not retain any input or output from the model, including embeddings, beyond the time it takes to generate the output",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "yes",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://sourcegraph.com/terms/cody-notice",
        last_verified_at: "2026-11-30",
        evidence: {
          trains_by_default: {
            quote: "No, Cody does not train on your code unless you provide permission.",
            url: [
              "https://sourcegraph.com/terms/cody-notice"
            ],
            checked: "2026-11-30",
            origin: "d1-raw:pending_checks#198"
          },
          zero_data_retention_offered: {
            quote: "Sourcegraph Partner LLMs will not retain any input or output from the model, including embeddings, beyond the time it takes to generate the output",
            url: [
              "https://sourcegraph.com/terms/cody-notice"
            ],
            checked: "2026-11-30",
            origin: "d1-raw:pending_checks#198"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://sourcegraph.com/terms/cody-notice",
          last_verified_at: "2026-11-30",
          evidence: {
            trains_by_default: {
              quote: "No, Cody does not train on your code unless you provide permission.",
              url: [
                "https://sourcegraph.com/terms/cody-notice"
              ],
              checked: "2026-11-30",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "No, Cody does not train on your code unless you provide permission.",
              url: [
                "https://sourcegraph.com/terms/cody-notice"
              ],
              checked: "2026-11-30",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "spellbook.com",
      name: "Spellbook",
      compliance_status: "compliant",
      summary: 'Policy states: "Email data is not used for any secondary purpose beyond provision of the Spellbook services and is not used to train generalized AI or machine learning models."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://spellbook.com/legal/privacy-policy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "Email content and attachments ingested into Spellbook, and the limited metadata described above, are only retained for the length of time the services are being provided through the Spellbook AI Platform.",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://spellbook.com/legal/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "Email data is not used for any secondary purpose beyond provision of the Spellbook services and is not used to train generalized AI or machine learning models.",
            url: [
              "https://spellbook.com/legal/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "stability.ai",
      name: "Stability AI (DreamStudio)",
      compliance_status: "unrated",
      summary: "the use of information collected through the Services will be limited to the purpose of providing the Services for which you have paid for",
      shared_domain: false,
      last_checked_at: "2026-09-03T10:43:26.815Z",
      auto_published: false,
      source_urls: [
        "https://stability.ai/ds-pp"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: true,
      data_retention: "We retain personal information we collect from you where we have an ongoing legitimate business need to do so (for example, to provide you with a service you have requested or to comply with applicable legal, tax, or accounting requirements). When we have no ongoing legitimate business need to process your personal information, we will either delete or anonymize it or, if this is not possible (for example, because your personal information has been stored in standard backup archives), then we will securely store your personal information and isolate it from any further processing until deletion is possible.",
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://stability.ai/ds-pp",
        last_verified_at: "2026-09-03",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "suno.com",
      name: "Suno",
      compliance_status: "not_compliant",
      summary: 'Uses Submissions and other Content "to train and enhance the models that power our Services". No training opt-out is stated.',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://suno.com/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://suno.com/privacy",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "to train and enhance the models that power our Services",
            url: [
              "https://suno.com/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://suno.com/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://suno.com/privacy"
            ],
            checked: "2026-10-24",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "supabase.com",
      name: "Supabase",
      compliance_status: "not_compliant",
      summary: "When you submit a query through our Supabase AI tool, we will collect the content of your query (i.e. your inputs or prompts), and the corresponding generated output.",
      shared_domain: false,
      last_checked_at: "2026-12-21T21:50:34.684Z",
      auto_published: true,
      source_urls: [
        "https://supabase.com/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "Varies by data type; examples include 1 year for UTM parameters, 30 days for Posthog analytics, 2 years for Google Analytics",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://supabase.com/privacy",
        last_verified_at: "2026-12-21",
        evidence: {
          trains_by_default: {
            quote: "When you submit a query through our Supabase AI tool, we will collect the content of your query (i.e. your inputs or prompts), and the corresponding generated output.",
            url: [
              "https://supabase.com/privacy"
            ],
            checked: "2026-12-21",
            origin: "d1-extraction-2026-12-21"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://supabase.com/privacy"
            ],
            checked: "2026-12-21",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://supabase.com/privacy"
            ],
            checked: "2026-12-21",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "synthesia.io",
      name: "Synthesia",
      compliance_status: "unrated",
      summary: `Rated on the free plan. Policy unclear: the privacy policy is silent on whether your inputs and outputs (scripts, videos, voice) are used to train AI models. Synthesia's privacy policy (effective October 1, 2026) says "It is in our interest to continuously improve our Platform for Users and enhance our models' capabilities and safety" as the basis for processing usage data, and that Avatar biometric data is used for fine-tuning so the user's own Avatar can generate new videos. It describes no training default, no opt-out or opt-in, and no plan differences. Source: Synthesia Privacy Policy, checked 1 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-01T12:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.synthesia.io/legal/privacy-policy"
      ],
      trains_on_user_data: null,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "unclear",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.synthesia.io/legal/privacy-policy",
        last_verified_at: "2026-12-01",
        evidence: {}
      },
      tier_facts: {}
    },
    {
      domain: "tabnine.com",
      name: "Tabnine",
      compliance_status: "compliant",
      summary: '"Tabnine has a *no-train-no-retain* policy." and "Tabnine does not train on your code."',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:04.143Z",
      auto_published: false,
      source_urls: [
        "https://docs.tabnine.com/main/welcome/readme/privacy.md"
      ],
      trains_on_user_data: false,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: "Context window deleted immediately after server returns answer. Operational metrics and logs retained for one week.",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "yes",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://docs.tabnine.com/main/welcome/readme/privacy.md",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Tabnine does not train on your code.",
            url: [
              "https://docs.tabnine.com/main/welcome/readme/privacy.md"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          zero_data_retention_offered: {
            quote: "Tabnine has a *no-train-no-retain* policy.",
            url: [
              "https://docs.tabnine.com/main/welcome/readme/privacy.md"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://docs.tabnine.com/main/welcome/readme/privacy.md",
          last_verified_at: "2026-10-24",
          evidence: {
            trains_by_default: {
              quote: "Tabnine does not train on your code.",
              url: [
                "https://docs.tabnine.com/main/welcome/readme/privacy.md"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            },
            opt_out_available: {
              quote: "Tabnine does not train on your code.",
              url: [
                "https://docs.tabnine.com/main/welcome/readme/privacy.md"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/policy-facts-evidence.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "tealhq.com",
      name: "Teal",
      compliance_status: "compliant",
      summary: 'Policy states: "Teal does not use your career content, such as resumes, cover letters, and job descriptions, to train AI models."',
      shared_domain: false,
      last_checked_at: "2026-12-23T16:10:45.581Z",
      auto_published: false,
      source_urls: [
        "https://www.tealhq.com/privacy-policy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.tealhq.com/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "Teal does not use your career content, such as resumes, cover letters, and job descriptions, to train AI models.",
            url: [
              "https://www.tealhq.com/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "tldv.io",
      name: "tl;dv",
      compliance_status: "compliant",
      summary: '"Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models".',
      shared_domain: false,
      last_checked_at: "2026-10-24T09:49:33.351Z",
      auto_published: false,
      source_urls: [
        "https://tldv.io/privacy/"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://tldv.io/privacy/",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models",
            url: [
              "https://tldv.io/privacy/"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "v0.app",
      name: "v0",
      compliance_status: "compliant_with_caveats",
      summary: `Rated on the Hobby (free) plan, from v0's own AI policy on v0.app (Vercel AI Policy, last updated March 17, 2026, effective March 31, 2026). "Such content may also be used by Vercel's models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users." "If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training as described in Section 3 of our Terms of Service, or (b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training, as described in Section 3 of our Terms of Service and our Privacy Policy." "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription." So Hobby and trial Pro users are trained on unless they opt out; paid Pro is off unless you opt in. Enterprise: "For clarity, we do not use or share data from Enterprise plan customers for Model Training." Source: v0 AI Policy (v0.app/policy), checked 2 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-12-02T13:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://v0.app/policy"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Team Settings (Hobby and trial Pro: opt out; paid Pro: off unless you opt in)",
        opt_out_url: "https://v0.app/policy",
        opt_out_available_on: "free",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Paid Pro: not used unless you opt in. Enterprise: never used for Model Training",
        source_url: "https://v0.app/policy",
        last_verified_at: "2026-12-02",
        evidence: {
          trains_by_default: {
            quote: "Such content may also be used by Vercel's models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users.",
            url: [
              "https://v0.app/policy"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription.",
            url: [
              "https://v0.app/policy"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          },
          opt_out_available_on: {
            quote: "If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training",
            url: [
              "https://v0.app/policy"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "For clarity, we do not use or share data from Enterprise plan customers for Model Training.",
            url: [
              "https://v0.app/policy"
            ],
            checked: "2026-12-02",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        paid_personal: {
          tier: "paid_personal",
          source_url: "https://v0.app/policy",
          last_verified_at: "2026-12-02",
          evidence: {
            trains_by_default: {
              quote: "(b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training",
              url: [
                "https://v0.app/policy"
              ],
              checked: "2026-12-02",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "(b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training",
              url: [
                "https://v0.app/policy"
              ],
              checked: "2026-12-02",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "no",
          opt_out_available: "not_applicable",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "veed.io",
      name: "VEED",
      compliance_status: "not_compliant",
      summary: `Rated on VEED's Free plan. "Where you use our Applications under a \u2018Free\u2019 subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications)." "However, if you do object and opt-out of the Development and Improvement Processing during the term of your \u2018Free\u2019 subscription, please note that you cannot continue to use our Applications under that \u2018Free\u2019 tier, and must either delete your account or upgrade to a paid-for subscription." Paid plans (Basic, Pro, Business) and enterprise content are excluded from this training licence, and the privacy notice excludes mobile-app uploads. Free users can formally object, but must then delete their account or upgrade, which PolicyPeek doesn't count as an opt-out. De-identified or aggregated derived information may be kept after erasure. Sources: VEED Terms of Use (last updated 28 August 2026) and Privacy Policy (last updated November, 2026), both checked 18 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-18T09:45:00.000Z",
      auto_published: false,
      source_urls: [
        "https://www.veed.io/terms-of-use",
        "https://www.veed.io/privacy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.veed.io/terms-of-use",
        last_verified_at: "2026-11-18",
        evidence: {
          trains_by_default: {
            quote: "Where you use our Applications under a \u2018Free\u2019 subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications).",
            url: [
              "https://www.veed.io/terms-of-use"
            ],
            checked: "2026-11-18",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.veed.io/terms-of-use",
              "https://www.veed.io/privacy"
            ],
            checked: "2026-11-18",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.veed.io/terms-of-use",
              "https://www.veed.io/privacy"
            ],
            checked: "2026-11-18",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "venice.ai",
      name: "Venice AI",
      compliance_status: "compliant",
      summary: `"Notwithstanding anything to the contrary, Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (\u201CThird-Party LLM Providers\u201D) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models." Venice's Terms of Service call themselves a legally binding contract and define User Content as your inputs together with the outputs, so both your prompts and the responses are covered. The promise about outside providers covers third-party LLM (text model) providers only; the Terms don't say it covers image or video model providers. If you choose to submit feedback, the Terms (\xA77.4) give Venice a separate unrestricted, perpetual licence to use that feedback for any purpose, including to improve the service; that is not stated as training, and the no-training promise above does not cover feedback. Storage, not training: Venice's Privacy Policy says it won't access or store the content of your prompts or outputs, but it stores videos you generate temporarily until you download them. In Anonymous mode, Venice's privacy page says you should assume the model provider is storing your content. Venice's API docs say the prompt cache keeps processed inputs for between a few minutes and about an hour. Sources: Venice Terms of Service, last updated 8 June 2026; Privacy Policy, effective 2 June 2026; the privacy page and API docs have no page date. All were checked 18 November 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-18T09:12:00.000Z",
      auto_published: false,
      source_urls: [
        "https://venice.ai/legal/tos",
        "https://venice.ai/legal/privacy-policy",
        "https://venice.ai/privacy",
        "https://docs.venice.ai/guides/features/prompt-caching"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://venice.ai/legal/tos",
        last_verified_at: "2026-11-18",
        evidence: {
          trains_by_default: {
            quote: "Notwithstanding anything to the contrary, Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (\u201CThird-Party LLM Providers\u201D) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models.",
            url: [
              "https://venice.ai/legal/tos"
            ],
            checked: "2026-11-18",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "windsurf.com",
      name: "Windsurf",
      compliance_status: "not_compliant",
      summary: `Rated on the Free plan. Windsurf is now Devin Desktop (renamed by Cognition on 2 June 2026), and Cognition's Platform Terms of Service refer to it as Devin Desktop, formerly Windsurf. Platform Terms (last updated November 16, 2026), section 3.3.1: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services." "If you subscribe to a paid Service Tier, you may opt out of this use (\u201COpt-Out\u201D)." Cognition's security page: "By default, we may use your data for model training purposes to improve and enhance the Services." "If you\u2019re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General." Neither page offers an opt-out on the Free plan. Paid individual plans can opt out in Settings; "On the Teams plan, only an administrator can exercise the opt-out." Enterprise: "If you are an Enterprise customer, we will never train on your data without your express prior written consent." Sources: Cognition Platform Terms of Service and the docs.devin.ai Security page, checked 30 November 2026; Security page opt-out wording re-read 12 December 2026.`,
      shared_domain: false,
      last_checked_at: "2026-11-30T16:00:00.000Z",
      auto_published: false,
      source_urls: [
        "https://cognition.com/legal/platform-terms-of-service",
        "https://docs.devin.ai/admin/security",
        "https://cognition.com/legal/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin only)",
        opt_out_url: null,
        opt_out_available_on: "paid",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "yes",
        business_plan_differs: "yes",
        business_plan_note: "Enterprise: never trained on without express prior written consent",
        source_url: "https://docs.devin.ai/admin/security",
        last_verified_at: "2026-12-12",
        evidence: {
          trains_by_default: {
            quote: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services.",
            url: [
              "https://cognition.com/legal/platform-terms-of-service"
            ],
            checked: "2026-12-12",
            origin: "web-fetch-2026-12-12"
          },
          opt_out_method: {
            quote: "If you\u2019re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General.",
            url: [
              "https://docs.devin.ai/admin/security"
            ],
            checked: "2026-12-12",
            origin: "web-fetch-2026-12-12"
          },
          opt_out_available_on: {
            quote: "If you subscribe to a paid Service Tier, you may opt out of this use (\u201COpt-Out\u201D).",
            url: [
              "https://cognition.com/legal/platform-terms-of-service"
            ],
            checked: "2026-12-12",
            origin: "web-fetch-2026-12-12"
          },
          zero_data_retention_offered: {
            quote: "After you opt out, your data will not be used for training and Zero Data Retention will be enabled with our model providers.",
            url: [
              "https://docs.devin.ai/admin/security"
            ],
            checked: "2026-12-12",
            origin: "web-fetch-2026-12-12"
          },
          business_plan_differs: {
            quote: "If you are an Enterprise customer, we will never train on your data without your express prior written consent.",
            url: [
              "https://docs.devin.ai/admin/security"
            ],
            checked: "2026-12-12",
            origin: "web-fetch-2026-12-12"
          }
        }
      },
      tier_facts: {
        paid_personal: {
          tier: "paid_personal",
          source_url: "https://docs.devin.ai/admin/security",
          last_verified_at: "2026-12-12",
          evidence: {
            trains_by_default: {
              quote: "By default, we may use your data for model training purposes to improve and enhance the Services.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "If you\u2019re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_method: {
              quote: "If you\u2019re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "Settings > General > Data controls & privacy: turn off Allow training",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        },
        business_team: {
          tier: "business_team",
          source_url: "https://docs.devin.ai/admin/security",
          last_verified_at: "2026-12-12",
          evidence: {
            trains_by_default: {
              quote: "By default, we may use your data for model training purposes to improve and enhance the Services.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "On the Teams plan, only an administrator can exercise the opt-out.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_method: {
              quote: "If you\u2019re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General. [\u2026] On the Teams plan, only an administrator can exercise the opt-out.",
              url: [
                "https://docs.devin.ai/admin/security"
              ],
              checked: "2026-12-12",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: "An administrator turns off Allow training under Data controls & privacy in Settings > General",
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "wordtune.com",
      name: "Wordtune",
      compliance_status: "not_compliant",
      summary: "developing, enhancing, training, improving and marketing new products and Services",
      shared_domain: false,
      last_checked_at: "2026-12-23T15:56:37.552Z",
      auto_published: true,
      source_urls: [
        "https://www.wordtune.com/privacy-policy"
      ],
      trains_on_user_data: true,
      opt_out_available: false,
      gdpr_mentioned: null,
      data_retention: "Your Personal Information will be stored until we proactively delete it, or you send a valid deletion request.",
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "None found",
        opt_out_url: null,
        opt_out_available_on: "none",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.wordtune.com/privacy-policy",
        last_verified_at: "2026-12-23",
        evidence: {
          trains_by_default: {
            quote: "developing, enhancing, training, improving and marketing new products and Services",
            url: [
              "https://www.wordtune.com/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "d1-extraction-2026-12-23"
          },
          opt_out_method: {
            quote: null,
            url: [
              "https://www.wordtune.com/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          },
          opt_out_available_on: {
            quote: null,
            url: [
              "https://www.wordtune.com/privacy-policy"
            ],
            checked: "2026-12-23",
            origin: "catalog-fact:opt_out_available=false"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "writesonic.com",
      name: "Writesonic",
      compliance_status: "compliant",
      summary: '"Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model", which "applies equally to\u2026 any Trial or free tier".',
      shared_domain: false,
      last_checked_at: "2026-10-24T06:39:07.109Z",
      auto_published: false,
      source_urls: [
        "https://writesonic.com/legal/terms"
      ],
      trains_on_user_data: false,
      opt_out_available: true,
      gdpr_mentioned: false,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "no",
        business_plan_note: "The no-training term applies equally to trial and free tiers",
        source_url: "https://writesonic.com/legal/terms",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model",
            url: [
              "https://writesonic.com/legal/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "applies equally to\u2026 any Trial or free tier",
            url: [
              "https://writesonic.com/legal/terms"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "you.com",
      name: "You.com",
      compliance_status: "compliant",
      summary: "We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models, and our contracts with our large language model providers prohibit them from using it to train their models, except where you have separately opted in.",
      shared_domain: false,
      last_checked_at: "2026-11-22T04:01:16.877Z",
      auto_published: true,
      source_urls: [
        "https://you.com/privacy"
      ],
      trains_on_user_data: false,
      opt_out_available: false,
      gdpr_mentioned: true,
      data_retention: "User Content retained for periods described in 'Data Retention' section (specific periods not stated in provided text)",
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://you.com/privacy",
        last_verified_at: "2026-11-22",
        evidence: {
          trains_by_default: {
            quote: "We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models, and our contracts with our large language model providers prohibit them from using it to train their models, except where you have separately opted in.",
            url: [
              "https://you.com/privacy"
            ],
            checked: "2026-11-22",
            origin: "d1-raw:pending_checks#174"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "zapier.com",
      name: "Zapier",
      compliance_status: "compliant_with_caveats",
      summary: '"Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes. All other customers may opt out at any time."',
      shared_domain: false,
      last_checked_at: "2026-10-24T07:25:50.915Z",
      auto_published: false,
      source_urls: [
        "https://zapier.com/legal/automation-platform-information",
        "https://zapier.com/legal/terms-of-service"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: true,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: null,
        opt_out_url: null,
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "yes",
        business_plan_note: "Enterprise customers are opted out automatically",
        source_url: "https://zapier.com/legal/automation-platform-information",
        last_verified_at: "2026-10-24",
        evidence: {
          trains_by_default: {
            quote: "All other customers may opt out at any time.",
            url: [
              "https://zapier.com/legal/automation-platform-information",
              "https://zapier.com/legal/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          },
          business_plan_differs: {
            quote: "Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes.",
            url: [
              "https://zapier.com/legal/automation-platform-information",
              "https://zapier.com/legal/terms-of-service"
            ],
            checked: "2026-10-24",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {
        business_team: {
          tier: "business_team",
          source_url: "https://zapier.com/legal/automation-platform-information",
          last_verified_at: "2026-10-24",
          evidence: {
            trains_by_default: {
              quote: "Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes. All other customers may opt out at any time.",
              url: [
                "https://zapier.com/legal/automation-platform-information"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            },
            opt_out_available: {
              quote: "All other customers may opt out at any time.",
              url: [
                "https://zapier.com/legal/automation-platform-information"
              ],
              checked: "2026-10-24",
              origin: "tier-facts-2026-12-24:frontend/data/tools.json"
            }
          },
          trains_by_default: "yes",
          opt_out_available: "yes",
          zero_data_retention: "unclear",
          dpa_available: "unclear",
          eu_data_residency: "unclear",
          opt_out_method: null,
          opt_out_url: null,
          retention_days: null,
          retention_note: null,
          dpa_url: null
        }
      }
    },
    {
      domain: "zendesk.com",
      name: "Zendesk AI",
      compliance_status: "compliant_with_caveats",
      summary: `"While most customers instruct Zendesk to train such functionality in order to improve the Services, Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out." "we take additional measures to sanitize your data before using it to train any of our models that could be used by other customers." "these features are not trained on Zendesk customer data." The opt-out is for the Zendesk account holder (the business), per subdomain, via Zendesk customer support. People who email a company's Zendesk helpdesk can't opt out themselves. Training is on Zendesk's own non-generative models; third-party generative LLMs don't train on the data. Sources: Supplemental Terms (effective 23 June 2026 for new customers and 23 July 2026 for existing customers; article updated 9 November 2026) and Zendesk AI Data Use Information (updated 27 May 2026).`,
      shared_domain: false,
      last_checked_at: "2026-11-10T09:24:00.000Z",
      auto_published: false,
      source_urls: [
        "https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms",
        "https://support.zendesk.com/hc/en-us/articles/5729714731290-Zendesk-AI-Data-Use-Information"
      ],
      trains_on_user_data: true,
      opt_out_available: true,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "yes",
        opt_out_method: "Account holder contacts Zendesk customer support naming the subdomains to opt out",
        opt_out_url: "https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms",
        opt_out_available_on: "unclear",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms",
        last_verified_at: "2026-11-10",
        evidence: {
          trains_by_default: {
            quote: "While most customers instruct Zendesk to train such functionality in order to improve the Services, Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out.",
            url: [
              "https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          },
          opt_out_method: {
            quote: "Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out.",
            url: [
              "https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms"
            ],
            checked: "2026-11-10",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    },
    {
      domain: "zoom.com",
      name: "Zoom AI Companion",
      compliance_status: "compliant",
      summary: `Terms of Service (effective 11 August 2023): "Zoom does not use any of your audio, video, chat, screen sharing, attachments or other communications-like Customer Content (such as poll results, whiteboard and reactions) to train Zoom or third-party artificial intelligence models." Privacy Statement (last updated 17 September 2026): "Zoom does not use any of your audio, video, chat, screen sharing, attachments or other communications-like Customer Content (such as poll results, whiteboard and reactions) to train Zoom's or its third-party artificial intelligence models."`,
      shared_domain: false,
      last_checked_at: "2026-11-08T18:06:01.777Z",
      auto_published: false,
      source_urls: [
        "https://www.zoom.com/en/trust/terms/",
        "https://www.zoom.com/en/trust/privacy/privacy-statement/"
      ],
      trains_on_user_data: false,
      opt_out_available: null,
      gdpr_mentioned: null,
      data_retention: null,
      policy_facts: {
        trains_by_default: "no",
        opt_out_method: "Not applicable (does not train by default)",
        opt_out_url: null,
        opt_out_available_on: "not_applicable",
        retention_period: null,
        retention_days: null,
        zero_data_retention_offered: "unclear",
        business_plan_differs: "unclear",
        business_plan_note: null,
        source_url: "https://www.zoom.com/en/trust/terms/",
        last_verified_at: "2026-11-08",
        evidence: {
          trains_by_default: {
            quote: "Zoom does not use any of your audio, video, chat, screen sharing, attachments or other communications-like Customer Content (such as poll results, whiteboard and reactions) to train Zoom or third-party artificial intelligence models.",
            url: [
              "https://www.zoom.com/en/trust/terms/"
            ],
            checked: "2026-11-08",
            origin: "catalog-summary-quote"
          }
        }
      },
      tier_facts: {}
    }
  ]
};

// ../packages/cli/src/catalog.ts
var DEFAULT_API_BASE = "https://api.getpolicypeek.com";
var BATCH = 100;
var TOOLS = catalog_snapshot_default.tools;
var BY_DOMAIN = new Map(TOOLS.map((t) => [t.domain, t]));
var SNAPSHOT_DATE = catalog_snapshot_default.snapshot_date;
var offlineCatalog = {
  async evaluate(domains2, context) {
    const evaluations = [];
    const unknownDomains = [];
    for (const d of domains2) {
      const tool = BY_DOMAIN.get(d);
      if (tool) evaluations.push(evaluateContext(tool, context));
      else unknownDomains.push(d);
    }
    return { evaluations, unknownDomains, snapshotDate: SNAPSHOT_DATE };
  },
  async lookup(domain) {
    const labels = domain.toLowerCase().split(".");
    for (let i = 0; i < labels.length - 1; i++) {
      const tool = BY_DOMAIN.get(labels.slice(i).join("."));
      if (tool) return tool;
    }
    return null;
  }
};
var PolicyPeekApi = class {
  base;
  #key;
  #fetch;
  #timeout;
  #hint;
  constructor(options = {}) {
    let url;
    try {
      url = new URL(options.base ?? DEFAULT_API_BASE);
    } catch {
      throw new CliError(`Not a valid API address: ${options.base}`);
    }
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) throw new CliError("The API address must use https");
    this.base = url.origin;
    this.#key = options.apiKey || void 0;
    this.#fetch = options.fetch ?? ((...a) => fetch(...a));
    this.#timeout = options.timeoutMs ?? 15e3;
    this.#hint = options.offlineHint ?? ` Use --offline to check against the bundled catalog (${SNAPSHOT_DATE}).`;
  }
  /** The key goes only to `sign`, the one call that needs it. */
  async request(path, init = {}, withKey = false) {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");
    if (withKey && this.#key) headers.set("X-Api-Key", this.#key);
    let res;
    let text;
    try {
      res = await this.#fetch(`${this.base}${path}`, { ...init, headers, redirect: "error", signal: AbortSignal.timeout(this.#timeout) });
      text = await res.text();
    } catch {
      throw new CliError(`Could not reach ${this.base}.${this.#hint}`);
    }
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      if (res.ok) throw new CliError(`${this.base}${path.split("?")[0]} did not return JSON`);
    }
    return { status: res.status, body };
  }
  #fail(path, status, body) {
    const code2 = isRecord(body) && typeof body.error === "string" ? ` (${body.error.slice(0, 80)})` : "";
    const hint = status === 404 || status >= 500 ? this.#hint : "";
    throw new CliError(`${this.base}${path} answered ${status}${code2}.${hint}`);
  }
  async evaluate(domains2, context) {
    const out = { evaluations: [], unknownDomains: [], snapshotDate: null };
    for (let i = 0; i < domains2.length; i += BATCH) {
      const { status, body } = await this.request("/v2/audit", {
        method: "POST",
        body: JSON.stringify({ domains: domains2.slice(i, i + BATCH), context })
      });
      if (status !== 200) this.#fail("/v2/audit", status, body);
      const { result, catalog_snapshot_date } = body;
      if (!Array.isArray(result?.evaluations) || !Array.isArray(result.unknown_domains)) throw new CliError("Unexpected answer from /v2/audit");
      out.evaluations.push(...result.evaluations);
      out.unknownDomains.push(...result.unknown_domains);
      out.snapshotDate = catalog_snapshot_date;
    }
    return out;
  }
  async lookup(domain) {
    const { status, body } = await this.request(`/v2/lookup?domain=${encodeURIComponent(domain)}`);
    if (status === 404 && isRecord(body) && typeof body.domain === "string") return null;
    if (status !== 200) this.#fail("/v2/lookup", status, body);
    const { tool } = body;
    if (!isRecord(tool)) throw new CliError("Unexpected answer from /v2/lookup");
    return { ...tool, domain: tool.matched_domain ?? tool.domain };
  }
  async changes(query) {
    const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== void 0).map(([k, v]) => [k, String(v)]));
    const { status, body } = await this.request(`/v2/changes?${params}`);
    if (status !== 200) this.#fail("/v2/changes", status, body);
    return body;
  }
  async sign(document) {
    if (!this.#key) throw new CliError("Signing needs a Pro API key. Set POLICYPEEK_API_KEY.");
    const { status, body } = await this.request(
      "/v2/attestations/sign",
      { method: "POST", body: JSON.stringify({ payload: document.payload }) },
      true
    );
    if (status === 401 || status === 403) throw new CliError("Signing refused: this is not an active Pro API key.");
    if (status === 503) throw new CliError("Signing is not available on this API yet.");
    if (status === 409) throw new CliError("Signing refused: the scan does not match the live catalog.");
    if (status !== 200) this.#fail("/v2/attestations/sign", status, body);
    return body.document;
  }
  async jwks() {
    const { status, body } = await this.request("/.well-known/policypeek-jwks.json");
    if (status !== 200) this.#fail("/.well-known/policypeek-jwks.json", status, body);
    return body;
  }
};

// ../packages/cli/src/config.ts
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
function loadConfig(dir, explicit) {
  const path = explicit ? resolve(explicit) : join(dir, CONFIG_FILE);
  if (!existsSync(path)) {
    if (explicit) throw new CliError(`Config file not found: ${explicit}`);
    return { version: "1", context: "api_sdk" };
  }
  let raw;
  try {
    raw = parseJsonc(readFileSync(path, "utf8"));
  } catch {
    throw new CliError(`${explicit ?? CONFIG_FILE}: not valid JSON`);
  }
  return validateConfig(raw, explicit ?? CONFIG_FILE);
}

// ../packages/cli/src/labels.ts
var STATUS_LABEL = {
  not_compliant: "Trains on your data, no opt-out",
  compliant_with_caveats: "Trains by default, you can opt out",
  unrated: "Policy unclear",
  shared_domain_unverified: "Company-wide policy",
  compliant: "Doesn't train on your data",
  not_ai_tool: "Not an AI tool",
  unknown: "Not rated yet"
};
var CONTEXT_LABEL = {
  consumer_free: "Consumer / free",
  paid_personal: "Paid personal",
  business_team: "Business / team",
  api_sdk: "API / SDK"
};
var FEATURE_LABEL = {
  yes: "yes",
  no: "no",
  enterprise_only: "enterprise plans only",
  not_applicable: "not applicable",
  unclear: "not verified"
};
var DISCLAIMER = "Based on what vendors publish. Informational only, not legal advice.";
var toolUrl = (domain) => `https://getpolicypeek.com/tools/${encodeURIComponent(domain)}/`;
var place = (s) => s.line ? `${s.file_path}:${s.line}` : s.file_path;
function violationText(v, context) {
  const status = v.rule_id.replace("policypeek/status-", "");
  return Object.hasOwn(STATUS_LABEL, status) ? `${v.tool_name} (${v.domain}): ${STATUS_LABEL[status]}, on ${CONTEXT_LABEL[context]} terms.` : v.message;
}

// ../packages/cli/src/formatters/markdown.ts
var cell = (s) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/([\\`*_[\]|])/g, "\\$1");
function link(text, url) {
  if (!url || !/^https:\/\/[^\s<>"]+$/.test(url)) return "";
  return `[${text}](${url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\|/g, "%7C")})`;
}
var code = (s) => `\`${s.replace(/[`|\u0000-\u001f]/g, " ")}\``;

// ../packages/cli/src/formatters/pretty.ts
var plain = (s) => s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ");
var COLOR = {
  compliant: "green",
  compliant_with_caveats: "cyan",
  not_compliant: "red",
  unrated: "yellow",
  shared_domain_unverified: "yellow"
};
function verdictText(ev, paint) {
  return paint(COLOR[ev.effective_status] ?? "gray", STATUS_LABEL[ev.effective_status]);
}
function formatPretty({ result, vendors, snapshotDate }, paint) {
  const lines = ["", paint("bold", `PolicyPeek: ${result.summary.total_vendors} AI vendor(s), judged on ${CONTEXT_LABEL[result.context]} terms`), ""];
  const sources = new Map(vendors.map((v) => [v.domain, v.sources]));
  const found = (domain) => {
    const list = (sources.get(domain) ?? []).map((s) => `${plain(place(s))} (${plain(s.identifier)})`);
    if (list.length) lines.push(paint("gray", `    found in ${list.slice(0, 3).join(", ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}`));
  };
  for (const ev of result.evaluations) {
    lines.push(`  ${paint("bold", plain(ev.name))} ${paint("gray", plain(ev.domain))}  ${verdictText(ev, paint)}`);
    if (ev.differs_from_baseline) lines.push(`    differs from the consumer plan: ${STATUS_LABEL[ev.baseline_status]}`);
    if (!ev.tier_verified && ev.effective_status !== "shared_domain_unverified") {
      lines.push(paint("yellow", `    ${CONTEXT_LABEL[ev.context]} terms not separately verified, showing the consumer verdict`));
    }
    if (ev.opt_out_url) lines.push(`    opt out: ${plain(ev.opt_out_url)}`);
    found(ev.domain);
    lines.push(paint("gray", `    ${toolUrl(ev.domain)}`));
  }
  for (const domain of result.unknown_domains) {
    lines.push(`  ${paint("bold", plain(domain))}  ${paint("yellow", STATUS_LABEL.unknown)}`);
    found(domain);
  }
  if (result.summary.total_vendors === 0) lines.push("  No known AI vendors found.");
  if (result.violations.length) {
    lines.push("");
    for (const v of result.violations) {
      const mark = v.severity === "error" ? paint("red", "FAIL") : paint("yellow", "WARN");
      lines.push(`  ${mark}  ${plain(violationText(v, result.context))}`);
      if (v.remediation) lines.push(paint("gray", `        ${plain(v.remediation)}`));
    }
  }
  lines.push(
    "",
    `  ${result.passed ? paint("green", "PASSED") : paint("red", "FAILED")}  ${result.summary.error_count} error(s), ${result.summary.warning_count} warning(s)`,
    paint("gray", `  Catalog last checked ${snapshotDate ?? "date unavailable"}. ${DISCLAIMER}`),
    ""
  );
  return lines.join("\n");
}

// ../packages/cli/src/formatters/sarif.ts
var RULE_TEXT = {
  "policypeek/deny-domain": "On your deny list",
  "policypeek/unverified-tier": "No separately verified terms for this plan",
  "policypeek/require-zdr": "Zero data retention required",
  "policypeek/require-dpa": "Data processing addendum required",
  "policypeek/require-eu-residency": "EU data residency required",
  "policypeek/max-retention-days": "Retention is longer than allowed",
  "policypeek/unknown-vendor": STATUS_LABEL.unknown
};
var NO_ANSWER = /* @__PURE__ */ new Set(["policypeek/unknown-vendor", "policypeek/status-unrated", "policypeek/status-shared_domain_unverified"]);
var sarifLevel = (v) => v.severity === "error" ? "error" : NO_ANSWER.has(v.rule_id) ? "note" : "warning";
var ruleId = (v) => `${v.rule_id}/${v.domain}`;
function formatSarif({ result, vendors }, version, prefix = "") {
  const sources = new Map(vendors.map((v) => [v.domain, v.sources]));
  const base = prefix.replace(/^\.\/?|\/+$/g, "");
  const uri = (path) => (base ? `${base}/${path}` : path).split("/").map(encodeURIComponent).join("/");
  const unlisted = new Set(result.unknown_domains.map((d) => d.toLowerCase()));
  const rules = new Map(result.violations.map((v) => [ruleId(v), v]));
  const ruleIds = [...rules.keys()].sort();
  const rule = (id) => {
    const v = rules.get(id);
    const status = v.rule_id.replace("policypeek/status-", "");
    const what = RULE_TEXT[v.rule_id] ?? STATUS_LABEL[status] ?? "Published data terms do not meet your policy";
    const listed = !unlisted.has(v.domain.toLowerCase());
    const helpUri = listed ? toolUrl(v.domain) : "https://getpolicypeek.com/tools/";
    const text = violationText(v, result.context);
    const advice = v.remediation ? ` ${v.remediation}` : "";
    return {
      id,
      name: v.rule_id.replace(/^policypeek\//, "").replace(/(^|[-_])([a-z])/g, (_, __, c) => c.toUpperCase()),
      shortDescription: { text: `${v.tool_name}: ${what}` },
      fullDescription: { text },
      help: {
        text: `${text}${advice} ${listed ? "Evidence" : "Catalog"}: ${helpUri} ${DISCLAIMER}`,
        markdown: `${cell(text + advice)}

[${listed ? "See the evidence on PolicyPeek" : "Browse the PolicyPeek catalog"}](${helpUri})

${DISCLAIMER}`
      },
      helpUri,
      defaultConfiguration: { level: sarifLevel(v) },
      properties: { tags: ["privacy", "ai-vendor"] }
    };
  };
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: { driver: { name: "PolicyPeek", version, informationUri: "https://getpolicypeek.com/developers/", rules: ruleIds.map(rule) } },
        results: result.violations.map((v) => {
          const text = violationText(v, result.context);
          const places = sources.get(v.domain) ?? [];
          return {
            ruleId: ruleId(v),
            ruleIndex: ruleIds.indexOf(ruleId(v)),
            level: sarifLevel(v),
            message: { text: v.remediation ? `${text} ${v.remediation}` : text },
            locations: (places.length ? places : [{ file_path: "policypeek.json", line: 1 }]).slice(0, 10).map((s) => ({
              physicalLocation: {
                artifactLocation: { uri: uri(s.file_path), uriBaseId: "%SRCROOT%" },
                region: { startLine: s.line ?? 1 }
              }
            })),
            partialFingerprints: { "policypeek/v1": `${v.rule_id}:${v.domain}` }
          };
        })
      }
    ]
  };
  return `${JSON.stringify(sarif, null, 2)}
`;
}

// ../packages/cli/src/io.ts
var VERSION = "0.1.0";

// ../packages/cli/src/scanner/index.ts
import { readdirSync, readFileSync as readFileSync2, statSync } from "node:fs";
import { join as join2 } from "node:path";

// ../packages/cli/src/scanner/mcp.ts
var NAMES = /* @__PURE__ */ new Set([".mcp.json", "mcp.json", "claude_desktop_config.json", "mcp_config.json"]);
var isMcpConfig = (fileName) => NAMES.has(fileName);
function parseMcpConfig(text, path) {
  const doc = parseJsonc(text);
  const scan = { detections: [], remoteHosts: [] };
  if (!isRecord(doc)) return scan;
  const lineOf = (needle) => {
    const at = text.indexOf(needle);
    return at === -1 ? 1 : lineAt(text, at);
  };
  const add = (ecosystem, identifier, needle) => scan.detections.push({ ecosystem, identifier, file_path: path, line: lineOf(needle) });
  const nested = isRecord(doc.mcp) ? doc.mcp.servers : void 0;
  const listed = isRecord(doc.experimental) ? doc.experimental.modelContextProtocolServers : void 0;
  for (const group of [doc.mcpServers, doc.servers, nested, listed]) {
    if (!isRecord(group) && !Array.isArray(group)) continue;
    for (const item of Object.values(group)) {
      const server = isRecord(item) && isRecord(item.transport) ? item.transport : item;
      if (!isRecord(server)) continue;
      const args = Array.isArray(server.args) ? server.args : [];
      const words = [server.command, ...args, server.url, server.serverUrl, server.httpUrl];
      for (const word of words) {
        if (typeof word !== "string" || word.length > 2e3) continue;
        const host = hostOf(word);
        if (host) {
          scan.remoteHosts.push({ host, line: lineOf(word) });
          add("host", host, word);
          continue;
        }
        const name = packageName(word);
        if (name) for (const eco of ["mcp", "npm", "pypi"]) add(eco, name, word);
      }
      if (isRecord(server.env)) for (const key of Object.keys(server.env)) add("env", key, `"${key}"`);
    }
  }
  return scan;
}
function hostOf(word) {
  if (!/^https?:\/\//i.test(word)) return null;
  try {
    return new URL(word).hostname.toLowerCase();
  } catch {
    return null;
  }
}
function packageName(word) {
  return /^(@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*|[a-z0-9][a-z0-9._-]*?)(?:@[^/]*|[=<>~!]=.*)?$/i.exec(word)?.[1] ?? null;
}

// ../packages/cli/src/scanner/names.ts
var PROVIDERS = {
  openai: { domain: "openai.com" },
  anthropic: { domain: "claude.com", aliases: ["claude"] },
  cohere: { domain: "cohere.com" },
  mistral: { domain: "mistral.ai", aliases: ["mistralai"] },
  deepseek: { domain: "deepseek.com" },
  elevenlabs: { domain: "elevenlabs.io" },
  perplexity: { domain: "perplexity.ai" },
  gemini: { domain: "google.com" },
  vertex: { domain: "google.com", aliases: ["vertexai", "googlevertexai"] },
  bedrock: { domain: "amazon.com", aliases: ["awsbedrock", "amazonbedrock"] },
  "azure-openai": { domain: "microsoft.com", aliases: ["azureopenai"] },
  huggingface: { domain: "huggingface.co", aliases: ["huggingfaceinferenceapi"] },
  replicate: { domain: "replicate.com" }
};
var IMAGES = [
  [/(?:^|\/)ollama\/ollama$/, "ollama/ollama", "ollama.com"],
  [/(?:^|\/)vllm\/vllm-openai$/, "vllm/vllm-openai", "vllm.ai"],
  [/(?:^|\/)huggingface\/[\w.-]+$/, "huggingface", "huggingface.co"],
  [/(?:^|\/)n8nio\/n8n$/, "n8nio/n8n", "n8n.io"],
  [/^r8\.im\//, "r8.im", "replicate.com"],
  [/^nvcr\.io\/nim\//, "nvcr.io/nim", "nvidia.com"]
];
var ENV_KEYS = {
  "huggingface.co": ["HF_TOKEN", "HF_API_TOKEN", "HUGGINGFACE_API_KEY", "HUGGINGFACE_TOKEN", "HUGGING_FACE_HUB_TOKEN", "HUGGINGFACEHUB_API_TOKEN"],
  "replicate.com": ["REPLICATE_API_TOKEN", "REPLICATE_API_KEY"],
  "amazon.com": ["AWS_BEARER_TOKEN_BEDROCK", "CLAUDE_CODE_USE_BEDROCK"],
  "google.com": ["CLAUDE_CODE_USE_VERTEX"],
  "microsoft.com": ["AZURE_OPENAI_API_KEY", "AZURE_OPENAI_KEY", "AZURE_OPENAI_ENDPOINT"]
};
var NAMES2 = {
  "huggingface.co": "Hugging Face",
  "nvidia.com": "NVIDIA NIM",
  "ollama.com": "Ollama",
  "replicate.com": "Replicate",
  "vllm.ai": "vLLM"
};
var BY_SPELLING = new Map(Object.entries(PROVIDERS).flatMap(([id, p]) => [id, ...p.aliases ?? []].map((a) => [a.replaceAll("-", ""), id])));
var providerId = (name) => BY_SPELLING.get(name.toLowerCase().replace(/[-_\s]/g, "")) ?? null;
function imageId(ref) {
  if (ref.length > 500) return null;
  const path = ref.toLowerCase().replace(/@.*$/, "").replace(/:[^/]*$/, "");
  return IMAGES.find(([re]) => re.test(path))?.[1] ?? null;
}
var named = (kind, id, file_path, line) => ({
  ecosystem: "host",
  identifier: `${kind}:${id}`,
  file_path,
  line
});
function withLocalNames(registry) {
  const extra = /* @__PURE__ */ new Map();
  const entry = (domain) => {
    const known = registry.entries.find((e2) => e2.domain === domain);
    const e = extra.get(domain) ?? { domain, name: known?.name ?? NAMES2[domain] ?? domain, env_keys: ENV_KEYS[domain] ?? [], api_hosts: [] };
    extra.set(domain, e);
    return e;
  };
  for (const [id, { domain }] of Object.entries(PROVIDERS)) entry(domain).api_hosts.push(`terraform:${id}`, `provider:${id}`);
  for (const [, id, domain] of IMAGES) entry(domain).api_hosts.push(`image:${id}`);
  return { ...registry, entries: [...registry.entries, ...extra.values()] };
}

// ../packages/cli/src/scanner/agents.ts
var AGENT_CONFIG = /(?:^|\/)(?:\.claude\/settings\.json|\.continue\/config\.json|\.cline\/(?:cline_)?mcp_settings\.json)$/;
var isAgentConfig = (path) => AGENT_CONFIG.test(path);
var MODEL_SECTIONS = ["models", "tabAutocompleteModel", "embeddingsProvider", "reranker"];
function parseAgentConfig(text, path) {
  const scan = parseMcpConfig(text, path);
  const doc = parseJsonc(text);
  if (!isRecord(doc)) return scan;
  const lineOf = (pattern, from = 0) => {
    const at = text.indexOf(pattern, from);
    return at === -1 ? 1 : lineAt(text, at);
  };
  if (isRecord(doc.env)) {
    for (const key of Object.keys(doc.env)) scan.detections.push({ ecosystem: "env", identifier: key, file_path: path, line: lineOf(JSON.stringify(key)) });
  }
  const servers = [
    ...isRecord(doc.mcpServers) ? Object.keys(doc.mcpServers) : [],
    ...Array.isArray(doc.enabledMcpjsonServers) ? doc.enabledMcpjsonServers : []
  ];
  for (const name of servers) {
    const id = typeof name === "string" && providerId(name);
    if (id) scan.detections.push(named("provider", id, path, lineOf(JSON.stringify(name))));
  }
  for (const section of MODEL_SECTIONS) {
    let from = Math.max(0, text.indexOf(`"${section}"`));
    for (const model of [doc[section]].flat()) {
      if (!isRecord(model)) continue;
      const provider = typeof model.provider === "string" ? model.provider : typeof model.name === "string" && section === "reranker" ? model.name : "";
      const id = provider.toLowerCase() === "azure" ? "azure-openai" : providerId(provider);
      const base = typeof model.apiBase === "string" && model.apiBase.length <= 2e3 ? model.apiBase : "";
      const at = provider ? text.indexOf(JSON.stringify(provider), from) : -1;
      if (id && !(id === "openai" && base)) scan.detections.push(named("provider", id, path, at === -1 ? 1 : lineAt(text, at)));
      else {
        const host = hostOf(base);
        if (host) {
          const line = lineOf(base, from);
          scan.detections.push({ ecosystem: "host", identifier: host, file_path: path, line });
          scan.remoteHosts.push({ host, line });
        }
      }
      if (at !== -1) from = at + 1;
    }
  }
  return scan;
}

// ../packages/cli/src/scanner/docker.ts
var DOCKERFILE = /^(?:Dockerfile|Containerfile)(?:[.-].+)?$|\.(?:dockerfile|containerfile)$/i;
var COMPOSE_FILE = /^(?:docker-compose[\w.-]*|compose(?:\.[\w-]+)*)\.ya?ml$/;
var isDockerfile = (fileName) => DOCKERFILE.test(fileName);
var isComposeFile = (fileName) => COMPOSE_FILE.test(fileName);
var WORD = /(?:[^\s"'\\]|\\[^]|"(?:\\[^]|[^"\\])*"|'[^']*')+/g;
function parseDockerfile(text, path) {
  const out = [];
  const rows = rowsOf(text);
  for (let i = 0; i < rows.length; i++) {
    const start = /^\s*(ENV|ARG|FROM|COPY)\s+(.*)$/i.exec(rows[i]);
    if (!start) continue;
    const line = i + 1;
    const starts = [[0, line]];
    const parts = [start[2]];
    let length = 0;
    while (/\\\s*$/.test(parts.at(-1)) && i + 1 < rows.length) {
      const kept = parts.pop().replace(/\\\s*$/, " ");
      parts.push(kept);
      length += kept.length;
      do
        i++;
      while (i + 1 < rows.length && /^\s*(?:#.*)?$/.test(rows[i]));
      starts.push([length, i + 1]);
      parts.push(rows[i]);
    }
    const body = parts.join("");
    const instruction = start[1].toUpperCase();
    if (instruction === "FROM" || instruction === "COPY") {
      const ref = (instruction === "FROM" ? /^(?:--\S+\s+)*([^\s-]\S*)/ : /(?:^|\s)--from=(\S+)/).exec(body)?.[1];
      const id = ref && imageId(ref);
      if (id) out.push(named("image", id, path, line));
      continue;
    }
    const words = [...body.matchAll(WORD)];
    const legacy = instruction === "ENV" && !words[0]?.[0].includes("=");
    let part = 0;
    for (const word of legacy ? words.slice(0, 1) : words) {
      while (part + 1 < starts.length && starts[part + 1][0] <= word.index) part++;
      const name = /^["']?([A-Za-z_]\w{0,99})(?=["']?(?:=|$))/.exec(word[0])?.[1];
      if (name) out.push({ ecosystem: "env", identifier: name, file_path: path, line: starts[part][1] });
    }
  }
  return out;
}
var NAME = "[A-Z][A-Z0-9_]{2,99}";
function parseCompose(text, path) {
  return rowsOf(text).flatMap((row, i) => {
    if (/^\s*#/.test(row)) return [];
    const names = [...row.matchAll(new RegExp(`(?<!\\$)\\$\\{?(${NAME})`, "g"))];
    if (/^\s*(?:-\s*)?(?:environment|args)\s*:\s*[[{]/.test(row)) {
      names.push(...row.matchAll(new RegExp(`[[{,]\\s*["']?(${NAME})(?=["']?\\s*[:=,\\]}])`, "g")));
    }
    const found = names.map((m) => ({ ecosystem: "env", identifier: m[1], file_path: path, line: i + 1 }));
    const id = imageId(/^\s*(?:-\s*)?image\s*:\s*["']?([^\s"'#]+)/.exec(row)?.[1] ?? "");
    return id ? [...found, named("image", id, path, i + 1)] : found;
  });
}

// ../packages/cli/src/scanner/env.ts
var ENV_TEMPLATE = /^\.env\.(example|template|sample)$|^(example|template|sample)\.env$/;
var WRANGLER = /^wrangler\.(toml|jsonc?)$/;
var NAME2 = "[A-Z][A-Z0-9_]{2,99}";
var PATTERNS = [
  // KEY=, export KEY=, and the commented-out "# KEY=" that templates use for optional keys
  [ENV_TEMPLATE, new RegExp(`^\\s*(?:#\\s*)?(?:export\\s+)?(${NAME2})\\s*=`)],
  // KEY: value, - KEY=value, - KEY
  [COMPOSE_FILE, new RegExp(`^\\s*(?:-\\s*)?["']?(${NAME2})(?=["']?\\s*(?:[:=]|$))`)],
  // KEY = "value", "KEY": "value"
  [WRANGLER, new RegExp(`^\\s*["']?(${NAME2})(?=["']?\\s*[:=])`)]
];
var isEnvFile = (fileName) => PATTERNS.some(([file]) => file.test(fileName));
function parseEnvNames(fileName, text, path) {
  const pattern = PATTERNS.find(([file]) => file.test(fileName))?.[1];
  if (!pattern) return [];
  return text.split(/\r?\n/).flatMap((row, i) => {
    const name = row.length > 4e3 ? void 0 : pattern.exec(row)?.[1];
    return name ? [{ ecosystem: "env", identifier: name, file_path: path, line: i + 1 }] : [];
  });
}

// ../packages/cli/src/scanner/hosts.ts
var SOURCE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|py|go|rs|rb|php)$/;
var isSourceFile = (fileName) => SOURCE.test(fileName);
function hostMatcher(registry) {
  const hosts = registry.entries.flatMap((e) => e.api_hosts ?? []);
  if (hosts.length === 0) return () => [];
  const alternatives = hosts.sort((a, b) => b.length - a.length).map((h) => h.replaceAll(".", "\\."));
  const re = new RegExp(`(?<![\\w.-])(?:${alternatives.join("|")})(?![\\w-]|\\.\\w)`, "gi");
  return (text, path) => {
    const out = [];
    let line = 1;
    let last = 0;
    for (const m of text.matchAll(re)) {
      for (let i = last; i < m.index; i++) if (text.charCodeAt(i) === 10) line++;
      last = m.index;
      out.push({ ecosystem: "host", identifier: m[0].toLowerCase(), file_path: path, line });
    }
    return out;
  };
}

// ../packages/cli/src/scanner/ignore.ts
var ALWAYS = /* @__PURE__ */ new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "vendor",
  ".venv",
  "venv",
  "__pycache__",
  ".next",
  ".astro",
  ".turbo",
  ".wrangler",
  "target",
  "coverage",
  ".tox",
  ".terraform"
]);
function isAlwaysIgnored(dirName) {
  return ALWAYS.has(dirName);
}
function parseIgnore(text, base = "") {
  const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    let p = raw.replace(/(?<!\\)\s+$/, "");
    if (!p || p.startsWith("#")) continue;
    const negate = p.startsWith("!");
    if (negate) p = p.slice(1);
    const dirOnly = p.endsWith("/");
    if (dirOnly) p = p.slice(0, -1);
    const anchored = p.includes("/");
    p = p.replace(/^\//, "");
    if (!p || p.length > 500 || (p.match(/\*+/g) ?? []).length > 8) continue;
    const prefix = base ? `${escape(base)}/` : "";
    try {
      rules.push({ re: new RegExp(`^${prefix}${anchored ? "" : "(?:.*/)?"}${toRegex(p)}$`), negate, dirOnly });
    } catch {
    }
  }
  return rules;
}
var escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function toRegex(pattern) {
  let out = "";
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (pattern.startsWith("**/", i)) {
      out += "(?:.*/)?";
      i += 2;
    } else if (pattern.startsWith("**", i)) {
      out += ".*";
      i += 1;
    } else if (c === "*") out += "[^/]*";
    else if (c === "?") out += "[^/]";
    else if (c === "[" && pattern.indexOf("]", i + 2) !== -1) {
      const end = pattern.indexOf("]", i + 2);
      out += `[${pattern.slice(i + 1, end).replace(/^!/, "^").replace(/\\/g, "\\\\")}]`;
      i = end;
    } else if (c === "\\" && i + 1 < pattern.length) out += escape(pattern[++i]);
    else out += escape(c);
  }
  return out;
}
function isIgnored(rules, path, isDir) {
  let ignored = false;
  for (const r of rules) {
    if ((!r.dirOnly || isDir) && r.re.test(path)) ignored = !r.negate;
  }
  return ignored;
}

// ../packages/cli/src/scanner/terraform.ts
var isTerraform = (fileName) => /\.tf$/.test(fileName);
var RESOURCES = [
  [/^aws_bedrock/, "bedrock"],
  [/^google_vertex_ai_/, "vertex"]
];
var VARIABLE = /(?:^|[_-])(?:(azure[_-]?openai|openai|anthropic|claude|cohere|mistral(?:ai)?|deepseek|elevenlabs|perplexity|gemini|bedrock|hugging[_-]?face|vertex[_-]?ai)(?=[_-]|$)|(replicate|vertex)[_-](?:api[_-]?)?(?:key|token|secret|project|location|model)$)/;
function variableVendor(name) {
  const m = VARIABLE.exec(name.toLowerCase());
  if (m) return providerId(m[1] ?? m[2]);
  return /^hf_(?:api_)?token$/i.test(name) ? "huggingface" : null;
}
function parseTerraform(text, path) {
  const out = [];
  let heredoc = null;
  let comment = false;
  let depth = 0;
  rowsOf(text).forEach((raw, i) => {
    if (heredoc !== null) {
      if (raw.trim() === heredoc) heredoc = null;
      return;
    }
    let row = "";
    for (const m of raw.matchAll(/"(?:\\.|[^"\\])*"|\/\*|\*\/|\/\/|#|[^]/g)) {
      if (comment) comment = m[0] !== "*/";
      else if (m[0] === "/*") comment = true;
      else if (m[0] === "//" || m[0] === "#") break;
      else row += m[0];
    }
    const bare = row.replace(/"(?:\\.|[^"\\])*"/g, '""');
    heredoc = /<<[-~]?\s*(\w+)\s*$/.exec(bare)?.[1] ?? null;
    const add = (id) => void (id && out.push(named("terraform", id, path, i + 1)));
    if (depth === 0) {
      const block = /^\s*(provider|variable|resource|data|ephemeral)\s+"?([\w-]{1,200})"?/.exec(row);
      if (block) {
        const [, kind, name] = block;
        if (kind === "provider") add(providerId(name));
        else if (kind === "variable") {
          const id = variableVendor(name);
          if (id) add(id);
          else out.push({ ecosystem: "env", identifier: name.toUpperCase(), file_path: path, line: i + 1 });
        } else add(RESOURCES.find(([re]) => re.test(name))?.[1] ?? providerId(name.split("_", 1)[0]));
        return;
      }
    }
    const opening = depth === 0 ? /^\s*required_providers\s*\{/.exec(row) : null;
    if (depth === 0 && !opening) return;
    const inside2 = opening ? row.slice(opening[0].length) : row;
    if (opening || depth === 1) add(providerId(/^\s*([\w-]+)\s*=/.exec(inside2)?.[1] ?? ""));
    add(providerId(/(?:^|[\s{,])source\s*=\s*"[^"]*\/([\w-]+)"/.exec(inside2)?.[1] ?? ""));
    depth += (bare.match(/\{/g) ?? []).length - (bare.match(/\}/g) ?? []).length;
    if (depth < 0) depth = 0;
  });
  return out;
}

// ../packages/cli/src/scanner/workflows.ts
var isWorkflow = (path) => /(?:^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(path);
function parseWorkflow(text, path) {
  return rowsOf(text).flatMap((row, i) => {
    if (/^\s*#/.test(row)) return [];
    return row.split("${{").slice(1).flatMap((part) => [...part.split("}}", 1)[0].matchAll(/(?<![\w.-])secrets\s*(?:\.\s*|\[\s*')([A-Za-z_]\w{0,99})/gi)]).map((m) => ({ ecosystem: "env", identifier: m[1].toUpperCase(), file_path: path, line: i + 1 }));
  });
}

// ../packages/cli/src/scanner/index.ts
var MAX_SOURCE_BYTES = 256 * 1024;
var MAX_CONFIG_BYTES = 2 * 1024 * 1024;
var MAX_AGENT_CONFIG_BYTES = 256 * 1024;
var MAX_FILES = 5e4;
function isScannable(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (/^\.env/i.test(name) && !isEnvFile(name)) return false;
  return isSourceFile(name) || isConfigFile(name, path);
}
var isConfigFile = (name, path) => isManifest(name) || isEnvFile(name) || isMcpConfig(name) || isAgentConfig(path) || isDockerfile(name) || isWorkflow(path) || isTerraform(name);
function scanDirectory(root, options = {}) {
  if (!statSync(root).isDirectory()) throw new Error(`Not a directory: ${root}`);
  return scanWith(options, (scanFile, warnings) => walkDirectory(root, options, scanFile, warnings));
}
function scanWith(options, feed) {
  const registry = options.registry ?? CATALOG_REGISTRY;
  const findHosts = hostMatcher(registry);
  const goModules = new Set(registry.entries.flatMap((e) => e.go ?? []).map((m) => m.toLowerCase()));
  const mappings = Object.assign(/* @__PURE__ */ Object.create(null), options.customMappings);
  const inputs = [];
  const remote = [];
  const warnings = [];
  let filesScanned = 0;
  let truncated = false;
  const scanFile = (path, file) => {
    const name = path.slice(path.lastIndexOf("/") + 1);
    if (!isScannable(path) || options.include && !options.include(path)) return true;
    const config = isConfigFile(name, path);
    if (++filesScanned > MAX_FILES) {
      truncated = true;
      return false;
    }
    const limit = isMcpConfig(name) || isAgentConfig(path) ? MAX_AGENT_CONFIG_BYTES : config ? MAX_CONFIG_BYTES : MAX_SOURCE_BYTES;
    try {
      if (file.size() > limit) {
        if (config) warnings.push(`${path}: too large, skipped`);
        return true;
      }
      const text = file.text();
      if (isManifest(name)) inputs.push(...parseManifest(name, text, path));
      else if (isEnvFile(name)) {
        inputs.push(...parseEnvNames(name, text, path));
        if (isComposeFile(name)) inputs.push(...parseCompose(text, path));
      } else if (isDockerfile(name)) inputs.push(...parseDockerfile(text, path));
      else if (isWorkflow(path)) inputs.push(...parseWorkflow(text, path));
      else if (isTerraform(name)) inputs.push(...parseTerraform(text, path));
      else if (isMcpConfig(name) || isAgentConfig(path)) {
        const mcp = (isAgentConfig(path) ? parseAgentConfig : parseMcpConfig)(text, path);
        inputs.push(...mcp.detections);
        remote.push(...mcp.remoteHosts.map((r) => ({ ...r, file_path: path })));
      } else inputs.push(...findHosts(text, path));
    } catch {
      warnings.push(`${path}: could not be read, skipped`);
    }
    return true;
  };
  feed(scanFile, warnings);
  if (truncated) warnings.push(`Stopped after ${MAX_FILES} files. Use ignore_paths to narrow the scan.`);
  for (const input of inputs) {
    if (input.ecosystem === "go" && !goModules.has(input.identifier.toLowerCase())) {
      input.identifier = input.identifier.replace(/\/v\d+$/, "");
    }
  }
  const vendors = matchDetections(inputs, withLocalNames(registry), mappings);
  const matched = new Set(vendors.flatMap((v) => v.sources.map((s) => `${s.file_path}:${s.identifier}`)));
  const unlisted = /* @__PURE__ */ new Map();
  for (const { host, file_path, line } of remote) {
    if (matched.has(`${file_path}:${host}`) || !isPublicHost(host)) continue;
    const source = { ecosystem: "mcp", identifier: host, file_path, line };
    const entry = registry.entries.find((e) => host === e.domain || host.endsWith(`.${e.domain}`));
    const known = entry && vendors.find((v2) => v2.domain === entry.domain);
    if (known) {
      known.sources.push(source);
      continue;
    }
    const domain = entry?.domain ?? host;
    const v = unlisted.get(domain) ?? { domain, inferred_name: entry?.name ?? host, inferred_context: "api_sdk", sources: [] };
    v.sources.push(source);
    unlisted.set(domain, v);
  }
  return {
    vendors: [...vendors, ...unlisted.values()].sort((a, b) => a.domain < b.domain ? -1 : a.domain > b.domain ? 1 : 0),
    filesScanned,
    warnings
  };
}
function walkDirectory(root, options, scanFile, warnings) {
  const extra = parseIgnore((options.ignorePaths ?? []).join("\n"));
  let full = false;
  const walk = (dir, parentRules) => {
    let entries;
    try {
      entries = readdirSync(join2(root, dir), { withFileTypes: true });
    } catch {
      warnings.push(`${dir || "."}: could not be read, skipped`);
      return;
    }
    let rules = parentRules;
    if (entries.some((e) => e.name === ".gitignore" && e.isFile())) {
      try {
        rules = [...rules, ...parseIgnore(readFileSync2(join2(root, dir, ".gitignore"), "utf8"), dir)];
      } catch {
        warnings.push(`${dir ? `${dir}/` : ""}.gitignore: could not be read`);
      }
    }
    for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : 1)) {
      if (full) return;
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!isAlwaysIgnored(entry.name) && !isIgnored(rules, path, true) && !isIgnored(extra, path, true)) walk(path, rules);
      } else if (entry.isFile() && !isIgnored(rules, path, false) && !isIgnored(extra, path, false)) {
        const file = join2(root, path);
        full = !scanFile(path, { size: () => statSync(file).size, text: () => readFileSync2(file, "utf8") });
      }
    }
  };
  walk("", []);
}
function isPublicHost(host) {
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host) && !/(^|\.)(localhost|local|internal|intranet|lan|corp|home|test|invalid|localdomain)$/.test(host);
}

// src/base.ts
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as join3 } from "node:path";
import { promisify } from "node:util";
var exec = promisify(execFile);
async function withBaseCheckout(workspace, sha, use) {
  if (!/^[0-9a-f]{40,64}$/.test(sha)) return null;
  const git = (...args) => exec("git", ["-c", "core.hooksPath=/dev/null", "-C", workspace, ...args], {
    env: { ...process.env, GIT_LFS_SKIP_SMUDGE: "1", GIT_TERMINAL_PROMPT: "0" },
    timeout: 12e4
  });
  const temp = mkdtempSync(join3(tmpdir(), "policypeek-base-"));
  const tree = join3(temp, "base");
  try {
    const present = await git("cat-file", "-e", `${sha}^{commit}`).then(() => true, () => false);
    if (!present) await git("fetch", "--quiet", "--no-tags", "--depth=1", "origin", sha);
    await git("worktree", "add", "--quiet", "--detach", tree, sha);
    return use(tree);
  } catch {
    return null;
  } finally {
    await git("worktree", "remove", "--force", tree).catch(() => {
    });
    rmSync(temp, { recursive: true, force: true });
  }
}

// src/github.ts
var MARKER = "<!-- policypeek-privacy-gate -->";
async function upsertComment(t, body, request) {
  const call = async (method, path, payload) => {
    const res = await request(`${t.api}/repos/${t.repository}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${t.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "policypeek-action",
        ...payload ? { "Content-Type": "application/json" } : {}
      },
      body: payload && JSON.stringify(payload),
      signal: AbortSignal.timeout(2e4)
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return res.json();
  };
  const trusted = (c) => c.user?.type === "Bot" || !t.token.startsWith("ghs_") && ["OWNER", "MEMBER", "COLLABORATOR"].includes(c.author_association ?? "");
  for (let page = 1; page <= 30; page++) {
    const comments = await call("GET", `/issues/${t.pull}/comments?per_page=100&page=${page}`);
    const mine = comments.find((c) => c.body?.startsWith(MARKER) && trusted(c));
    if (mine) {
      await call("PATCH", `/issues/comments/${mine.id}`, { body });
      return "updated";
    }
    if (comments.length < 100) break;
  }
  await call("POST", `/issues/${t.pull}/comments`, { body });
  return "created";
}

// src/comment.ts
var MAX_ROWS = 60;
var MAX_FIXES = 20;
var ICON = {
  compliant: "\u{1F7E2}",
  compliant_with_caveats: "\u{1F7E1}",
  not_compliant: "\u{1F534}",
  unrated: "\u26AA",
  shared_domain_unverified: "\u26AA",
  not_ai_tool: "\u26AA",
  unknown: "\u26AA"
};
var plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
function vendorRow(v, isNew) {
  const optOut = link("opt out", v.opt_out_url);
  const dpa = link("DPA", v.dpa_url) || (v.dpa_available === "unclear" ? "" : `DPA: ${FEATURE_LABEL[v.dpa_available]}`);
  const diff = !v.in_catalog ? "\u2013" : !v.tier_verified ? "Consumer terms shown, this plan not verified" : v.baseline_status === v.effective_status ? "Same as consumer" : `Consumer: ${STATUS_LABEL[v.baseline_status]}`;
  const found = v.detected_via.slice(0, 3).map((s) => code(place(s).slice(0, 200))).join("<br>");
  return `| ${[
    `${v.in_catalog ? link(cell(v.name), toolUrl(v.domain)) : cell(v.name)}${isNew ? " **new**" : ""}`,
    `${ICON[v.effective_status]} ${STATUS_LABEL[v.effective_status]}`,
    diff,
    [optOut, dpa].filter(Boolean).join(", ") || "\u2013",
    link(`source${v.last_verified_at ? `, ${v.last_verified_at.slice(0, 10)}` : ""}`, v.source_urls[0] ?? null) || "\u2013",
    found + (v.detected_via.length > 3 ? ` +${v.detected_via.length - 3}` : "")
  ].join(" | ")} |`;
}
function buildComment({ audit, newDomains, isPullRequest, policyChanged, preset }) {
  const { result, pbom, snapshotDate } = audit;
  const { summary: s } = result;
  const fresh = new Set(newDomains ?? []);
  const vendors = [...pbom.payload.vendors].sort((a, b) => Number(fresh.has(b.domain)) - Number(fresh.has(a.domain)));
  const added = vendors.filter((v) => fresh.has(v.domain));
  const out = [MARKER];
  out.push(result.passed ? "## \u2705 PolicyPeek: AI vendor check passed" : `## \u274C PolicyPeek: ${plural(s.error_count, "policy violation")}`);
  const counts = [
    [s.compliant, "don't train on your data"],
    [s.compliant_with_caveats, "train by default with an opt-out"],
    [s.not_compliant, "train with no opt-out"],
    [s.unrated + s.shared_domain_unverified, "unclear"],
    [s.unknown, "not rated"]
  ].filter(([n]) => n);
  out.push(
    `${plural(s.total_vendors, "AI vendor")} found${counts.length ? `: ${counts.map(([n, t]) => `${n} ${t}`).join(", ")}` : ""}. Policy \`${preset}\`, judged on ${CONTEXT_LABEL[result.context]} terms.`
  );
  if (policyChanged) out.push("\u26A0\uFE0F **This pull request changes the policy file.** The result uses the new version.");
  if (isPullRequest) {
    out.push("### New AI vendors in this pull request");
    if (newDomains === null) out.push("Could not compare with the base branch. Give `actions/checkout` `fetch-depth: 0` to turn this on.");
    else if (!added.length) out.push("None.");
    else out.push(added.map((v) => `- **${cell(v.name)}** (${ICON[v.effective_status]} ${STATUS_LABEL[v.effective_status]}), in ${code(v.detected_via[0] ? place(v.detected_via[0]).slice(0, 200) : v.domain)}`).join("\n"));
  }
  if (vendors.length) {
    out.push("### All AI vendors");
    out.push(
      [
        "| Vendor | Published policy says | Compared with consumer terms | Opt-out and DPA | Evidence | Found in |",
        "|---|---|---|---|---|---|",
        ...vendors.slice(0, MAX_ROWS).map((v) => vendorRow(v, fresh.has(v.domain)))
      ].join("\n")
    );
    if (vendors.length > MAX_ROWS) out.push(`${vendors.length - MAX_ROWS} more are in the AI-PBOM file.`);
  }
  const problems = [...result.violations].sort((a, b) => Number(b.severity === "error") - Number(a.severity === "error"));
  if (problems.length) {
    out.push(result.passed ? "### Warnings" : "### What to do");
    out.push(problems.slice(0, MAX_FIXES).map((v) => `- ${v.severity === "error" ? "**Fails:**" : "Warning:"} ${cell([violationText(v, result.context), v.remediation].filter(Boolean).join(" "))}`).join("\n"));
    if (problems.length > MAX_FIXES) out.push(`${problems.length - MAX_FIXES} more are in the SARIF file.`);
  }
  out.push(`<sub>${DISCLAIMER} [PolicyPeek](https://getpolicypeek.com/)${snapshotDate ? `, catalog checked ${snapshotDate}` : ""}</sub>`);
  return `${out.join("\n\n")}
`;
}

// src/files.ts
import { existsSync as existsSync2, lstatSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve as resolve2, sep } from "node:path";
var inside = (root, path) => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};
function workspacePath(workspace, path) {
  const root = realpathSync(workspace);
  const full = resolve2(root, path);
  if (!inside(root, full)) throw new CliError(`Path is outside the workspace: ${path}`);
  let existing = full;
  while (!existsSync2(existing) && existing !== root) existing = dirname(existing);
  if (!inside(root, realpathSync(existing))) throw new CliError(`Path leads outside the workspace: ${path}`);
  return full;
}
function writeInside(workspace, path, text) {
  const full = workspacePath(workspace, path);
  if (lstatSync(full, { throwIfNoEntry: false })?.isSymbolicLink()) throw new CliError(`Refusing to write through a symbolic link: ${path}`);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
  return relative(realpathSync(workspace), full).split(sep).join("/");
}

// src/inputs.ts
var DEFAULT_CONFIG = "policypeek.json";
function readInputs(env) {
  const get = (name) => (env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
  const flag = (name, fallback) => {
    const v = get(name).toLowerCase();
    if (v === "") return fallback;
    if (v !== "true" && v !== "false") throw new CliError(`Input ${name} must be true or false`);
    return v === "true";
  };
  const inputs = {
    path: get("path") || ".",
    config: get("config") || DEFAULT_CONFIG,
    context: get("context") ? parseContext(get("context")) : void 0,
    preset: get("preset") ? parsePreset(get("preset")) : void 0,
    failOnViolation: flag("fail-on-violation", true),
    commentOnPr: flag("comment-on-pr", true),
    sarifFile: get("sarif-file"),
    pbomFile: get("pbom-file"),
    offline: flag("offline", false),
    apiBase: get("api-base") || "https://api.getpolicypeek.com",
    apiKey: get("api-key"),
    signPbom: flag("sign-pbom", false),
    githubToken: get("github-token")
  };
  if (inputs.signPbom && inputs.offline) throw new CliError("sign-pbom needs the live catalog, so it cannot be used with offline: true");
  if (inputs.signPbom && !inputs.apiKey) throw new CliError("sign-pbom needs api-key, a Pro API key");
  return inputs;
}

// src/main.ts
var escape2 = (s) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
function pullRequest(env) {
  try {
    const pr = JSON.parse(readFileSync3(env.GITHUB_EVENT_PATH ?? "", "utf8")).pull_request;
    return pr && Number.isInteger(pr.number) && typeof pr.base?.sha === "string" ? pr : null;
  } catch {
    return null;
  }
}
async function run(io) {
  try {
    return await runAction(io);
  } catch (err) {
    io.out(`::error title=PolicyPeek could not run::${escape2(err instanceof CliError ? err.message : "Unexpected error")}`);
    return 2;
  }
}
async function runAction(io) {
  const { env } = io;
  const inputs = readInputs(env);
  if (inputs.apiKey) io.out(`::add-mask::${escape2(inputs.apiKey)}`);
  const warn = (text2) => io.out(`::warning title=PolicyPeek::${escape2(text2)}`);
  const workspace = realpathSync2(env.GITHUB_WORKSPACE || process.cwd());
  const dir = workspacePath(workspace, inputs.path);
  if (!statSync2(dir, { throwIfNoEntry: false })?.isDirectory()) throw new CliError(`Not a directory: ${inputs.path}`);
  const prefix = relative2(workspace, dir).split(sep2).join("/");
  const configPath = workspacePath(workspace, inputs.config);
  const hasConfig = existsSync3(configPath);
  if (!hasConfig && inputs.config !== DEFAULT_CONFIG) throw new CliError(`Config file not found: ${inputs.config}`);
  const config = hasConfig ? loadConfig(dir, configPath) : { version: "1", context: "api_sdk" };
  if (inputs.context) config.context = inputs.context;
  config.preset = inputs.preset ?? config.preset ?? "startup-default";
  const scan = (root) => scanDirectory(root, { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings });
  const { vendors: found, warnings } = scan(dir);
  for (const w of warnings) warn(w);
  const vendors = found.map((v) => ({
    ...v,
    sources: v.sources.map((s) => ({ ...s, file_path: prefix ? `${prefix}/${s.file_path}` : s.file_path }))
  }));
  const pr = pullRequest(env);
  const base = pr && await withBaseCheckout(workspace, pr.base.sha, (tree) => {
    const baseDir = join4(tree, prefix);
    const baseConfig = join4(tree, relative2(workspace, configPath));
    const text2 = (path) => existsSync3(path) ? readFileSync3(path, "utf8") : null;
    return {
      domains: existsSync3(baseDir) ? scan(baseDir).vendors.map((v) => v.domain) : [],
      policyChanged: text2(baseConfig) !== text2(configPath)
    };
  });
  const newDomains = base ? vendors.map((v) => v.domain).filter((d) => !base.domains.includes(d)) : null;
  if (pr && !base) warn("Could not read the base commit, so new vendors are not marked. Give actions/checkout fetch-depth: 0.");
  const api = inputs.offline ? null : new PolicyPeekApi({ base: inputs.apiBase, apiKey: inputs.apiKey, fetch: io.fetch, offlineHint: " Set offline: true to check against the bundled catalog." });
  const audit = await auditVendors({
    vendors,
    config,
    catalog: api ?? offlineCatalog,
    project: {
      name: env.GITHUB_REPOSITORY?.split("/")[1] || basename(workspace),
      repository: env.GITHUB_REPOSITORY || null,
      commitSha: pr?.head?.sha ?? env.GITHUB_SHA ?? null
    }
  });
  if (inputs.signPbom && api) audit.pbom = await api.sign(audit.pbom);
  const sarifPath = inputs.sarifFile && writeInside(workspace, inputs.sarifFile, formatSarif(audit, VERSION));
  const pbomPath = inputs.pbomFile && writeInside(workspace, inputs.pbomFile, `${JSON.stringify(audit.pbom, null, 2)}
`);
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
        token: inputs.githubToken
      };
      await upsertComment(target, comment, io.fetch).catch(
        (err) => warn(`Could not post the pull request comment (${err instanceof Error ? err.message : "error"}). It needs pull-requests: write. The result is in the job summary.`)
      );
    }
  }
  const { passed, summary } = audit.result;
  const outputs = {
    passed: String(passed),
    "vendor-count": String(summary.total_vendors),
    "violation-count": String(summary.error_count),
    "sarif-path": sarifPath,
    "pbom-path": pbomPath,
    "new-vendors-json": newDomains ? JSON.stringify(newDomains) : ""
  };
  if (env.GITHUB_OUTPUT) {
    const end = randomUUID();
    appendFileSync(env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}<<${end}
${v}
${end}
`).join(""));
  }
  if (passed) return 0;
  const text = `${summary.error_count} policy violation(s). See the job summary.`;
  io.out(`::${inputs.failOnViolation ? "error" : "warning"} title=PolicyPeek::${text}`);
  return inputs.failOnViolation ? 1 : 0;
}

// src/index.ts
process.exitCode = await run({ env: process.env, fetch, out: (line) => void process.stdout.write(`${line}
`) });
