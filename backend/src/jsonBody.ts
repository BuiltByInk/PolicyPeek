import { readBodyLimited } from "./check";

/** Room for the largest customer request: 75 domains, or a 2,000-character webhook address. */
export const MAX_JSON_BODY_BYTES = 32_768;

/**
 * The request's JSON object, or the error response to return. Reading stops at the
 * cap: request.json() would buffer whatever is sent, and one Worker instance shares
 * its 128 MB of memory between everyone it is serving.
 */
export async function readJsonBody<T extends object>(request: Request, maxBytes = MAX_JSON_BODY_BYTES): Promise<T | Response> {
  const text = await readBodyLimited(request, maxBytes);
  if (text === null) return Response.json({ error: "payload_too_large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  return body as T;
}
