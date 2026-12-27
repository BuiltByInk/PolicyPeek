import { isRateLimited, RETRY_AFTER_SECONDS } from "../clientRateLimit";
import { corsPreflightResponse, withCors } from "../cors";
import type { Env } from "../index";
import { getTrustedClientIp } from "../internalClient";
import { handleSignAttestation } from "./attestation";
import { handleAuditV2 } from "./auditV2";
import { BADGE_PATH, cachedBadge, handleBadgeV2 } from "./badgeV2";
import { handleChangesV2 } from "./changesV2";
import { handleJwks } from "./jwks";
import { handleLookupV2 } from "./lookupV2";
import { handleRegistryV2 } from "./registryV2";
import { handleSlackCommand, SLACK_COMMAND_PATH } from "./slackCommand";

interface Route {
  method: "GET" | "POST";
  handle: (request: Request, env: Env, ctx: ExecutionContext) => Response | Promise<Response>;
  limiter?: (env: Env) => RateLimit | undefined;
  /** A ready answer that costs no D1 read. It is served without counting against the limit. */
  cached?: (request: Request) => Promise<Response | null>;
}

const ROUTES: Record<string, Route> = {
  "/v2/lookup": { method: "GET", handle: handleLookupV2, limiter: (env) => env.RL_V2_LOOKUP },
  "/v2/audit": { method: "POST", handle: handleAuditV2, limiter: (env) => env.RL_V2_AUDIT },
  "/v2/registry": { method: "GET", handle: handleRegistryV2 },
  "/v2/changes": { method: "GET", handle: handleChangesV2 },
  "/v2/attestations/sign": { method: "POST", handle: handleSignAttestation, limiter: (env) => env.RL_V2_SIGN },
  "/.well-known/policypeek-jwks.json": { method: "GET", handle: (_, env) => handleJwks(env) },
};
/** /v2/badge/<host>.svg, the one route with a parameter in its path. */
const BADGE_ROUTE: Route = { method: "GET", handle: handleBadgeV2, limiter: (env) => env.RL_V2_LOOKUP, cached: cachedBadge };

function findRoute(pathname: string): Route | null {
  if (Object.hasOwn(ROUTES, pathname)) return ROUTES[pathname];
  return BADGE_PATH.test(pathname) ? BADGE_ROUTE : null;
}

const tooManyRequests = () =>
  Response.json(
    { error: "rate_limited", message: `Too many requests. Try again in ${RETRY_AFTER_SECONDS} seconds.`, retry_after_seconds: RETRY_AFTER_SECONDS },
    {
      status: 429,
      headers: { "Retry-After": String(RETRY_AFTER_SECONDS), "Access-Control-Expose-Headers": "Retry-After", "Cache-Control": "no-store" },
    },
  );

/** Null when the path or method isn't a v2 route, so the caller's 404 applies. */
export async function routeV2(request: Request, env: Env, ctx: ExecutionContext, pathname: string): Promise<Response | null> {
  // Server to server, so no CORS. It does its own rate limiting, per Slack workspace.
  if (pathname === SLACK_COMMAND_PATH) return request.method === "POST" ? handleSlackCommand(request, env) : null;
  const route = findRoute(pathname);
  if (!route) return null;
  if (request.method === "OPTIONS") return corsPreflightResponse();
  if (request.method !== route.method) return null;
  const hit = await route.cached?.(request);
  if (hit) return withCors(hit);
  // Before the handler, so a refused call reads no body, D1 row or key.
  if (await isRateLimited(route.limiter?.(env), await getTrustedClientIp(request, env))) return withCors(tooManyRequests());
  return withCors(await route.handle(request, env, ctx));
}
