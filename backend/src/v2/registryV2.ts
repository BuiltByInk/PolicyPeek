import { CATALOG_REGISTRY } from "../../../packages/core/src/registry/index.ts";
import { sha256Hex } from "../auth";

const BODY = JSON.stringify(CATALOG_REGISTRY);
let etag: string | null = null;

/** GET /v2/registry: package, env key name, API host and MCP server fingerprints. */
export async function handleRegistryV2(request: Request): Promise<Response> {
  etag ??= `"${(await sha256Hex(BODY)).slice(0, 32)}"`;
  const headers = { ETag: etag, "Cache-Control": "public, max-age=3600" };
  const known = (request.headers.get("If-None-Match") ?? "").split(",").map((t) => t.trim().replace(/^W\//, ""));
  if (known.includes(etag) || known.includes("*")) return new Response(null, { status: 304, headers });
  return new Response(BODY, { headers: { ...headers, "Content-Type": "application/json" } });
}
