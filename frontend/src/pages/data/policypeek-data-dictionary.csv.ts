import type { APIRoute } from "astro";
import { dictionaryCsv } from "../../openDataset";

export const GET: APIRoute = () =>
  new Response(dictionaryCsv(), { headers: { "content-type": "text/csv; charset=utf-8" } });
