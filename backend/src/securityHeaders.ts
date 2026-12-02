// Security headers on every API response. The API only serves JSON, so the CSP
// is a lock-down one (nothing may load or frame it). CORS stays in cors.ts.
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

// keepCsp (2 Dec 2026): used only for the admin challenge-log form page,
// which needs a nonce'd script and same-origin fetch. If that response set no
// CSP of its own, the lock-down one still applies.
export function withSecurityHeaders(response: Response, { keepCsp = false }: { keepCsp?: boolean } = {}): Response {
  const headers = new Headers(response.headers);
  const ownCsp = keepCsp ? response.headers.get("Content-Security-Policy") : null;
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  if (ownCsp) headers.set("Content-Security-Policy", ownCsp);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
