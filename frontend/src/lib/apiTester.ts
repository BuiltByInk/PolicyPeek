export interface TesterRequest {
  method: "GET" | "POST";
  url: string;
  body: string | null;
  uses: ("domain" | "context")[];
}

const USES: Record<string, TesterRequest["uses"]> = {
  "/v1/lookup": ["domain"],
  "/v2/lookup": ["domain", "context"],
  "/v2/audit": ["domain", "context"],
  "/v2/registry": [],
  "/v2/changes": ["domain"],
  "/.well-known/policypeek-jwks.json": [],
};

/** The request behind the "Try it" form. Unknown endpoints fall back to v1 lookup. */
export function buildTesterRequest(api: string, endpoint: string, domain: string, context: string): TesterRequest {
  const path = Object.hasOwn(USES, endpoint) ? endpoint : "/v1/lookup";
  const uses = USES[path]!;
  const url = new URL(path, api);
  const d = domain.trim().toLowerCase();
  if (path === "/v2/audit") {
    return { method: "POST", url: url.href, body: JSON.stringify({ domains: [d], context, preset: "startup-default" }), uses };
  }
  if (uses.includes("domain") && d) url.searchParams.set("domain", d);
  if (uses.includes("context")) url.searchParams.set("context", context);
  return { method: "GET", url: url.href, body: null, uses };
}
