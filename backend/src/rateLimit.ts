import type { Env } from "./index";

// "1 new check per day" per the ICP/monetization decision -- per UTC
// calendar day now, not a rolling 24h window (see schema.sql's
// anonymous_check_log comment for why that changed). Customers' Pro keys have
// their own cap (CUSTOMER_DAILY_CHECK_CAP below). Only keys added by hand
// (Elliot's scripts) have none. The free cap of exactly 1 is structural here (one row per (ip, day) is physically
// all the PRIMARY KEY allows), not a count compared against a configurable
// number -- there's no constant to name.

interface ReserveResult {
  reserved: boolean;
  // The UTC day the slot was reserved under, so a later release removes that
  // row even if midnight passed in between.
  bucket?: string;
  /** The client_ip value of the reserved row, to give the slot back with. */
  slot?: string;
  resetsAt?: string;
  // Why a reservation was refused: this caller already used today's slot, or
  // the whole service has hit its daily ceiling. The two need different
  // messages -- the second isn't the caller's fault.
  reason?: "already_used" | "global_cap";
}

// Global daily ceiling on free-tier checks across all callers (2026-09-19,
// Elliot's ruling: option A in DECISIONS_NEEDED.md). Each check is one paid
// LLM call, and the per-client cap alone can't bound spend against someone
// with many IPv4 addresses. Far above real usage today; raise it when real
// traffic needs it. Customers' checks have their own cap and don't count here.
// Approximate on purpose: concurrent requests can overshoot it by a few.
export const GLOBAL_DAILY_CHECK_CAP = 200;

export function isOverGlobalCap(todayCount: number, cap: number = GLOBAL_DAILY_CHECK_CAP): boolean {
  return todayCount > cap;
}

// Pure so it's unit-testable without a D1 mock -- matches the rest of this
// codebase's pattern (DB calls in lookup.ts/check.ts aren't unit tested
// either, only their pure helpers are).
export function todayBucket(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10); // 'YYYY-MM-DD', UTC
}

export function nextDayResetAt(now: Date = new Date()): string {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0)
  ).toISOString();
}

// Atomically attempts to reserve today's single free-tier check slot for
// this IP -- this call IS the rate limit, there's no separate "is it under
// the cap" read before it. A prior version read a count first and recorded
// separately; concurrent requests could all read "under the cap" before any
// of them had recorded one, bypassing it entirely (confirmed 2/2, 5/5,
// 10/10 concurrent requests all getting through in testing -- see
// DECISIONS_NEEDED.md, 2026-09-06). The (client_ip, day_bucket) PRIMARY KEY
// makes the INSERT itself the atomic decision: D1/SQLite serializes writes
// to one database internally, so of any number of concurrent INSERTs for
// the same (ip, day), exactly one can succeed.
//
// Call this BEFORE doing any costly work (the SSRF-safe fetch + LLM
// extraction), so an anonymous caller who's already at the cap fails fast.
// If the request goes on to fail validation for an unrelated reason (bad
// domain, blocked URL, fetch failure), call releaseDailySlot to give the
// slot back -- see check.ts's handleCheck for the full reserve/release flow.
export async function tryReserveDailySlot(env: Env, clientIp: string): Promise<ReserveResult> {
  const bucket = todayBucket();
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO anonymous_check_log (client_ip, day_bucket) VALUES (?, ?)"
  )
    .bind(clientIp, bucket)
    .run();

  if (result.meta.changes === 0) {
    return { reserved: false, resetsAt: nextDayResetAt(), reason: "already_used" };
  }

  // Reserve first, then count, so concurrent requests can only overshoot the
  // ceiling slightly rather than all reading "under" before any reserved.
  // The count includes the slot just taken, hence > and not >=.
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM anonymous_check_log WHERE day_bucket = ? AND client_ip NOT GLOB 'customer:*'")
    .bind(bucket)
    .first<{ n: number }>();
  if (isOverGlobalCap(row?.n ?? 0)) {
    // Give the slot back: the caller didn't do anything wrong, so being
    // turned away by the global ceiling must not burn their own daily check.
    await releaseDailySlot(env, clientIp, bucket);
    return { reserved: false, resetsAt: nextDayResetAt(), reason: "global_cap" };
  }
  return { reserved: true, bucket, slot: clientIp };
}

/** New checks a day for one Pro account, over all its keys (Elliot's ruling, 26 Dec 2026). Each one is a paid model call. */
export const CUSTOMER_DAILY_CHECK_CAP = 100;

/**
 * Reserves one of an account's checks for today. Rows share the free tier's table, so they
 * are deleted by the same daily purge. They hold "customer:<account id>:<random>" where a
 * free check has an IP address, which can never look like that (normalizeIpForRateLimit).
 * The count is part of the INSERT, so parallel requests can't pass the cap.
 */
export async function tryReserveCustomerSlot(env: Env, customerId: number): Promise<ReserveResult> {
  const bucket = todayBucket();
  const slot = `customer:${customerId}:${crypto.randomUUID()}`;
  // ";" is the character after ":", so the range is exactly this account's rows.
  const result = await env.DB.prepare(
    `INSERT INTO anonymous_check_log (client_ip, day_bucket)
     SELECT ?1, ?2
      WHERE (SELECT COUNT(*) FROM anonymous_check_log WHERE client_ip >= ?3 AND client_ip < ?4 AND day_bucket = ?2) < ?5`
  )
    .bind(slot, bucket, `customer:${customerId}:`, `customer:${customerId};`, CUSTOMER_DAILY_CHECK_CAP)
    .run();
  return result.meta.changes === 1
    ? { reserved: true, bucket, slot }
    : { reserved: false, resetsAt: nextDayResetAt(), reason: "already_used" };
}

// Compensating action for a reservation that turned out not to correspond
// to a genuinely-queued check (the request failed validation or the fetch
// afterward) -- preserves the original "a validation failure shouldn't burn
// the caller's one daily slot" rule from before this was made atomic.
export async function releaseDailySlot(env: Env, clientIp: string, bucket: string = todayBucket()): Promise<void> {
  await env.DB.prepare("DELETE FROM anonymous_check_log WHERE client_ip = ? AND day_bucket = ?")
    .bind(clientIp, bucket)
    .run();
}

// Retention for anonymous_check_log (2026-09-19, Elliot's OK). The daily cap
// only ever needs today's rows, but each row holds a client IP (or an IPv6
// /64), which is personal data -- keeping it forever would be exactly what
// PolicyPeek tells people other tools shouldn't do. Run daily from the cron
// (see index.ts): drops every day before today's UTC bucket, so nothing older
// than one UTC day survives, and today's cap keeps working.
export async function purgeOldAnonymousChecks(env: Env, now: Date = new Date()): Promise<number> {
  const result = await env.DB.prepare("DELETE FROM anonymous_check_log WHERE day_bucket < ?")
    .bind(todayBucket(now))
    .run();
  const deleted = result.meta.changes ?? 0;
  console.warn(`[cron] purged ${deleted} anonymous_check_log row(s) from before ${todayBucket(now)}`);
  return deleted;
}
