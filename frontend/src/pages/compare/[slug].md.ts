import type { APIRoute } from "astro";
import { COMPARISONS, comparisonMarkdown } from "../../comparisons";

export function getStaticPaths() {
  return COMPARISONS.map((c) => ({ params: { slug: c.slug }, props: { markdown: comparisonMarkdown(c) } }));
}

// Clean Markdown twin of each comparison page, built from the same data object
// as the HTML (page-markdown.mjs skips pages that already have a .md file).
export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown as string, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
