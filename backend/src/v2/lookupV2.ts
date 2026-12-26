import { evaluateContext } from "../../../packages/core/src/evaluate.ts";
import type { LookupV2Response } from "../../../packages/core/src/types.ts";
import { aliasTarget } from "../domainAliases";
import type { Env } from "../index";
import { loadTools, normalizeHost } from "./tierFactsDb";
import { recordUnknownDemand } from "./unknownDemand";
import { badRequest, CONTEXTS, isContext } from "./validate";

/** GET /v2/lookup?domain=<host>&context=<usage context>. Public, no key. */
export async function handleLookupV2(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const raw = params.get("domain");
  if (!raw) return badRequest("missing_domain", "Pass ?domain=example.com");
  const host = normalizeHost(raw);
  if (!host) return badRequest("invalid_domain", "domain must be a host name such as example.com");

  const context = params.get("context") ?? "consumer_free";
  if (!isContext(context)) return badRequest("invalid_context", `context must be one of ${CONTEXTS.join(", ")}`);

  // An entry for the host itself or a parent always wins over an alias.
  const alias = aliasTarget(host);
  const tools = await loadTools(env, alias ? [host, alias] : [host]);
  const tool = tools.get(host) ?? (alias ? tools.get(alias) : undefined);
  if (!tool) {
    ctx.waitUntil(recordUnknownDemand(env, [host]));
    return Response.json({ error: "not_found", domain: host }, { status: 404 });
  }

  const body: LookupV2Response = {
    tool: { ...tool, domain: host, matched_domain: tool.domain },
    evaluation: evaluateContext(tool, context),
  };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=300" } });
}
