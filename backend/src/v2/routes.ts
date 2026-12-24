import { corsPreflightResponse, withCors } from "../cors";
import type { Env } from "../index";
import { handleSignAttestation } from "./attestation";
import { handleAuditV2 } from "./auditV2";
import { handleChangesV2 } from "./changesV2";
import { handleJwks } from "./jwks";
import { handleLookupV2 } from "./lookupV2";
import { handleRegistryV2 } from "./registryV2";

const ROUTES: Record<string, { method: "GET" | "POST"; handle: (request: Request, env: Env) => Response | Promise<Response> }> = {
  "/v2/lookup": { method: "GET", handle: handleLookupV2 },
  "/v2/audit": { method: "POST", handle: handleAuditV2 },
  "/v2/registry": { method: "GET", handle: handleRegistryV2 },
  "/v2/changes": { method: "GET", handle: handleChangesV2 },
  "/v2/attestations/sign": { method: "POST", handle: handleSignAttestation },
  "/.well-known/policypeek-jwks.json": { method: "GET", handle: (_, env) => handleJwks(env) },
};

/** Null when the path or method isn't a v2 route, so the caller's 404 applies. */
export async function routeV2(request: Request, env: Env, pathname: string): Promise<Response | null> {
  if (!Object.hasOwn(ROUTES, pathname)) return null;
  const route = ROUTES[pathname];
  if (request.method === "OPTIONS") return corsPreflightResponse();
  if (request.method !== route.method) return null;
  return withCors(await route.handle(request, env));
}
