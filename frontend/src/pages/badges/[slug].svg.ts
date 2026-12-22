import type { APIRoute, GetStaticPaths } from "astro";
import toolsData from "../../../data/tools.json";
import type { Tool } from "../../types";
import { buildVendorBadgeSvg, isBadgeEligible } from "../../vendorBadge";

export const getStaticPaths: GetStaticPaths = () => {
  const tools = (toolsData as Tool[]).filter(isBadgeEligible);
  return tools.map((tool) => ({
    params: { slug: tool.domain },
    props: { tool },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const { tool } = props as { tool: Tool };
  const svg = buildVendorBadgeSvg(tool);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
