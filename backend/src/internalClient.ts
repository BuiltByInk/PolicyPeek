import { timingSafeEqual } from "./auth";
import { getClientIp, INTERNAL_CLIENT_IP_HEADER, INTERNAL_SECRET_HEADER, normalizeIpForRateLimit } from "./clientIp";
import type { Env } from "./index";

/**
 * The client to count a request against. workers/mcp-server calls this Worker
 * through a Service Binding, so its users' addresses arrive in our own header.
 * Anyone on the internet can send that header too, so it counts only together
 * with INTERNAL_MCP_SECRET. Otherwise, or if that secret isn't set here, the
 * header is ignored and the connection's own address is used.
 */
export async function getTrustedClientIp(request: Request, env: Env): Promise<string> {
  const forwarded = request.headers.get(INTERNAL_CLIENT_IP_HEADER);
  const secret = request.headers.get(INTERNAL_SECRET_HEADER);
  if (forwarded && secret && env.INTERNAL_MCP_SECRET && (await timingSafeEqual(secret, env.INTERNAL_MCP_SECRET))) {
    return normalizeIpForRateLimit(forwarded);
  }
  return getClientIp(request);
}
