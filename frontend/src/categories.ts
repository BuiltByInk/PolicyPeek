// Product-type classification of existing catalog tools. Used only to group
// cards onto category hub pages and to pick related links. It adds no new
// policy claims: every badge and sentence on a hub is taken from tools.json.
import type { Tool } from "./types";

export interface Category {
  slug: string;
  name: string;
  title: string;
  /** Optional shorter <title> so the layout suffix still fits in 60 characters. */
  pageTitle?: string;
  description: string;
  domains: string[];
}

export const CATEGORIES: Category[] = [
  {
    slug: "chat",
    name: "AI chat tools",
    title: "AI chat tools: which train on your data?",
    description: "PolicyPeek badges for AI chat tools in the catalog, sourced from each tool's own published policy.",
    domains: ["openai.com", "claude.com", "google.com", "microsoft.com", "poe.com", "you.com", "perplexity.ai", "deepseek.com", "kimi.com", "duckduckgo.com", "kagi.com", "mistral.ai", "venice.ai", "cohere.com", "dust.tt", "minimax.io"],
  },
  {
    slug: "coding",
    name: "AI coding tools",
    title: "AI coding tools: which train on your data?",
    description: "PolicyPeek badges for AI coding tools in the catalog, sourced from each tool's own published policy.",
    domains: ["github.com", "cursor.com", "sourcegraph.com", "amazon.com", "tabnine.com", "windsurf.com", "replit.com", "jetbrains.com", "bolt.new", "lovable.dev", "v0.app", "base44.com", "abacus.ai", "supabase.com", "retool.com", "augmentcode.com", "coderabbit.ai", "cognition.ai", "continue.dev", "qodo.ai", "graphite.com", "greptile.com"],
  },
  {
    slug: "developer",
    name: "AI developer platforms",
    title: "AI developer platforms: which train on your data?",
    pageTitle: "Developer platforms: which train on data?",
    description: "PolicyPeek badges for AI model, agent, hosting, data, security and monitoring platforms in the catalog, sourced from each vendor's own policy.",
    domains: ["arize.com", "braintrust.dev", "browserbase.com", "cerebras.ai", "databricks.com", "datadoghq.com", "e2b.dev", "exa.ai", "fal.ai", "firecrawl.dev", "fireworks.ai", "groq.com", "helicone.ai", "huggingface.co", "langchain.com", "langfuse.com", "modal.com", "openrouter.ai", "pinecone.io", "portkey.ai", "posthog.com", "replicate.com", "sentry.io", "snowflake.com", "tavily.com", "together.ai", "vercel.com", "voyageai.com", "wandb.ai", "apify.com", "auth0.com", "clerk.com", "cloudflare.com", "composio.dev", "fly.io", "litellm.ai", "llamaindex.ai", "milvus.io", "neon.com", "netlify.com", "qdrant.tech", "railway.com", "render.com", "stackblitz.com", "turso.tech", "unstructured.io", "upstash.com", "weaviate.io", "anyscale.com", "baseten.co", "crewai.com", "deepinfra.com", "dify.ai", "getzep.com", "gitbook.com", "lambda.com", "lepton.ai", "lmstudio.ai", "mastra.ai", "mem0.ai", "mintlify.com", "novita.ai", "ollama.com", "runpod.io", "airbyte.com", "algolia.com", "alteryx.com", "circleci.com", "cockroachlabs.com", "coder.com", "crowdstrike.com", "getdbt.com", "elastic.co", "gitlab.com", "grafana.com", "hex.tech", "honeycomb.io", "launchdarkly.com", "linearb.io", "mongodb.com", "newrelic.com", "okta.com", "pagerduty.com", "palantir.com", "patronus.ai", "planetscale.com", "postman.com", "qlik.com", "readme.com", "sanity.io", "sendgrid.com", "snyk.io", "sonarsource.com", "statsig.com", "tableau.com", "tailscale.com", "temporal.io", "thoughtspot.com", "twilio.com", "veracode.com", "wiz.io"],
  },
  {
    slug: "writing",
    name: "AI writing tools",
    title: "AI writing tools: which train on your data?",
    description: "PolicyPeek badges for AI writing, notes and translation tools in the catalog, sourced from each tool's own published policy.",
    domains: ["grammarly.com", "jasper.ai", "copy.ai", "writesonic.com", "notion.com", "frase.io", "deepl.com", "wordtune.com", "tealhq.com", "coda.io", "craft.do", "languagetool.org", "obsidian.md", "quillbot.com"],
  },
  {
    slug: "image",
    name: "AI image tools",
    title: "AI image tools: which train on your data?",
    description: "PolicyPeek badges for AI image tools in the catalog, sourced from each tool's own published policy.",
    domains: ["midjourney.com", "ideogram.ai", "photoroom.com", "remove.bg", "meshy.ai", "stability.ai", "figma.com", "canva.com", "recraft.ai", "bfl.ai", "krea.ai", "civitai.com", "freepik.com", "magnific.ai"],
  },
  {
    slug: "video",
    name: "AI video tools",
    title: "AI video tools: which train on your data?",
    description: "PolicyPeek badges for AI video tools in the catalog, sourced from each tool's own published policy.",
    domains: ["runway.com", "pika.art", "kling.ai", "invideo.io", "lumalabs.ai", "pictory.ai", "heygen.com", "veed.io", "descript.com", "synthesia.io", "loom.com", "d-id.com", "hailuoai.video", "hedra.com", "kapwing.com", "opus.pro", "submagic.co"],
  },
  {
    slug: "voice",
    name: "AI voice and audio tools",
    title: "AI voice and audio tools: which train on your data?",
    pageTitle: "Voice tools: which train on your data?",
    description: "PolicyPeek badges for AI voice and audio tools in the catalog, sourced from each tool's own published policy.",
    domains: ["elevenlabs.io", "suno.com", "moises.ai", "rev.com", "assemblyai.com", "cartesia.ai", "deepgram.com", "retellai.com", "vapi.ai", "murf.ai", "speechify.com"],
  },
  {
    slug: "meeting-notes",
    name: "AI meeting note tools",
    title: "AI meeting note tools: which train on your data?",
    pageTitle: "Meeting note tools: which train on your data?",
    description: "PolicyPeek badges for AI meeting-note tools in the catalog, sourced from each tool's own published policy.",
    domains: ["granola.ai", "otter.ai", "fireflies.ai", "tldv.io", "zoom.com", "read.ai", "fathom.video", "krisp.ai", "notta.ai"],
  },
  {
    slug: "automation",
    name: "AI automation tools",
    title: "AI automation tools: which train on your data?",
    description: "PolicyPeek badges for automation tools in the catalog, sourced from each tool's own published policy.",
    domains: ["zapier.com", "n8n.io", "raycast.com", "make.com"],
  },
  {
    slug: "marketing",
    name: "AI marketing tools",
    title: "AI marketing tools: which train on your data?",
    description: "PolicyPeek badges for marketing, analytics, website and form tools in the catalog, sourced from each tool's own published policy.",
    domains: ["ahrefs.com", "semrush.com", "buffer.com", "mailchimp.com", "framer.com", "webflow.com", "typeform.com", "amplitude.com", "braze.com", "klaviyo.com", "mixpanel.com", "segment.com", "contentsquare.com", "fullstory.com", "optimizely.com", "pendo.io", "qualified.com"],
  },
  {
    slug: "business",
    name: "AI business tools",
    title: "AI business and support tools: which train on your data?",
    pageTitle: "Business tools: which train on your data?",
    description: "PolicyPeek badges for workplace, HR, finance, legal, security and sales tools in the catalog, sourced from each tool's own published policy.",
    domains: ["hubspot.com", "intercom.com", "zendesk.com", "freshdesk.com", "monday.com", "slack.com", "miro.com", "apollo.io", "harvey.ai", "asana.com", "spellbook.com", "airtable.com", "atlassian.com", "box.com", "clay.com", "clickup.com", "docusign.com", "dropbox.com", "glean.com", "gong.io", "hebbia.com", "linear.app", "beautiful.ai", "calendly.com", "front.com", "gamma.app", "helpscout.com", "lucid.co", "pipedrive.com", "reclaim.ai", "smartsheet.com", "superhuman.com", "usemotion.com", "aircall.io", "ashbyhq.com", "bamboohr.com", "brex.com", "deel.com", "freshworks.com", "greenhouse.io", "intuit.com", "ironcladapp.com", "outreach.io", "pandadoc.com", "ramp.com", "rippling.com", "salesloft.com", "workday.com", "xero.com", "zoho.com", "zoominfo.com", "1password.com", "dovetail.com", "highspot.com", "productboard.com", "secureframe.com", "vanta.com"],
  },
];

const byDomain = new Map<string, Category>();
for (const c of CATEGORIES) for (const d of c.domains) byDomain.set(d, c);

export function categoryFor(domain: string): Category | undefined {
  return byDomain.get(domain);
}

export function toolsInCategory(category: Category, tools: Tool[]): Tool[] {
  const set = new Set(category.domains);
  return tools.filter((t) => set.has(t.domain) && t.compliance_status !== "not_ai_tool");
}

/** 3–5 related cards, same category first, then others if the category is small. Never this tool, never noindex pages. */
export function relatedTools(tool: Tool, all: Tool[], count = 5): Tool[] {
  const cat = categoryFor(tool.domain);
  const others = all.filter((t) => t.domain !== tool.domain && t.compliance_status !== "not_ai_tool");
  const byName = (a: Tool, b: Tool) => a.name.localeCompare(b.name);
  const rotate = (list: Tool[]) => {
    const i = list.findIndex((t) => t.name.localeCompare(tool.name) > 0);
    return i <= 0 ? list : [...list.slice(i), ...list.slice(0, i)];
  };
  const same = rotate(others.filter((t) => cat && categoryFor(t.domain)?.slug === cat.slug).sort(byName));
  const rest = rotate(others.filter((t) => !cat || categoryFor(t.domain)?.slug !== cat.slug).sort(byName));
  return [...same, ...rest].slice(0, count);
}
