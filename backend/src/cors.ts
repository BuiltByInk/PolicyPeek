// GET /v1/lookup and POST /v1/check are meant to be called from arbitrary
// browser JS -- the extension's popup, and now the website's own submit
// form (SubmitTool.astro), neither of which shares an origin with the
// Worker. Both endpoints are already the public, rate-limited surface
// (server-side daily cap, no secrets involved), so an open
// Access-Control-Allow-Origin is the right call here -- this isn't
// cookie/session-authenticated, there's nothing a wildcard origin exposes
// that a direct curl couldn't already reach. Admin routes are deliberately
// NOT covered: they're same-origin/token tooling, not meant for arbitrary
// page JS.
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-api-key",
};

export function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

export function corsPreflightResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// Authenticated customer routes (/v1/auth/*, /v1/billing/checkout,
// /v1/billing/portal, /v1/watchlist*, /v1/account/api-keys*) must NEVER use a wildcard origin. Only
// getpolicypeek.com (and localhost/127.0.0.1 for local dev) are allowed.
const ALLOWED_AUTHED_ORIGINS = new Set([
  "https://getpolicypeek.com",
  "https://www.getpolicypeek.com",
]);

function isLocalRequestHost(request: Request): boolean {
  try {
    const host = new URL(request.url).hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

function hasSessionCookie(request: Request): boolean {
  const cookie = request.headers.get("Cookie");
  if (!cookie) return false;
  return /(?:^|;\s*)pp_session=/.test(cookie);
}

export function resolveAllowedAuthedOrigin(request: Request): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  if (ALLOWED_AUTHED_ORIGINS.has(origin)) return origin;
  if (!isLocalRequestHost(request)) return null;
  try {
    const parsed = new URL(origin);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function isAllowedAuthedMutationOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (origin !== null) {
    return resolveAllowedAuthedOrigin(request) !== null;
  }
  if (hasSessionCookie(request)) {
    return false;
  }
  return true;
}

export function withAuthedCors(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  const allowed = resolveAllowedAuthedOrigin(request);
  if (allowed) {
    headers.set("Access-Control-Allow-Origin", allowed);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "content-type, authorization");
  }
  headers.set("Vary", "Origin");
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, headers });
}

export function authedCorsPreflightResponse(request: Request): Response {
  const headers = new Headers({ Vary: "Origin" });
  const allowed = resolveAllowedAuthedOrigin(request);
  if (allowed) {
    headers.set("Access-Control-Allow-Origin", allowed);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "content-type, authorization");
    headers.set("Access-Control-Max-Age", "600");
  }
  return new Response(null, { status: 204, headers });
}
