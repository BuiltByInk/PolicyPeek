import type { APIRoute, GetStaticPaths } from "astro";
import toolsData from "../../../../data/tools.json";
import { changesForDomain } from "../../../policyChanges";
import { jsonFeed } from "../../../changeFeed";
import type { Tool } from "../../../types";

export const getStaticPaths = (() =>
  (toolsData as Tool[]).map(({ name, domain }) => ({ params: { domain }, props: { tool: { name, domain } } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(jsonFeed(changesForDomain(props.tool.domain), props.tool), { headers: { "content-type": "application/json; charset=utf-8" } });
