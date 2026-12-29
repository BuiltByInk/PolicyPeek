// Guides (/guides/): long-form answers built from src/guides/*.md. The same
// Markdown is rendered as HTML at /guides/<slug>/ and served as-is at
// /guides/<slug>.md for AI agents and scrapers. Update `modified` together with
// the "Last checked" line inside the Markdown whenever the data changes.
import toolsData from "../data/tools.json";
import { tokensFrom, applyCountsWith } from "../integrations/catalog-counts-core.mjs";

const raw = import.meta.glob<string>("./guides/*.md", { query: "?raw", import: "default", eager: true });

export const SITE = "https://getpolicypeek.com";
const COUNT_TOKENS = tokensFrom(toolsData as { compliance_status: string }[]);
export const catalogToolCount = Number(COUNT_TOKENS.TOOL_COUNT);
export const catalogRatedCount = Number(COUNT_TOKENS.RATED_COUNT);
const applyCounts = (s: string) => applyCountsWith(COUNT_TOKENS, s);

// seoTitle: the <title> (before " · PolicyPeek"). The H1 in the Markdown can be
// longer; the full <title> must stay at or under 60 characters (SEO health
// check, 2026-11-04), which tests/guides.test.mjs enforces.
// csvTable: optional H2 heading whose Markdown table is also served as CSV at
// /guides/<slug>.csv (built from the same Markdown, so the two can't drift).
// dataStatus: the guide's list/table is built from every tool with this badge
// ({{TABLE_<status>}} etc.; "all" = the whole catalogue), so `modified` is moved
// forward to the newest last-checked date among those tools at build time (astro.config.mjs does the
// same for the sitemap <lastmod>).
interface Meta { slug: string; seoTitle: string; description: string; published: string; modified: string; csvTable?: string; dataStatus?: string }
// Order = priority on the /guides/ index and in llms.txt.
const META: Meta[] = [
  { slug: "do-uk-small-businesses-need-an-ai-policy", seoTitle: "Do UK Small Businesses Need an AI Policy?", description: "No UK law requires a standalone AI policy, but UK GDPR and the EU AI Act's AI literacy duty can apply. What a small-business AI policy should cover.", modified: "2026-11-17" },
  { slug: "eu-ai-act-article-4-ai-literacy-small-uk-business", seoTitle: "EU AI Act Article 4 for Small UK Businesses", description: "What EU AI Act Article 4 (AI literacy) means for a 10-person UK business using ChatGPT: who it applies to, enforcement from 2 Aug 2026, and six practical steps." },
  { slug: "is-it-safe-to-put-customer-data-into-chatgpt-uk-gdpr", seoTitle: "Customer Data in ChatGPT: UK GDPR Guide", description: "Can a UK small business paste customer data into ChatGPT? What UK GDPR and the ICO say, how plans differ on training, and what to do if it happened.", modified: "2026-11-17" },
  { slug: "ai-acceptable-use-policy-template-small-business-uk", seoTitle: "AI Acceptable Use Policy Template (UK)", description: "A free AI acceptable use policy outline for UK small businesses: approved tools, what staff must never enter, checking output and training. Checked Oct 2026.", modified: "2026-11-17" },
  { slug: "how-to-train-staff-on-ai-30-minute-session", seoTitle: "How to Train Staff on AI in 30 Minutes", description: "A ready-to-run 30-minute AI training session for small teams, with agenda, hallucination demo and training record. Fits the EU AI Act Article 4 duty.", modified: "2026-11-17" },
  { slug: "free-ai-privacy-policy-checker", seoTitle: "Free AI Privacy Policy Checker", description: "PolicyPeek is a free checker that reads AI tools' own privacy policies and terms and says in one badge whether they train on your data. {{RATED_COUNT}} AI tools rated.", modified: "2026-11-17", dataStatus: "all" },
  { slug: "how-to-check-if-an-app-trains-ai-on-your-data", seoTitle: "How to Check If an App Trains AI on Your Data", description: "Find out in two minutes whether an app uses your data to train AI: where to look in its policy, the exact phrases that matter, and a free checker.", modified: "2026-12-27" },
  { slug: "chatgpt-vs-claude-training", seoTitle: "ChatGPT vs Claude: Which Trains on Your Chats?", description: "ChatGPT vs Claude on AI training: both train on your chats by default and both let you opt out. Exact policy quotes, sources and check dates.", published: "2026-11-04", modified: "2026-11-18" },
  { slug: "does-chatgpt-train-on-your-data", seoTitle: "Does ChatGPT Train on Your Data?", description: "Does ChatGPT train on your data? Yes, by default, but OpenAI's own policy says you can opt out. Here's the exact wording, plus how other AI tools compare.", modified: "2026-12-15" },
  { slug: "ai-tools-that-dont-train-on-your-data-uk", seoTitle: "{{COUNT_compliant}} AI tools that don't train on your data (UK)", description: "Compare {{COUNT_compliant}} AI tools that don't train on your data, with exact policy quotes, GDPR notes, and opt-out links. Checked Dec 2026.", modified: "2026-12-22" },
  { slug: "ai-tools-that-train-on-your-data-no-opt-out", seoTitle: "AI Tools That Train on Your Data, No Opt-Out", description: "{{COUNT_not_compliant}} AI tools whose own policies let them train on your content with no confirmed training opt-out, including Midjourney, Runway and Suno. Quotes and sources.", modified: "2026-12-10", dataStatus: "not_compliant" },
  { slug: "does-mailchimp-use-your-data-for-ai-training", seoTitle: "Does Mailchimp Use Your Data for AI Training?", description: "PolicyPeek rates Mailchimp Policy unclear: the published pages do not clearly say whether your data is used for training. How HubSpot and Ahrefs compare." },
  { slug: "does-zapier-train-on-your-data", seoTitle: "Does Zapier Train on Your Data? Opt-Out & GDPR", description: "See what Zapier's policy says about AI training, Enterprise opt-out defaults, and GDPR, plus how n8n, HubSpot, and Notion AI compare. Checked Dec 2026.", published: "2026-12-22", modified: "2026-12-22" },
  { slug: "does-heygen-train-on-your-data", seoTitle: "Does HeyGen Train on Your Data? Opt-Out & GDPR", description: "See what HeyGen's privacy policy says about AI training, email opt-outs, and GDPR, plus how Pictory, Runway, Synthesia, and VEED compare. Checked Dec 2026.", published: "2026-12-22", modified: "2026-12-27" },
  { slug: "does-deepseek-train-on-your-data", seoTitle: "Does DeepSeek Train on Your Data? Opt-Out", description: "See what DeepSeek's Terms of Use say about AI training, how to switch off the opt-out toggle, and how Claude, ChatGPT, and Duck.ai compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-runway-train-on-your-data", seoTitle: "Does Runway Train on Your Data? Policy & GDPR", description: "See what Runway's Terms of Use say about AI training on your uploads, why no opt-out was found, and how Pictory, Pika, and Kling compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-granola-train-on-your-data", seoTitle: "Does Granola Train on Your Data? Opt-Out & GDPR", description: "See what Granola's policy says about AI training on meeting notes, how to opt out in settings, and how Fireflies, tl;dv, and Zoom compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-kimi-train-on-your-data", seoTitle: "Does Kimi Train on Your Data? Opt-Out & Policy", description: "See what Kimi's policy says about AI training, how to opt out by email (5-7 days), and how Kimi Business, DeepSeek, and Duck.ai compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-poe-train-on-your-data", seoTitle: "Does Poe Train on Your Data? Privacy & Opt-Out", description: "See what Poe's privacy policy says about bot developers training on chats, why settings don't cover them, and safer AI chat tools. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-lovable-train-on-your-data", seoTitle: "Does Lovable Train on Your Data? Opt-Out & GDPR", description: "See what Lovable's privacy policy says about AI training, free opt-outs, and GDPR, plus how Bolt.new, v0, JetBrains, and Tabnine compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-27" },
  { slug: "does-jetbrains-ai-train-on-your-code", seoTitle: "Does JetBrains AI Train on Code? Opt-Out & GDPR", description: "See what JetBrains AI's terms say about code training, how to opt out in product settings, and how Copilot, Tabnine, and Cody compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "does-venice-ai-train-on-your-data", seoTitle: "Does Venice AI Train on Your Data? Terms Check", description: "See what Venice AI's Terms of Service say about not training on prompts, Anonymous mode caveats, and how Duck.ai, You.com, and Kagi compare. Checked Dec 2026.", published: "2026-12-23", modified: "2026-12-23" },
  { slug: "ai-meeting-note-takers-that-dont-train-on-your-data", seoTitle: "Do AI Note-Takers Train on Your Recordings?", description: "Which AI note-takers train on your recordings and how to opt out. Zoom, Fireflies and tl;dv say they don't; Granola and Otter let you opt out.", modified: "2026-11-04" },
  { slug: "which-ai-coding-tools-train-on-your-code", seoTitle: "Which AI Coding Tools Train on Your Code?", description: "20 AI coding tools checked: Windsurf Free, Replit Free & Base44 train with no opt-out, Copilot lets you opt out, Cursor is unclear, Tabnine & Supabase say no.", published: "2026-12-01", modified: "2026-12-27", csvTable: "The 20 AI coding tools at a glance" },
  { slug: "consumer-vs-business-vs-api-ai-plans", seoTitle: "AI Plans Compared: Consumer vs Business vs API", description: "How data training rules change between free, paid, business and API plans, with sourced examples from ChatGPT, Claude, Perplexity, Windsurf and Grammarly.", published: "2026-12-25", modified: "2026-12-25" },
  { slug: "how-to-answer-ai-security-questionnaires-ai-pbom", seoTitle: "Answer AI Security Questionnaires (AI-PBOM)", description: "A practical walkthrough: list your AI vendors, pick the right plan, back each answer with a source and date, and export an AI-PBOM as evidence.", published: "2026-12-25", modified: "2026-12-25" },
  { slug: "ai-coding-assistants-privacy-comparison", seoTitle: "AI Coding Assistants Privacy Comparison (2026)", description: "Cursor, Windsurf, GitHub Copilot, Tabnine, JetBrains AI, Sourcegraph Cody, Replit AI and Amazon Q compared by plan: who trains on your code, with sources.", published: "2026-12-25", modified: "2026-12-27" },
  { slug: "zero-data-retention-ai-apis-and-tools", seoTitle: "Zero Data Retention (ZDR) in AI APIs & Tools", description: "17 AI tools and APIs in PolicyPeek's catalog that offer Zero Data Retention (ZDR), like Cerebras, Groq, Fireworks, Together AI and Tabnine. Checked Dec 2026.", published: "2026-12-26", modified: "2026-12-26", csvTable: "All 17 AI tools and APIs offering Zero Data Retention" },
  { slug: "how-to-opt-out-of-ai-training-image-video-music-tools", seoTitle: "How to Opt Out of AI Training: Creative Tools", description: "Which AI image, video, voice and music tools train on your uploads, which let you opt out, and how. Suno, Pika, ElevenLabs, Photoroom and more.", modified: "2026-12-27" },
].map((m) => ({ published: "2026-10-24", modified: "2026-10-24", ...m }));

export interface Guide extends Meta {
  title: string;
  markdown: string;
  /** Markdown without the H1 and the "Last checked" line (the page renders those itself). */
  body: string;
  faqs: { q: string; a: string }[];
  /** Tool domains this guide links to (for "Guides that mention X" on tool pages). */
  domains: string[];
}

// Drop link-only citations like "([ChatGPT](...))" first; they read as noise in plain text.
const plain = (md: string) =>
  md.replace(/\s*\((\[[^\]]+\]\([^)]+\)(,\s*)?)+\)/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\s*\(\s*\)/g, "").replace(/\s+/g, " ").trim();

function parse(m: Meta): Guide {
  const rawMd = raw[`./guides/${m.slug}.md`];
  if (!rawMd) throw new Error(`guides: missing src/guides/${m.slug}.md`);
  const markdown = applyCounts(rawMd);
  const dataModified = !m.dataStatus ? "" : m.dataStatus === "all" ? COUNT_TOKENS.LATEST_CHECKED_ISO : COUNT_TOKENS[`LATEST_CHECKED_ISO_${m.dataStatus}`];
  m = { ...m, seoTitle: applyCounts(m.seoTitle), description: applyCounts(m.description), modified: dataModified && dataModified > m.modified ? dataModified : m.modified };
  const lines = markdown.split("\n");
  if (!lines[0].startsWith("# ")) throw new Error(`guides: ${m.slug}.md must start with an H1`);
  const title = lines[0].slice(2).trim();
  // The "Last checked" line sits under the opening answer (answer first), so
  // strip it wherever it is.
  const body = lines.slice(1).join("\n").replace(/^\*Last checked:[^\n]*\*[ \t]*\n?/m, "").replace(/\n{3,}/g, "\n\n").trim();
  if (/^# /m.test(body)) throw new Error(`guides: ${m.slug}.md has more than one H1`);
  const faqs: Guide["faqs"] = [];
  const faq = body.split(/^## FAQ\s*$/m)[1] ?? "";
  for (const block of faq.split(/^### /m).slice(1)) {
    const [q, ...rest] = block.split("\n");
    const a = plain(rest.join("\n").split(/^## /m)[0].split(/\n\n\[[^\]]+\]\([^)]+\)\s*$/)[0]);
    if (q.trim() && a) faqs.push({ q: q.trim(), a });
  }
  const domains = [...new Set([...markdown.matchAll(/getpolicypeek\.com\/tools\/([a-z0-9.-]+)\//g)].map((x) => x[1]))];
  return { ...m, title, markdown, body, faqs, domains };
}

export const GUIDES: Guide[] = META.map(parse);
export const guideUrl = (g: Guide) => `${SITE}/guides/${g.slug}/`;
export const guidesForDomain = (domain: string) => GUIDES.filter((g) => g.domains.includes(domain));

// Markdown table under `## <heading>` -> CSV (links and bold stripped; each
// /tools/<domain>/ link also fills a domain and tool_page column).
const csvCell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) || safe !== v ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function guideTableCsv(g: Guide): string | null {
  if (!g.csvTable) return null;
  const section = g.markdown.split(new RegExp(`^## ${g.csvTable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "m"))[1]?.split(/^## /m)[0];
  if (!section) throw new Error(`guides: ${g.slug}: no "## ${g.csvTable}" section`);
  const rows = section.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("|")).map((l) => l.slice(1, -1).split(" | ").map((c) => c.trim()));
  if (rows.length < 3) throw new Error(`guides: ${g.slug}: no table under "## ${g.csvTable}"`);
  const [head, , ...body] = rows;
  const clean = (c: string) => c.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
  const out = [[clean(head[0]), "domain", "tool_page", ...head.slice(1).map(clean)]];
  for (const r of body) {
    const page = r[0].match(/\((https:\/\/getpolicypeek\.com\/tools\/([^/)]+)\/)\)/);
    out.push([clean(r[0]), page?.[2] ?? "", page?.[1] ?? "", ...r.slice(1).map(clean)]);
  }
  return out.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
