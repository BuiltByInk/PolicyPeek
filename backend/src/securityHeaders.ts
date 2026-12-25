// Security headers on every API response. The API serves JSON and
// SVG badges (own CSP, below), so the CSP is a lock-down one (nothing may load or
// frame it). CORS stays in cors.ts.
export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=86400; includeSubDomains",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  // Keep the JSON API out of Google's web index (GSC was crawling /health and /v1/lookup).
  "X-Robots-Tag": "noindex",
};

// The one HTML page the API serves: the admin-only challenge-log form
// (challengeLog.ts). Same lock-down, except its forms may post back to this
// origin. Still no scripts, styles, images, frames or other origins.
export const ADMIN_FORM_PATH = "/v1/admin/challenge-log/form";
export const ADMIN_FORM_CSP = "default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

// SVG badges (v2/badgeV2.ts). An SVG opened directly is a document, so it is sandboxed:
// no scripts, forms or access to this origin, even if something got past the escaping.
export const SVG_CSP = "default-src 'none'; sandbox";

export function withSecurityHeaders(response: Response, pathname?: string): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  if (pathname === ADMIN_FORM_PATH) headers.set("Content-Security-Policy", ADMIN_FORM_CSP);
  if (headers.get("Content-Type")?.startsWith("image/svg+xml")) headers.set("Content-Security-Policy", SVG_CSP);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
