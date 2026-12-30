import type { APIRoute } from "astro";
import { VERTICALS } from "../../data/verticals";
import { verticalMarkdown } from "./_vertical";

export function getStaticPaths() {
  return VERTICALS.map((v) => ({ params: { slug: v.slug }, props: { markdown: verticalMarkdown(v) } }));
}

// Markdown twin built from the same data as the page (page-markdown.mjs skips
// pages that already have one, and it can't convert tables).
export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown as string, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
