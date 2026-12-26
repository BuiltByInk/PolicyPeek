import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CfWorkerJsonSchemaValidator } from "@modelcontextprotocol/sdk/validation/cfworker";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import {
  evaluateContext,
  type AiPbomDocument,
  type ContextEvaluation,
  type DetectedVendor,
  type EvidenceEntry,
  type PolicyConfig,
  type ToolRecordV2,
  type UsageContext,
} from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";
import { auditVendors } from "../../cli/src/audit.ts";
import { CliError } from "../../cli/src/errors.ts";
import { CONTEXT_LABEL, DISCLAIMER, FEATURE_LABEL, STATUS_LABEL, toolUrl } from "../../cli/src/labels.ts";
import { CONTEXTS, PRESETS, validateConfig } from "../../cli/src/policy.ts";
import { resolveVendor } from "../../cli/src/resolve.ts";
import { isRecord } from "../../cli/src/scanner/manifests.ts";
import type { PolicyPeekAdapter } from "./adapter.ts";

export const SERVER_INFO = { name: "policypeek", title: "PolicyPeek", version: "0.1.0" };

/** Only the stdio server has one, because it is the only one near the user's files. */
export type LocalScanner = (path: string | undefined) => { vendors: DetectedVendor[]; warnings: string[]; config: PolicyConfig; name: string };

export interface ServerOptions {
  /** Leaves out the tools that send something other than a lookup. */
  readOnly?: boolean;
  scanLocal?: LocalScanner;
}

const context = z
  .enum(CONTEXTS as [UsageContext, ...UsageContext[]])
  .describe("The plan the vendor is used on. Calling a vendor's SDK or API is api_sdk.");
const preset = z
  .enum(PRESETS as [(typeof PRESETS)[number], ...(typeof PRESETS)[number][]])
  .describe("startup-default fails on training with no opt-out; api-zero-training on any default training; strict-gdpr also on unclear or unverified vendors; dpa-required on any default training or no verified DPA on business and API plans; enterprise-audit on any default training, unverified plan terms or unrated vendors. Not legal certification");
const vendorId = z.string().trim().min(1).max(300);
const VENDOR_HINT = "Domain, product name, package name, API key variable name, or MCP server package or URL";
const rules = z.record(z.string(), z.unknown()).describe("Overrides for the preset, as in the rules section of policypeek.json");

const text = (s: string) => ({ type: "text" as const, text: s });
function ok(data: Record<string, unknown>): CallToolResult {
  const body = { ...data, disclaimer: DISCLAIMER };
  return { content: [text(JSON.stringify(body, null, 1))], structuredContent: body };
}
const SUBMIT_NEEDS_PRO =
  "Submitting a check through the remote server needs a Pro API key in X-Api-Key or Authorization: Bearer. See https://getpolicypeek.com/pricing/. Without one, use the local server (npx -y @policypeek/mcp) or https://getpolicypeek.com/tools/.";
const problem = (message: string): CallToolResult => ({ isError: true, content: [text(message)] });

/** Known problems are explained. Anything else is not echoed: it may hold internals. */
async function guard(run: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await run();
  } catch (err) {
    return problem(err instanceof CliError ? err.message : "Something went wrong in the PolicyPeek server.");
  }
}

function requireVendor(query: string): string {
  const domain = resolveVendor(query);
  if (!domain) throw new CliError(`No vendor known for "${query.slice(0, 100)}". Pass its domain, such as example.com.`);
  return domain;
}

/**
 * compare_plans and find_compliant_alternatives call the vendor `domain`; the other tools about
 * one vendor call it `tool`. Each takes the other name too, because agents mix them up. Both are
 * optional in the schema and checked here: a top-level anyOf would be exact, but some clients
 * refuse it.
 */
const aliasOf = (name: "tool" | "domain") => vendorId.optional().describe(`Same as ${name}. Pass only one`);
function eitherName(input: { tool?: string; domain?: string }): string | undefined {
  const { tool, domain } = input;
  if (tool !== undefined && domain !== undefined && requireVendor(tool) !== requireVendor(domain)) {
    throw new CliError("tool and domain name different vendors. Pass only one.");
  }
  return tool ?? domain;
}
function requireEither(input: { tool?: string; domain?: string }, name: "tool" | "domain"): string {
  const query = eitherName(input);
  if (query === undefined) throw new CliError(`Pass ${name}: a vendor's domain, product name or package name.`);
  return query;
}

/** A named verdict, so an agent repeats PolicyPeek's wording and not an enum value. */
const verdict = (ev: ContextEvaluation) => ({
  verdict: STATUS_LABEL[ev.effective_status],
  status: ev.effective_status,
  verified_for_this_plan: ev.tier_verified,
});

function evidenceFor(tool: ToolRecordV2, ctx: UsageContext): Record<string, EvidenceEntry> {
  return tool.tier_facts[ctx]?.evidence ?? tool.policy_facts?.evidence ?? {};
}

function comparison(ev: ContextEvaluation) {
  return {
    ...verdict(ev),
    trains_by_default: ev.trains_by_default,
    opt_out_available: ev.opt_out_available,
    zero_data_retention: ev.zero_data_retention,
    retention_days: ev.retention_days,
    dpa_available: ev.dpa_available,
    eu_data_residency: ev.eu_data_residency,
    warnings: ev.warnings,
    source_urls: ev.source_urls,
    last_verified_at: ev.last_verified_at,
  };
}

const dpa = (ev: ContextEvaluation) => ({ dpa_available: ev.dpa_available, dpa_status: FEATURE_LABEL[ev.dpa_available], dpa_url: ev.dpa_url });

const PLANS = ["consumer_free", "paid_personal", "business_team", "api_sdk"] as const satisfies readonly UsageContext[];
const NOT_CHECKED = "Not checked separately";

/**
 * One column of compare_plans. evaluateContext() falls back to the consumer facts
 * for a plan nobody checked. Side by side those would read as that plan's own
 * terms, so every fact is null instead.
 */
function planColumn(tool: ToolRecordV2, ctx: UsageContext) {
  const ev = evaluateContext(tool, ctx);
  const plan = { plan: ctx, label: CONTEXT_LABEL[ctx] };
  // Neither verdict is about a plan, so no plan was checked.
  const wholeVendor = ev.effective_status === "shared_domain_unverified" || ev.effective_status === "not_ai_tool";
  if (wholeVendor || !ev.tier_verified) {
    return {
      ...plan,
      checked_separately: false,
      verdict: wholeVendor ? STATUS_LABEL[ev.effective_status] : NOT_CHECKED,
      status: wholeVendor ? ev.effective_status : null,
      trains_by_default: null,
      opt_out: null,
      dpa_available: null,
      dpa_status: NOT_CHECKED.toLowerCase(),
      dpa_url: null,
      evidence: {},
      source_urls: [],
      last_verified_at: null,
    };
  }
  const facts = tool.tier_facts[ctx];
  // This quote is about other plans. It is returned once, for the vendor.
  const { business_plan_differs: _, ...evidence } = evidenceFor(tool, ctx);
  return {
    ...plan,
    checked_separately: true,
    verdict: STATUS_LABEL[ev.effective_status],
    status: ev.effective_status,
    trains_by_default: ev.trains_by_default,
    opt_out: { available: ev.opt_out_available, method: ev.opt_out_method, url: ev.opt_out_url },
    ...dpa(ev),
    evidence,
    source_urls: facts ? [facts.source_url] : ev.source_urls,
    last_verified_at: ev.last_verified_at,
  };
}

export function createPolicyPeekMcpServer(adapter: PolicyPeekAdapter, options: ServerOptions = {}): McpServer {
  const server = new McpServer(SERVER_INFO, {
    instructions:
      "PolicyPeek reports what AI vendors' published policies say about training on user data. Check a vendor before adding its SDK, API or MCP server. Repeat the quoted evidence and its source. 'verified_for_this_plan: false' means the consumer verdict is shown because that plan was not checked separately: say so. Results are informational, not legal advice.",
    // The default validator compiles code at run time, which Workers do not allow.
    jsonSchemaValidator: new CfWorkerJsonSchemaValidator(),
  });
  const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

  const load = async (query: string) => {
    const domain = requireVendor(query);
    const tool = await adapter.catalog.lookup(domain);
    if (!tool) throw new CliError(`${domain} is not in the PolicyPeek catalog, so there is no verdict for it. Do not assume one.${options.readOnly ? "" : " submit_tool_check can request a check."}`);
    return tool;
  };

  /** Audits what the caller named. Names nobody recognises are listed, never dropped. */
  const audit = async (input: { tools: string[]; context?: UsageContext; preset?: (typeof PRESETS)[number]; rules?: Record<string, unknown>; project?: string }) => {
    const config = validateConfig({ version: "1", context: input.context, preset: input.preset, rules: input.rules }, "rules");
    const vendors = new Map<string, DetectedVendor>();
    const unrecognized: string[] = [];
    for (const query of input.tools) {
      const domain = resolveVendor(query, { aliases: false });
      if (!domain) unrecognized.push(query);
      else if (!vendors.has(domain)) vendors.set(domain, { domain, inferred_name: domain, inferred_context: config.context, sources: [] });
    }
    const out = await auditVendors({ vendors: [...vendors.values()], config, catalog: adapter.catalog, project: { name: input.project ?? "stack" }, askAll: true });
    return { ...out, unrecognized };
  };

  server.registerTool(
    "lookup_tool",
    {
      title: "Look up an AI vendor",
      description: "What one AI vendor's published policy says about training on your data, with verbatim quotes, opt-out link and sources.",
      inputSchema: {
        tool: vendorId.optional().describe(`Required. ${VENDOR_HINT}`),
        context: context.default("consumer_free"),
        domain: aliasOf("tool"),
      },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const ctx = input.context;
        const tool = await load(requireEither(input, "tool"));
        const ev = evaluateContext(tool, ctx);
        return ok({
          name: tool.name,
          domain: tool.domain,
          context: ctx,
          ...comparison(ev),
          consumer_verdict: STATUS_LABEL[ev.baseline_status],
          reasons: ev.reasons,
          opt_out: { method: ev.opt_out_method, url: ev.opt_out_url },
          evidence: evidenceFor(tool, ctx),
          page: toolUrl(tool.domain),
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "audit_stack",
    {
      title: "Audit a set of AI vendors",
      description: "Checks a list of vendors, packages or MCP servers against a policy. Returns pass or fail with reasons, and an AI-PBOM v1 document.",
      inputSchema: {
        tools: z.array(vendorId).min(1).max(100).describe(VENDOR_HINT),
        context: context.default("api_sdk"),
        preset: preset.default("startup-default"),
        rules: rules.optional(),
      },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const { result, pbom, unrecognized } = await audit(input);
        return ok({
          // An entry nobody could identify was not checked, so the list did not pass.
          passed: result.passed && unrecognized.length === 0,
          unrecognized,
          result,
          pbom,
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "compare_tools",
    {
      title: "Compare AI vendors",
      description: "Compares 2 to 6 vendors on one plan: default training, opt-out, zero data retention, retention, DPA and EU residency.",
      inputSchema: { tools: z.array(vendorId).min(2).max(6).describe(VENDOR_HINT), context: context.default("consumer_free") },
      annotations: READ,
    },
    ({ tools, context: ctx }) =>
      guard(async () => {
        const records = await Promise.all(tools.map(load));
        const unique = [...new Map(records.map((t) => [t.domain, t])).values()];
        if (unique.length < 2) return problem("Those names are all the same vendor. Pass at least two different ones.");
        return ok({
          context: ctx,
          tools: unique.map((t) => ({ name: t.name, domain: t.domain, ...comparison(evaluateContext(t, ctx)), page: toolUrl(t.domain) })),
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "get_opt_out_guide",
    {
      title: "How to opt out of training",
      description: "Whether a vendor lets you opt out of training, on which plans, the steps, and the vendor's own link.",
      inputSchema: { tool: vendorId.optional().describe(`Required. ${VENDOR_HINT}`), domain: aliasOf("tool") },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const tool = await load(requireEither(input, "tool"));
        // Consumer first: that is the plan people usually have to opt out of.
        const plans = PLANS.map((c) => ({ c, ev: evaluateContext(tool, c) }))
          .filter(({ ev }) => ev.tier_verified)
          .map(({ c, ev }) => ({
            plan: CONTEXT_LABEL[c],
            trains_by_default: ev.trains_by_default,
            opt_out_available: ev.opt_out_available,
            method: ev.opt_out_method,
            url: ev.opt_out_url,
            quote: (evidenceFor(tool, c).opt_out_method ?? evidenceFor(tool, c).opt_out_available ?? null) as EvidenceEntry | null,
          }));
        return ok({
          name: tool.name,
          domain: tool.domain,
          opt_out_offered_on: tool.policy_facts?.opt_out_available_on ?? "unclear",
          plans,
          note: "Plans not listed here have not been checked separately.",
          page: toolUrl(tool.domain),
          source: adapter.source,
        });
      }),
  );

  const categories = [...new Set(CATALOG_REGISTRY.entries.map((e) => e.category!))].sort();
  server.registerTool(
    "search_safe_alternatives",
    {
      title: "Find alternatives that don't train on your data",
      description: `Vendors in the same category whose published policy says they don't train on your data. Categories: ${categories.join(", ")}.`,
      inputSchema: {
        tool: vendorId.optional().describe(`Vendor to replace. ${VENDOR_HINT}`),
        category: z.enum(categories as [string, ...string[]]).optional(),
        context: context.default("consumer_free"),
        require_zero_data_retention: z.boolean().default(false),
        domain: aliasOf("tool"),
      },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const query = eitherName(input);
        const domain = query === undefined ? null : requireVendor(query);
        const category = input.category ?? CATALOG_REGISTRY.entries.find((e) => e.domain === domain)?.category;
        if (!category) return problem(domain ? `${domain} has no category here. Pass one: ${categories.join(", ")}` : "Pass a tool or a category.");
        const domains = CATALOG_REGISTRY.entries.filter((e) => e.category === category && e.domain !== domain).map((e) => e.domain);
        const { evaluations } = domains.length ? await adapter.catalog.evaluate(domains, input.context) : { evaluations: [] };
        const alternatives = evaluations
          .filter((ev) => ev.effective_status === "compliant")
          .filter((ev) => !input.require_zero_data_retention || ev.zero_data_retention === "yes")
          .sort((a, b) => Number(b.tier_verified) - Number(a.tier_verified) || (a.name < b.name ? -1 : 1))
          .map((ev) => ({ name: ev.name, domain: ev.domain, ...comparison(ev), page: toolUrl(ev.domain) }));
        return ok({
          category,
          context: input.context,
          alternatives,
          note: alternatives.length
            ? "Same category only. PolicyPeek does not judge whether a tool does the same job."
            : "No catalog vendor in this category meets that bar.",
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "find_compliant_alternatives",
    {
      title: "Find alternatives verified on your plan",
      description: `Vendors in the same category whose terms for one plan were checked and say they don't train on your data by default, with sources, dates and DPA status. Pass domain or category. Categories: ${categories.join(", ")}.`,
      inputSchema: {
        domain: vendorId.optional().describe(`Vendor to replace. ${VENDOR_HINT}`),
        category: z.enum(categories as [string, ...string[]]).optional().describe("Used instead of the category of domain when both are given"),
        tier: context.default("api_sdk"),
        require_no_training: z.boolean().default(true).describe("false also returns vendors that train by default but let you opt out"),
        limit: z.number().int().min(1).max(15).default(5),
        tool: aliasOf("domain"),
      },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const query = eitherName(input);
        const domain = query === undefined ? null : requireVendor(query);
        const category = input.category ?? CATALOG_REGISTRY.entries.find((e) => e.domain === domain)?.category;
        if (!category) return problem(domain ? `${domain} has no category here. Pass one: ${categories.join(", ")}` : "Pass a domain or a category.");
        const domains = CATALOG_REGISTRY.entries.filter((e) => e.category === category && e.domain !== domain).map((e) => e.domain);
        const { evaluations } = domains.length ? await adapter.catalog.evaluate(domains, input.tier) : { evaluations: [] };
        const meetsBar = (ev: ContextEvaluation) =>
          (ev.effective_status === "compliant" && ev.trains_by_default === "no") ||
          (!input.require_no_training && ev.effective_status === "compliant_with_caveats");
        // Without a source and a date there is nothing for the caller to check.
        const verified = evaluations.filter((ev) => ev.tier_verified && ev.source_urls.length > 0 && ev.last_verified_at);
        const matches = verified
          .filter(meetsBar)
          .sort((a, b) => Number(b.effective_status === "compliant") - Number(a.effective_status === "compliant") || (a.name < b.name ? -1 : 1));
        const shown = matches.slice(0, input.limit);
        // evaluateContext() lists the plan's own source first, then the vendor's general
        // pages, which say nothing about this plan. Only the consumer plan can be verified
        // without facts of its own, and only the full record tells whether it has them.
        const sources = await Promise.all(
          shown.map(async (ev) =>
            input.tier === "consumer_free" && !(await adapter.catalog.lookup(ev.domain))?.tier_facts.consumer_free ? ev.source_urls : ev.source_urls.slice(0, 1),
          ),
        );
        const notChecked = evaluations.filter((ev) => !ev.tier_verified).length;
        const notes = [
          matches.length
            ? "Same category only, in alphabetical order within each verdict. PolicyPeek does not judge whether a tool does the same job."
            : "No catalog vendor in this category is verified to meet that bar on this plan. Do not suggest one as verified.",
        ];
        if (notChecked) notes.push(`${notChecked} other vendor(s) in this category were left out because their ${CONTEXT_LABEL[input.tier]} terms were not checked separately.`);
        return ok({
          category,
          replacing: domain,
          tier: input.tier,
          require_no_training: input.require_no_training,
          alternatives: shown.map((ev, i) => ({
            name: ev.name,
            domain: ev.domain,
            ...verdict(ev),
            trains_by_default: ev.trains_by_default,
            opt_out: { available: ev.opt_out_available, method: ev.opt_out_method, url: ev.opt_out_url },
            ...dpa(ev),
            source_urls: sources[i],
            last_verified_at: ev.last_verified_at,
            page: toolUrl(ev.domain),
          })),
          total_matches: matches.length,
          not_checked_separately: notChecked,
          note: notes.join(" "),
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "compare_plans",
    {
      title: "Compare one vendor's plans",
      description: "One vendor's free, paid personal, business and API plans side by side: default training, opt-out, DPA, quotes and dates. Plans nobody checked are marked, not guessed.",
      inputSchema: { domain: vendorId.optional().describe(`Required. ${VENDOR_HINT}`), tool: aliasOf("domain") },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const tool = await load(requireEither(input, "domain"));
        const plans = PLANS.map((c) => planColumn(tool, c));
        const having = (test: (p: (typeof plans)[number]) => boolean) => plans.filter(test).map((p) => p.plan);
        const facts = tool.policy_facts;
        return ok({
          name: tool.name,
          domain: tool.domain,
          summary: {
            no_training_by_default: having((p) => p.status === "compliant"),
            opt_out_needed: having((p) => p.status === "compliant_with_caveats"),
            trains_without_documented_opt_out: having((p) => p.status === "not_compliant"),
            unclear: having((p) => p.status === "unrated"),
            not_checked_separately: having((p) => !p.checked_separately),
          },
          plans,
          vendor_note_on_other_plans:
            facts?.business_plan_differs === "yes" ? { note: facts.business_plan_note, evidence: facts.evidence?.business_plan_differs ?? null } : null,
          note: "Where checked_separately is false, PolicyPeek has no verdict for that plan. Do not assume it matches another plan.",
          page: toolUrl(tool.domain),
          source: adapter.source,
        });
      }),
  );

  server.registerTool(
    "get_policy_changes",
    {
      title: "Recent policy changes",
      description: "Published changes to vendors' policy wording or PolicyPeek verdicts, newest first.",
      inputSchema: {
        tool: vendorId.optional().describe(VENDOR_HINT),
        since: z.iso.date().optional().describe("YYYY-MM-DD"),
        limit: z.number().int().min(1).max(100).default(20),
        domain: aliasOf("tool"),
      },
      annotations: READ,
    },
    (input) =>
      guard(async () => {
        const { since, limit } = input;
        const query = eitherName(input);
        const { changes, total } = await adapter.changes({ domain: query === undefined ? undefined : requireVendor(query), since, limit });
        return ok({ changes, total, page: "https://getpolicypeek.com/changes/", source: adapter.source });
      }),
  );

  if (!options.readOnly) {
    server.registerTool(
      "submit_tool_check",
      {
        title: "Ask PolicyPeek to check a vendor",
        description: "Submits an unrated vendor's own privacy policy URL for checking. " +
          (adapter.submitNeedsPro ? "Needs a Pro API key here." : "Without a Pro key there is one check a day.") +
          " Returns a status, never a verdict.",
        inputSchema: {
          domain: z.string().trim().min(4).max(253),
          policy_url: z.url({ protocol: /^https$/ }).max(2000).describe("The vendor's privacy policy, on the vendor's own site"),
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
      },
      ({ domain, policy_url }) =>
        guard(async () => {
          if (adapter.submitNeedsPro && !adapter.hasKey) return problem(SUBMIT_NEEDS_PRO);
          const { status, body } = await adapter.submitCheck(domain.toLowerCase(), policy_url);
          const data = isRecord(body) ? body : {};
          if (data.error === "pro_key_required") return problem(`That key is not an active Pro key. ${SUBMIT_NEEDS_PRO}`);
          if (status === 202) {
            return ok({
              status: data.already_queued ? "already_queued" : "queued",
              message: data.already_queued
                ? "Already submitted and waiting for review. No daily check was used."
                : "Submitted. There is no verdict yet. Look the tool up later; some checks wait for a person, with no set time.",
            });
          }
          if (status === 429) {
            const reset = typeof data.resets_at === "string" ? ` It resets at ${data.resets_at}.` : "";
            if (data.error === "daily_capacity_reached") return problem(`PolicyPeek has reached its check limit for today.${reset}`);
            return problem(typeof data.daily_limit === "number" ? `This account's ${data.daily_limit} checks for today have been used.${reset}` : `Today's free check has been used.${reset}`);
          }
          const code = typeof data.error === "string" ? data.error.slice(0, 80) : `status ${status}`;
          return problem(`Not submitted: ${code}. No verdict was given.`);
        }),
    );

    server.registerTool(
      "issue_pbom_attestation",
      {
        title: "Sign an AI-PBOM",
        description: "Audits the listed vendors on the live catalog and returns an AI-PBOM signed by PolicyPeek (Ed25519). Needs a Pro API key.",
        inputSchema: {
          tools: z.array(vendorId).min(1).max(100).optional().describe(VENDOR_HINT),
          pbom: z.record(z.string(), z.unknown()).optional().describe("Or an AI-PBOM from audit_stack or scan_local_repo. It is sent to PolicyPeek, file paths included."),
          project_name: z.string().trim().min(1).max(200).optional(),
          context: context.default("api_sdk"),
          preset: preset.default("startup-default"),
          rules: rules.optional(),
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
      },
      (input) =>
        guard(async () => {
          if (!adapter.hasKey) {
            return problem("Signing needs a Pro API key: set POLICYPEEK_API_KEY for the local server, or send X-Api-Key to the remote one. See https://getpolicypeek.com/pricing/. audit_stack returns the same document unsigned, without a key.");
          }
          if (Boolean(input.tools) === Boolean(input.pbom)) return problem("Pass either tools or pbom.");
          let document: AiPbomDocument;
          if (input.pbom) {
            if (!isRecord(input.pbom.payload)) return problem("pbom must be an AI-PBOM document with a payload.");
            document = { payload: input.pbom.payload } as unknown as AiPbomDocument;
          } else {
            const out = await audit({ ...input, tools: input.tools!, project: input.project_name });
            if (out.unrecognized.length) return problem(`Not signed: these were not recognised: ${out.unrecognized.join(", ").slice(0, 500)}`);
            document = out.pbom;
          }
          return ok({ document: await adapter.sign(document), verify: "npx policypeek verify <file>" });
        }),
    );
  }

  const { scanLocal } = options;
  if (scanLocal) {
    server.registerTool(
      "scan_local_repo",
      {
        title: "Scan a local repo for AI vendors",
        description: "Finds AI vendors in a local directory from manifests, env templates (variable names only), MCP configs and API hosts, then audits them. Runs on this machine. Code and secret values are never read out or sent.",
        inputSchema: {
          path: z.string().max(4000).optional().describe("Directory to scan. Default: where the server was started."),
          context: context.optional(),
          preset: preset.optional(),
        },
        annotations: READ,
      },
      (input) =>
        guard(async () => {
          const { vendors, warnings, config, name } = scanLocal(input.path);
          if (input.context) config.context = input.context;
          if (input.preset) config.preset = input.preset;
          const { result, pbom } = await auditVendors({ vendors, config, catalog: adapter.catalog, project: { name } });
          return ok({
            passed: result.passed,
            vendors: vendors.map((v) => ({ domain: v.domain, name: v.inferred_name, found_in: v.sources })),
            result,
            pbom,
            warnings,
            source: adapter.source,
          });
        }),
    );
  }

  const jsonResource = (uri: string, data: unknown) => ({
    contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data, null, 1) }],
  });

  server.registerResource(
    "catalog-summary",
    "policypeek://catalog/summary",
    { title: "Catalog summary", description: "How many tools have each verdict, and how verdicts are decided", mimeType: "application/json" },
    async (uri) => {
      const { evaluations, snapshotDate } = await adapter.catalog.evaluate(CATALOG_REGISTRY.entries.map((e) => e.domain), "consumer_free");
      const counts: Record<string, number> = {};
      for (const ev of evaluations) counts[STATUS_LABEL[ev.effective_status]] = (counts[STATUS_LABEL[ev.effective_status]] ?? 0) + 1;
      return jsonResource(uri.href, {
        tools: evaluations.length,
        verdicts: counts,
        last_checked: snapshotDate,
        method:
          "Facts are extracted from each vendor's published policy with verbatim quotes. A fixed set of rules, not a model, turns facts into a verdict. Unknown stays unknown.",
        methodology: "https://getpolicypeek.com/methodology/",
        source: adapter.source,
        disclaimer: DISCLAIMER,
      });
    },
  );

  server.registerResource(
    "tool",
    new ResourceTemplate("policypeek://tool/{domain}", {
      list: undefined,
      complete: { domain: (value) => CATALOG_REGISTRY.entries.map((e) => e.domain).filter((d) => d.startsWith(value.toLowerCase())).slice(0, 100) },
    }),
    { title: "One tool", description: "All facts and citations for a catalog tool", mimeType: "application/json" },
    async (uri, { domain }) => {
      const tool = await load(decodeURIComponent(String(domain)));
      return jsonResource(uri.href, { ...tool, evaluations: CONTEXTS.map((c) => evaluateContext(tool, c)), disclaimer: DISCLAIMER });
    },
  );

  server.registerResource(
    "fingerprints",
    "policypeek://registry/fingerprints",
    { title: "Fingerprint registry", description: "Package names, API key variable names, API hosts and MCP servers per vendor", mimeType: "application/json" },
    async (uri) => jsonResource(uri.href, CATALOG_REGISTRY),
  );

  const ask = (body: string) => ({ messages: [{ role: "user" as const, content: text(body) }] });

  server.registerPrompt(
    "audit-before-installing",
    {
      title: "Check a vendor before installing it",
      description: "Privacy check to run before adding an AI SDK or MCP server",
      argsSchema: { package: vendorId.describe(VENDOR_HINT) },
    },
    ({ package: name }) =>
      ask(`Before installing or configuring ${JSON.stringify(name)}, check it with PolicyPeek.

1. Call lookup_tool with tool ${JSON.stringify(name)} and context "api_sdk".
2. Tell me the verdict, the quoted evidence and its source URL. If verified_for_this_plan is false, say the API terms were not checked separately.
3. If it trains on data by default, call get_opt_out_guide and search_safe_alternatives and show me both.
4. If PolicyPeek has no entry for it, say there is no verdict. Do not guess one.
5. Wait for my decision before you install anything.`),
  );

  server.registerPrompt(
    "generate-ai-privacy-disclosure",
    {
      title: "Write an AI-PRIVACY.md",
      description: "Disclosure of the AI vendors a repo uses, with evidence",
      argsSchema: { tools: z.string().max(4000).optional().describe("Comma-separated vendors. Leave out to scan the repo.") },
    },
    ({ tools }) =>
      ask(`Write AI-PRIVACY.md for this repo with PolicyPeek.

1. ${tools ? `Call audit_stack for these vendors: ${JSON.stringify(tools)}, with context "api_sdk".` : scanLocal ? "Call scan_local_repo." : "List the AI SDKs, API key variable names and MCP servers in this repo (never secret values), then call audit_stack with them and context \"api_sdk\"."}
2. Make a table with one row per vendor: name, verdict, opt-out link, DPA, evidence source, last verified date.
3. Copy verdicts and sources exactly as returned. Where a plan was not verified or a vendor is not rated, write that.
4. End with: "${DISCLAIMER}"`),
  );

  return server;
}
