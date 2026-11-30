import type { APIRoute } from "astro";
import { datasetJson, datasetRows } from "../../openDataset";

export const GET: APIRoute = () =>
  new Response(JSON.stringify(datasetJson(datasetRows()), null, 2) + "\n", { headers: { "content-type": "application/json; charset=utf-8" } });
