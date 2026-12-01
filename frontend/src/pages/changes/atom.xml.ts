import type { APIRoute } from "astro";
import { loadChanges } from "../../policyChanges";
import { atomBody } from "../../changeFeed";

export const GET: APIRoute = () =>
  new Response(atomBody(loadChanges()), { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
