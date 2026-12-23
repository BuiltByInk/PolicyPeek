import { handleLookup } from "./lookup";
import { resolveTier, requireAdminToken, requireAdminBasic } from "./auth";
import { CHALLENGE_FORM_PATH, handleChallengeApi, handleChallengeForm } from "./challengeLog";
import { handleCheck } from "./check";
import { handleListPending, handleApprove, handleReject, handleDemote } from "./admin";
import { handleAlertTest, alertHeldReviewQueue } from "./heldAlert";
import { checkStuckPending, runDueRechecks } from "./cron";
import { purgeOldAnonymousChecks } from "./rateLimit";
import { withCors, corsPreflightResponse } from "./cors";
import { withSecurityHeaders } from "./securityHeaders";
import { handleMonetizationRoute } from "./monetizationRoutes";

export type CronJob = "due-rechecks" | "purge-ips" | "stuck-check";

// Keep in step with `crons` in wrangler.toml.
export function cronJobFor(cron: string): CronJob | null {
  if (cron === "0 4 * * *") return "due-rechecks";
  if (cron === "30 3 * * *") return "purge-ips";
  if (cron === "*/15 * * * *") return "stuck-check";
  return null;
}

export interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
  ADMIN_TOKEN?: string;
  // Optional: Cloudflare Email Sending binding, pinned to elliotink@pm.me.
  // Used for held-check, digest, stuck-pending and overdue-recheck alerts. See alert.ts.
  ALERT_EMAIL?: SendEmail;
  // Optional, read-only use: policypeek-outreach D1, so held alerts can show
  // clarification-email status. Only SELECTs are issued (heldDetail.ts).
  OUTREACH_DB?: D1Database;
  // Optional monetization / auth / Stripe bindings (CT-09).
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_STARTER_MONTHLY?: string;
  STRIPE_PRICE_STARTER_ANNUAL?: string;
  STRIPE_PRICE_PRO_MONTHLY?: string;
  STRIPE_PRICE_PRO_ANNUAL?: string;
  RESEND_API_KEY?: string;
  APP_ORIGIN?: string;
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

    const monetizationResp = await handleMonetizationRoute(request, env, url);
    if (monetizationResp) return monetizationResp;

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

    // Fixed test message only: the body is ignored, and D1 is not touched.
    if (url.pathname === "/v1/admin/alerts/test" && request.method === "POST") {
      if (!(await requireAdminToken(request, env))) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
      return handleAlertTest(env);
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
        // The digest is a separate waitUntil so a recheck hang cannot block it.
        ctx.waitUntil(runDueRechecks(env));
        ctx.waitUntil(alertHeldReviewQueue(env));
        return;
      case "purge-ips":
        ctx.waitUntil(purgeOldAnonymousChecks(env));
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
