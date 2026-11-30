import type { APIRoute } from "astro";
import { loadChanges } from "../../policyChanges";
import { rssBody } from "../../changeFeed";

export const GET: APIRoute = () =>
  new Response(rssBody(loadChanges()), { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
