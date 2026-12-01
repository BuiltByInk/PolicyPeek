import type { APIRoute } from "astro";
import { GUIDES, guideTableCsv } from "../../guides";

// Guides with a `csvTable` in src/guides.ts also serve that table as CSV at
// /guides/<slug>.csv, built from the same Markdown as the HTML page.
export function getStaticPaths() {
  return GUIDES.filter((g) => g.csvTable).map((g) => ({ params: { slug: g.slug }, props: { csv: guideTableCsv(g) } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.csv as string, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
