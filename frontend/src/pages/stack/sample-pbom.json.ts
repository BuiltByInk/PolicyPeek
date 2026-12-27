import type { APIRoute } from "astro";
import { evaluateContext } from "../../../../packages/core/src/index.ts";
import { PLAN_RECORDS } from "../../planData";
import { buildSamplePbom, SAMPLE_PLAN } from "../../lib/samplePbom";

// Made at build time from the catalog in the repo. Nothing is fetched.
export const GET: APIRoute = async () =>
  Response.json(
    await buildSamplePbom({
      snapshot_date: PLAN_RECORDS.map((r) => (r.last_checked_at ?? "").slice(0, 10)).sort().at(-1) || null,
      contexts: { [SAMPLE_PLAN]: PLAN_RECORDS.map((r) => evaluateContext(r, SAMPLE_PLAN)) },
    }),
  );
