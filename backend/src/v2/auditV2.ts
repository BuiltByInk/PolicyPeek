import { evaluateContext, evaluatePolicyRules } from "../../../packages/core/src/evaluate.ts";
import type { AuditV2Response, ToolRecordV2 } from "../../../packages/core/src/types.ts";
import { readBodyLimited } from "../check";
import type { Env } from "../index";
import { catalogSnapshotDate, loadTools, MAX_BATCH_DOMAINS, normalizeHost } from "./tierFactsDb";
import { recordUnknownDemand } from "./unknownDemand";
import { badRequest, CONTEXTS, isContext, isObject, isPreset, parseRules, PRESETS } from "./validate";

export const MAX_AUDIT_BYTES = 32_768;

/** POST /v2/audit. Public, no key. Domain names in, deterministic result out. */
export async function handleAuditV2(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const text = await readBodyLimited(request, MAX_AUDIT_BYTES);
  if (text === null) return Response.json({ error: "payload_too_large", max_bytes: MAX_AUDIT_BYTES }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return badRequest("invalid_json", "The request body must be JSON");
  }
  if (!isObject(body)) return badRequest("invalid_json", "The request body must be a JSON object");

  const { domains, context = "api_sdk", preset = "startup-default" } = body;
  if (!Array.isArray(domains) || domains.length === 0) {
    return badRequest("missing_domains", "domains must be a non-empty array of host names");
  }
  const hosts = new Set<string>();
  for (const d of domains) {
    const host = typeof d === "string" ? normalizeHost(d) : null;
    if (!host) return badRequest("invalid_domain", `Not a valid domain: ${String(d).slice(0, 100)}`);
    hosts.add(host);
  }
  if (hosts.size > MAX_BATCH_DOMAINS) return badRequest("too_many_domains", `At most ${MAX_BATCH_DOMAINS} domains per request`);
  if (!isContext(context)) return badRequest("invalid_context", `context must be one of ${CONTEXTS.join(", ")}`);
  if (!isPreset(preset)) return badRequest("invalid_preset", `preset must be one of ${PRESETS.join(", ")}`);
  const parsed = parseRules(body.rules);
  if ("message" in parsed) return badRequest("invalid_rules", parsed.message);

  const [found, snapshot] = await Promise.all([loadTools(env, [...hosts]), catalogSnapshotDate(env)]);
  const unknown = [...hosts].filter((h) => !found.has(h));
  if (unknown.length) ctx.waitUntil(recordUnknownDemand(env, unknown));
  // app.example.com and example.com are one vendor.
  const tools = new Map<string, ToolRecordV2>([...found.values()].map((t) => [t.domain, t]));
  const response: AuditV2Response = {
    result: evaluatePolicyRules(
      [...tools.values()].sort((a, b) => (a.domain < b.domain ? -1 : 1)).map((t) => evaluateContext(t, context)),
      unknown.sort(),
      { context, preset, rules: parsed.rules },
    ),
    catalog_snapshot_date: snapshot,
  };
  return Response.json(response, { headers: { "Cache-Control": "no-store" } });
}
