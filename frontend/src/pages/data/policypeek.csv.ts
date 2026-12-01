import type { APIRoute } from "astro";
import { datasetCsv, datasetRows } from "../../openDataset";

export const GET: APIRoute = () =>
  new Response(datasetCsv(datasetRows()), { headers: { "content-type": "text/csv; charset=utf-8" } });
