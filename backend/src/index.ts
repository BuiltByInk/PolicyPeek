import { handleLookup } from "./lookup";
import { resolveTier, requireAdminToken, requireAdminBasic } from "./auth";
import { CHALLENGE_FORM_PATH, handleChallengeApi, handleChallengeForm } from "./challengeLog";
import { handleCheck } from "./check";
import { handleListPending, handleApprove, handleReject, handleDemote } from "./admin";
import { handleAlertTest, alertHeldReviewQueue } from "./heldAlert";
import { checkStuckPending, runDueRechecks } from "./cron";
import { purgeOldAnonymousChecks } from "./rateLimit";
import {
  withCors,
  corsPreflightResponse,
  withAuthedCors,
  authedCorsPreflightResponse,
  isAllowedAuthedMutationOrigin,
} from "./cors";
import { withSecurityHeaders } from "./securityHeaders";
import { routeV2 } from "./v2/routes";
import { handleUnknownDemand, pruneUnknownDemand } from "./v2/unknownDemand";
import {
  handleGetMe,
  handleLogout,
  handleRequestMagicLink,
  handleVerifyMagicLink,
} from "./customerAuth";
import {
  handleCreateCheckoutSession,
  handleCreatePortalSession,
  handleStripeWebhook,
} from "./billing";
import { handleCreateApiKey, handleListApiKeys, handleRevokeApiKey } from "./apiKeys";
import {
  handleAddWatchlistItem,
  handleCreateWatchlist,
  handleListWatchlists,
  handleRemoveWatchlistItem,
  handleTestWebhook,
  handleUpdateWatchlist,
} from "./watchlist";
import {
  dispatchWatchlistChangeAlerts,
  sendMonthlyAllClearAttestations,
} from "./watchlistAlerts";

export type CronJob = "due-rechecks" | "purge-ips" | "stuck-check" | "monthly-attestations";

// Keep in step with `crons` in wrangler.toml.
export function cronJobFor(cron: string): CronJob | null {
  if (cron === "0 4 * * *") return "due-rechecks";
  if (cron === "30 3 * * *") return "purge-ips";
  if (cron === "*/15 * * * *") return "stuck-check";
  if (cron === "0 8 1 * *") return "monthly-attestations";
  return null;
}

export interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
  ADMIN_TOKEN?: string;
  // Optional: Cloudflare Email Sending binding, pinned to elliot@getpolicypeek.com.
  // Used for held-check, digest, stuck-pending and overdue-recheck alerts. See alert.ts.
  ALERT_EMAIL?: SendEmail;
  // Optional, read-only use: policypeek-outreach D1, so held alerts can show
  // clarification-email status. Only SELECTs are issued (heldDetail.ts).
  OUTREACH_DB?: D1Database;
  // Optional: Customer magic-link email delivery (Resend) & Stripe billing.
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  APP_BASE_URL?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_STARTER_MONTHLY?: string;
  STRIPE_PRICE_STARTER_ANNUAL?: string;
  STRIPE_PRICE_PRO_MONTHLY?: string;
  STRIPE_PRICE_PRO_ANNUAL?: string;
  // Optional, read-only use: policypeek-watcher D1. /v2/changes reads its
  // published-changes view and nothing else (v2/changesV2.ts).
  WATCHER_DB?: D1Database;
  // Optional: AI-PBOM signing (v2/attestation.ts). The private JWK is a secret.
  // Without all three, signing answers 503 and the JWKS is empty.
  PBOM_SIGNING_PRIVATE_JWK?: string;
  PBOM_SIGNING_KID?: string;
  PBOM_SIGNING_PUBLIC_JWKS?: string;
  // Optional: per-client limits for /v2 (clientRateLimit.ts). Without them, no limit applies.
  RL_V2_LOOKUP?: RateLimit;
  RL_V2_AUDIT?: RateLimit;
  RL_V2_SIGN?: RateLimit;
  // Shared with workers/mcp-server, so its users are counted by their own IP (internalClient.ts).
  INTERNAL_MCP_SECRET?: string;
  // Optional: the Slack app's signing secret (v2/slackCommand.ts). Without it the command answers 503.
  SLACK_SIGNING_SECRET?: string;
}


async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health") {
      return Response.json({ ok: true, service: "policypeek-backend" });
    }

    if (url.pathname === "/robots.txt" && request.method === "GET") {
      return new Response("User-agent: *\nDisallow: /\n", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if ((url.pathname === "/v1/lookup" || url.pathname === "/v1/check") && request.method === "OPTIONS") {
      return corsPreflightResponse();
    }

    if (url.pathname === "/v1/lookup" && request.method === "GET") {
      const tier = await resolveTier(request, env);
      return withCors(await handleLookup(request, env, tier));
    }

    if (url.pathname === "/v1/check" && request.method === "POST") {
      return withCors(await handleCheck(request, env, ctx));
    }

    const v2 = await routeV2(request, env, ctx, url.pathname);
    if (v2) return v2;

    // Authenticated customer routes: magic-link auth, Stripe checkout/portal,
    // paid AI stack watchlists, and Pro customers' API keys. Origin-restricted CORS (no wildcard).
    const isAuthedCorsPath =
      url.pathname.startsWith("/v1/auth/") ||
      url.pathname === "/v1/billing/checkout" ||
      url.pathname === "/v1/billing/portal" ||
      url.pathname === "/v1/account/api-keys" ||
      url.pathname.startsWith("/v1/account/api-keys/") ||
      url.pathname === "/v1/watchlist" ||
      url.pathname.startsWith("/v1/watchlist/");

    if (isAuthedCorsPath && request.method === "OPTIONS") {
      return authedCorsPreflightResponse(request);
    }

    if (
      isAuthedCorsPath &&
      (request.method === "POST" || request.method === "PUT" || request.method === "DELETE") &&
      !isAllowedAuthedMutationOrigin(request)
    ) {
      return withAuthedCors(request, Response.json({ error: "forbidden_origin" }, { status: 403 }));
    }

    if (url.pathname === "/v1/auth/magic-link" && request.method === "POST") {
      return withAuthedCors(request, await handleRequestMagicLink(request, env));
    }
    if (url.pathname === "/v1/auth/verify" && request.method === "POST") {
      return withAuthedCors(request, await handleVerifyMagicLink(request, env));
    }
    if (url.pathname === "/v1/auth/me" && request.method === "GET") {
      return withAuthedCors(request, await handleGetMe(request, env));
    }
    if (url.pathname === "/v1/auth/logout" && request.method === "POST") {
      return withAuthedCors(request, await handleLogout(request, env));
    }

    if (url.pathname === "/v1/billing/checkout" && request.method === "POST") {
      return withAuthedCors(request, await handleCreateCheckoutSession(request, env));
    }
    if (url.pathname === "/v1/billing/portal" && request.method === "POST") {
      return withAuthedCors(request, await handleCreatePortalSession(request, env));
    }
    // Stripe webhook is server-to-server only (no CORS headers).
    if (url.pathname === "/v1/billing/webhook" && request.method === "POST") {
      return handleStripeWebhook(request, env);
    }

    if (url.pathname === "/v1/account/api-keys" && request.method === "GET") {
      return withAuthedCors(request, await handleListApiKeys(request, env));
    }
    if (url.pathname === "/v1/account/api-keys" && request.method === "POST") {
      return withAuthedCors(request, await handleCreateApiKey(request, env));
    }
    const apiKeyMatch = url.pathname.match(/^\/v1\/account\/api-keys\/(\d{1,15})$/);
    if (apiKeyMatch && request.method === "DELETE") {
      return withAuthedCors(request, await handleRevokeApiKey(request, env, Number(apiKeyMatch[1])));
    }

    if (url.pathname === "/v1/watchlist" && request.method === "GET") {
      return withAuthedCors(request, await handleListWatchlists(request, env));
    }
    if (url.pathname === "/v1/watchlist" && request.method === "POST") {
      return withAuthedCors(request, await handleCreateWatchlist(request, env));
    }
    const watchlistUpdateMatch = url.pathname.match(/^\/v1\/watchlist\/(\d+)$/);
    if (watchlistUpdateMatch && request.method === "PUT") {
      return withAuthedCors(request, await handleUpdateWatchlist(request, env, Number(watchlistUpdateMatch[1])));
    }
    const watchlistTestMatch = url.pathname.match(/^\/v1\/watchlist\/(\d+)\/test-webhook$/);
    if (watchlistTestMatch && request.method === "POST") {
      return withAuthedCors(request, await handleTestWebhook(request, env, Number(watchlistTestMatch[1])));
    }
    const watchlistAddItemMatch = url.pathname.match(/^\/v1\/watchlist\/(\d+)\/items$/);
    if (watchlistAddItemMatch && request.method === "POST") {
      return withAuthedCors(request, await handleAddWatchlistItem(request, env, Number(watchlistAddItemMatch[1])));
    }
    const watchlistRemoveItemMatch = url.pathname.match(/^\/v1\/watchlist\/(\d+)\/items\/([^/]+)$/);
    if (watchlistRemoveItemMatch && request.method === "DELETE") {
      return withAuthedCors(
        request,
        await handleRemoveWatchlistItem(request, env, Number(watchlistRemoveItemMatch[1]), watchlistRemoveItemMatch[2]),
      );
    }

    // Challenge log (2 Dec 2026): private, admin-only, filled in by Elliot alone.
    if (url.pathname === CHALLENGE_FORM_PATH) {
      if (!(await requireAdminBasic(request, env))) {
        return new Response("Admin login required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="PolicyPeek admin", charset="UTF-8"', "Cache-Control": "no-store" } });
      }
      return handleChallengeForm(request, env);
    }
    if (url.pathname === "/v1/admin/challenge-log" || url.pathname.startsWith("/v1/admin/challenge-log/")) {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      return handleChallengeApi(request, env, url.pathname);
    }

    const demoteMatch = url.pathname.match(/^\/v1\/admin\/tools\/(\d+)\/demote$/);
    if (demoteMatch && request.method === "POST") {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      return handleDemote(request, env, Number(demoteMatch[1]));
    }

    // Domains people ask /v2 about that the catalog doesn't have, for weekly triage.
    if (url.pathname === "/v1/admin/unknown-demand" && request.method === "GET") {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      return handleUnknownDemand(request, env);
    }

    // Fixed test message only: the body is ignored, and D1 is not touched.
    if (url.pathname === "/v1/admin/alerts/test" && request.method === "POST") {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      return handleAlertTest(env);
    }

    // On-demand paid watchlist alert / monthly attestation dispatch (admin-only).
    if (url.pathname === "/v1/admin/watchlist-alerts/run" && request.method === "POST") {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      let kind = "changes";
      try {
        const body = (await request.json()) as { kind?: unknown };
        if (body.kind === "monthly") kind = "monthly";
      } catch {
        // Default to change alerts if body is empty.
      }
      if (kind === "monthly") {
        return Response.json({ ok: true, result: await sendMonthlyAllClearAttestations(env) });
      }
      return Response.json({ ok: true, result: await dispatchWatchlistChangeAlerts(env) });
    }

    const adminMatch = url.pathname.match(/^\/v1\/admin\/pending(?:\/(\d+)(?:\/(approve|reject))?)?$/);
    if (adminMatch) {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      const [, idStr, action] = adminMatch;

      if (!idStr && request.method === "GET") {
        return handleListPending(env);
      }
      if (idStr && action === "approve" && request.method === "POST") {
        return handleApprove(env, Number(idStr));
      }
      if (idStr && action === "reject" && request.method === "POST") {
        return handleReject(env, Number(idStr));
      }
    }

    return Response.json({ error: "not_found" }, { status: 404 });
  }

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return withSecurityHeaders(await route(request, env, ctx), new URL(request.url).pathname);
  },
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    switch (cronJobFor(controller.cron)) {
      case "due-rechecks":
        // Reuses the existing 04:00 UTC daily trigger (outside 07:00–09:30).
        // Each task is a separate waitUntil so one failure cannot block another.
        ctx.waitUntil(runDueRechecks(env));
        ctx.waitUntil(alertHeldReviewQueue(env));
        ctx.waitUntil(dispatchWatchlistChangeAlerts(env));
        return;
      case "monthly-attestations":
        ctx.waitUntil(sendMonthlyAllClearAttestations(env));
        return;
      case "purge-ips":
        ctx.waitUntil(purgeOldAnonymousChecks(env));
        ctx.waitUntil(pruneUnknownDemand(env));
        return;
      case "stuck-check":
        ctx.waitUntil(checkStuckPending(env));
        return;
      default:
        // A cron string that matches nothing here (a typo in wrangler.toml)
        // must be loud, not silently fall through to some other job.
        console.warn(`[cron] unrecognised cron schedule "${controller.cron}" -- no job ran`);
    }
  },
} satisfies ExportedHandler<Env>;
