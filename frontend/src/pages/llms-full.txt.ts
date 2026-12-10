import type { APIRoute } from "astro";
import { GUIDES, SITE } from "../guides";
import { summary } from "./llms.txt";
import { COMPARISONS, compareUrl, comparisonMarkdown } from "../comparisons";

// llms.txt plus the full Markdown of every guide and comparison, for agents that want it in one fetch.
// Comparisons drop their front matter (the Source line carries the URL).
export const GET: APIRoute = () =>
  new Response(
    summary() + "\n" + GUIDES.map((g) => `---\nSource: ${SITE}/guides/${g.slug}/\n\n${g.markdown.trim()}\n`).join("\n")
      + "\n" + COMPARISONS.map((c) => `---\nSource: ${compareUrl(c)}\n\n${comparisonMarkdown(c).replace(/^---\n[\s\S]*?\n---\n\n/, "").trim()}\n`).join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
