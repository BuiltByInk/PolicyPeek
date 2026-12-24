import { getClientIp, INTERNAL_CLIENT_IP_HEADER, INTERNAL_SECRET_HEADER } from "../../../backend/src/clientIp.ts";
import { isRateLimited,RETRY_AFTER_SECONDS } from "../../../backend/src/clientRateLimit.ts";
import { apiAdapter } from "../../../packages/mcp/src/adapter.ts";
import { handleMcpPost } from "../../../packages/mcp/src/http.ts";
import { cachedFetch, type EdgeCache } from "./cachedFetch.ts";
import { MAX_BODY_BYTES } from "./limits.ts";
import card from "./mcp-card.json" with { type: "json" };

export interface Env {
  /** Only names the API in requests and answers. Calls go through BACKEND. */
  API_BASE_URL?: string;
  /** Service Binding to policypeek-backend. */
  BACKEND: Pick<Fetcher, "fetch">;
  /** Same value as on the backend. Without it the backend can't tell callers apart. */
  INTERNAL_MCP_SECRET?: string;
  /** Optional: per-client limit for POST /mcp. Without it, no limit applies. */
  RL_MCP?: RateLimit;
}

const MAX_BATCH = 10;

const HEADERS: Record<string, string> = {
  // No cookies or other ambient credentials exist here, so any origin may call.
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, accept, authorization, x-api-key, mcp-protocol-version, mcp-session-id, last-event-id",
  "Access-Control-Expose-Headers": "mcp-protocol-version, mcp-session-id, retry-after",
  "Strict-Transport-Security": "max-age=86400; includeSubDomains",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};

function secure(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(HEADERS)) headers.set(k, v);
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers });
}

const rpcError = (status: number, code: number, message: string, headers: Record<string, string> = {}) =>
  Response.json({ jsonrpc: "2.0", error: { code, message }, id: null }, { status, headers });

/** A Pro key from X-Api-Key or Authorization: Bearer. Used for this request only. */
function callerKey(request: Request): string | undefined {
  const key = request.headers.get("X-Api-Key") ?? /^Bearer\s+(\S+)$/i.exec(request.headers.get("Authorization") ?? "")?.[1];
  return key && key.length <= 512 ? key : undefined;
}

/** Null when the body is over the cap. A missing or false Content-Length does not help a caller. */
async function readLimited(request: Request): Promise<string | null> {
  if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/**
 * Calls the API through the Service Binding, never the public address. Cloudflare
 * doesn't document whether CF-Connecting-IP survives a binding, so the caller's
 * address goes in our own header, with the secret that makes the backend believe it.
 * Both are set here, below the cache, and never copied from the caller's headers.
 */
function backendFetch(request: Request, env: Env): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    headers.delete(INTERNAL_CLIENT_IP_HEADER);
    headers.delete(INTERNAL_SECRET_HEADER);
    const ip = request.headers.get("CF-Connecting-IP");
    if (ip && env.INTERNAL_MCP_SECRET) {
      headers.set(INTERNAL_CLIENT_IP_HEADER, ip);
      headers.set(INTERNAL_SECRET_HEADER, env.INTERNAL_MCP_SECRET);
    }
    // The API client asks for redirect "error", which workerd refuses. "manual" is as strict:
    // a redirect comes back as a failed answer and is never followed.
    return env.BACKEND.fetch(String(input), { ...init, headers, redirect: "manual" });
  };
}

async function handleMcp(request: Request, env: Env, ctx: Pick<ExecutionContext, "waitUntil">): Promise<Response> {
  // Stateless: there is no event stream to open and no session to end. The MCP
  // spec has servers answer 405 for both.
  if (request.method !== "POST") return rpcError(405, -32000, "Use POST. This server keeps no sessions or streams.", { Allow: "POST, OPTIONS" });
  if (await isRateLimited(env.RL_MCP, getClientIp(request))) {
    return rpcError(429, -32000, `Too many requests. Try again in ${RETRY_AFTER_SECONDS} seconds.`, { "Retry-After": String(RETRY_AFTER_SECONDS) });
  }

  const text = await readLimited(request);
  if (text === null) return rpcError(413, -32600, `Request is larger than ${MAX_BODY_BYTES} bytes`);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return rpcError(400, -32700, "Parse error");
  }
  if (Array.isArray(body) && body.length > MAX_BATCH) return rpcError(400, -32600, `At most ${MAX_BATCH} messages per batch`);

  const adapter = apiAdapter({
    base: env.API_BASE_URL,
    apiKey: callerKey(request),
    submitNeedsPro: true,
    offlineHint: " Try again later.",
    fetch: cachedFetch(caches.default as unknown as EdgeCache, (p) => ctx.waitUntil(p), backendFetch(request, env)),
  });
  // The body is already read, so the transport gets the headers and the parsed value.
  return handleMcpPost(new Request(request.url, { method: "POST", headers: request.headers }), body, adapter);
}

export default {
  async fetch(request: Request, env: Env, ctx: Pick<ExecutionContext, "waitUntil">): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (request.method === "OPTIONS") return secure(new Response(null, { status: 204 }));
    try {
      if (pathname === "/mcp") return secure(await handleMcp(request, env, ctx));
      if (request.method === "GET") {
        if (pathname === "/" || pathname === "/health") return secure(Response.json({ ok: true, service: "policypeek-mcp-server" }));
        if (pathname === "/.well-known/mcp.json") return secure(Response.json(card, { headers: { "Cache-Control": "public, max-age=3600" } }));
      }
      return secure(Response.json({ error: "not_found" }, { status: 404 }));
    } catch {
      // Headers can hold a key, so nothing about the request is logged.
      console.error("mcp-server: unhandled error");
      return secure(rpcError(500, -32603, "Internal error"));
    }
  },
};
