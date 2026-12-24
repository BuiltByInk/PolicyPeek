/** The bindings count over 60 seconds and don't say when a window ends, so this is the longest wait. */
export const RETRY_AFTER_SECONDS = 60;

/**
 * True when this client is over the limit of a Workers Rate Limiting binding.
 * `clientIp` comes from getClientIp or getTrustedClientIp, never straight from a header.
 * Without the binding (tests, or a deploy that leaves it out) nothing is limited.
 * If the limiter itself fails, the request goes through: it guards against abuse,
 * and an outage there must not take the public API down.
 */
export async function isRateLimited(limiter: RateLimit | undefined, clientIp: string): Promise<boolean> {
  if (!limiter) return false;
  try {
    return !(await limiter.limit({ key: clientIp })).success;
  } catch {
    // Never log the key: it is an IP address.
    console.warn("[rate-limit] limiter unavailable, request allowed");
    return false;
  }
}
