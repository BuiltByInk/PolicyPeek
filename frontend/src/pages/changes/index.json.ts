import type { APIRoute } from "astro";
import { loadChanges } from "../../policyChanges";
import { jsonFeed } from "../../changeFeed";

export const GET: APIRoute = () =>
  new Response(jsonFeed(loadChanges()), { headers: { "content-type": "application/json; charset=utf-8" } });
