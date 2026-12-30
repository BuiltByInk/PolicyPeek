import { evaluateContext } from "../../../packages/core/src/evaluate.ts";
import type { TierFeatureState, ToolRecordV2, UsageContext } from "../../../packages/core/src/types.ts";
import { timingSafeEqual } from "../auth";
import { readBodyLimited } from "../check";
import { isRateLimited } from "../clientRateLimit";
import { aliasTarget } from "../domainAliases";
import type { Env } from "../index";
import { verdictLabel } from "../verdictLabels";
import { signWebhookBody } from "../webhooks";
import { loadTools, normalizeHost } from "./tierFactsDb";

// POST /v2/slack/command: the /policypeek slash command. Read-only: it only SELECTs,
// calls nothing outside, and stores nothing about who asked or what they asked.

export const SLACK_COMMAND_PATH = "/v2/slack/command";
export const MAX_SLACK_BODY_BYTES = 16_384;
export const MAX_SLACK_AGE_SECONDS = 300;

const SITE = "https://getpolicypeek.com";
const NOT_CHECKED = "Plan not checked separately";
const MAX_NAME_CHARS = 80;
const MAX_QUOTE_CHARS = 400;
// Counted after escaping. A Block Kit field holds 2,000 characters. A longer link is left out, never cut.
const MAX_URL_CHARS = 1_000;

const PLANS: Readonly<Record<string, UsageContext>> = {
  free: "consumer_free",
  paid: "paid_personal",
  business: "business_team",
  api: "api_sdk",
};
const PLAN_LABEL: Record<UsageContext, string> = {
  consumer_free: "Consumer / free",
  paid_personal: "Paid personal",
  business_team: "Business / team",
  api_sdk: "API / SDK",
};
const FACT_LABEL: Record<TierFeatureState, string> = {
  yes: "Yes",
  no: "No",
  enterprise_only: "Enterprise plans only",
  not_applicable: "Not applicable",
  unclear: "Unclear",
};

// --- Signature --------------------------------------------------------------

/** Slack's `X-Slack-Request-Timestamp`, or null if it is missing, malformed or over five minutes from now. */
function freshTimestamp(request: Request, now: number): string | null {
  const ts = request.headers.get("X-Slack-Request-Timestamp") ?? "";
  if (!/^\d{1,12}$/.test(ts)) return null;
  return Math.abs(now / 1000 - Number(ts)) <= MAX_SLACK_AGE_SECONDS ? ts : null;
}

/** Slack signs `v0:<timestamp>:<raw body>` with HMAC-SHA256. */
export async function slackSignature(timestamp: string, body: string, secret: string): Promise<string> {
  return (await signWebhookBody(`v0:${timestamp}:${body}`, secret)).replace(/^sha256=/, "v0=");
}

// --- Text -------------------------------------------------------------------

/** The three characters Slack treats as markup. Without them no text can form a link or a mention. */
export function escapeMrkdwn(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** One line of text, without invisible or bidi characters, cut to length and then escaped. */
function safe(value: string, max: number): string {
  const chars = [...value.replace(/[\p{C}\s]+/gu, " ").trim()];
  return escapeMrkdwn(chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : chars.join(""));
}

/** A tool's name without the characters that make bold, strikethrough, code or an emoji such as `:white_check_mark:`. */
const plainName = (name: string) => safe(name.replace(/[*~`]/g, " ").replace(/:(?=[\w+-]+:)/g, " "), MAX_NAME_CHARS);

/** `<url>` or `<url|label>`, or null when it isn't a plain web address. `label` must be fixed text. */
function link(raw: string | null | undefined, label?: string): string | null {
  let url: URL;
  try {
    url = new URL(raw ?? "");
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(url.protocol)) return null;
  // https://openai.com@evil.example goes to evil.example.
  if (url.username || url.password) return null;
  // Slack ends the address at the first |.
  const href = escapeMrkdwn(url.href.replace(/\|/g, "%7C"));
  if (href.length > MAX_URL_CHARS) return null;
  return `<${href}${label ? `|${label}` : ""}>`;
}

// --- Command ----------------------------------------------------------------

type Command =
  | { kind: "help" }
  | { kind: "error"; message: string }
  | { kind: "lookup"; host: string; context: UsageContext; share: boolean };

/** Slack can send a typed link as `<https://openai.com|openai.com>`. */
const unwrapLink = (token: string) => /^<([^|>]+)(?:\|[^>]*)?>$/.exec(token)?.[1] ?? token;

export function parseCommand(text: string): Command {
  const [first, ...rest] = text.trim().split(/\s+/);
  if (!first || first.toLowerCase() === "help") return { kind: "help" };
  const host = normalizeHost(unwrapLink(first));
  if (!host) return { kind: "error", message: `\`${safe(first, 60).replace(/`/g, "'")}\` isn't a domain. Try one like \`openai.com\`.` };

  let context: UsageContext | null = null;
  let share = false;
  for (const token of rest) {
    const word = token.toLowerCase();
    if (word === "share") {
      share = true;
    } else if (Object.hasOwn(PLANS, word) && context === null) {
      context = PLANS[word];
    } else {
      // Refused, not ignored: a misspelled plan must not show another plan's verdict.
      return { kind: "error", message: `I didn't understand \`${safe(token, 60).replace(/`/g, "'")}\`. Pick one plan: \`free\`, \`paid\`, \`business\` or \`api\`.` };
    }
  }
  return { kind: "lookup", host, context: context ?? "consumer_free", share };
}

// --- Replies ----------------------------------------------------------------

// verbatim: Slack leaves plain text alone, so a name such as "Character.ai" or
// "@channel" can't turn into a link or a mention.
const mrkdwn = (text: string) => ({ type: "mrkdwn", text, verbatim: true });
const section = (text: string) => ({ type: "section", text: mrkdwn(text) });

interface SlackMessage {
  response_type: "ephemeral" | "in_channel";
  /** Shown in notifications and read by screen readers. */
  text: string;
  blocks: object[];
}

const note = (text: string): SlackMessage => ({ response_type: "ephemeral", text, blocks: [section(text)] });

const USAGE = [
  "`/policypeek openai.com` checks the free consumer plan",
  "`/policypeek claude.com api` checks one plan: `free`, `paid`, `business` or `api`",
  "`/policypeek openai.com business share` posts the answer to the channel",
].join("\n");

const helpMessage = () => note(`*PolicyPeek* shows what an AI tool's published policy says about training on your data.\n${USAGE}`);

/** The card for one tool. The verdict is always evaluateContext()'s, never decided here. */
export function toolCard(tool: ToolRecordV2, host: string, context: UsageContext, share: boolean): SlackMessage {
  const asked = evaluateContext(tool, context);
  // These two are about the whole vendor, so no plan changes them.
  const wholeVendor = asked.effective_status === "shared_domain_unverified" || asked.effective_status === "not_ai_tool";
  const unchecked = !wholeVendor && !asked.tier_verified;
  // For an unchecked plan evaluateContext() falls back to consumer facts. They are shown
  // only as the free plan's, never under the name of the plan that was asked about.
  const shown = unchecked ? evaluateContext(tool, "consumer_free") : asked;

  const name = plainName(tool.name) || escapeMrkdwn(tool.domain);
  const verdict = unchecked ? NOT_CHECKED : verdictLabel(asked.effective_status);
  const plan = PLAN_LABEL[context];
  const fact = (value: string, url?: string | null) => {
    if (unchecked) return "Not checked separately";
    const more = link(url, "details");
    return more ? `${value} (${more})` : value;
  };

  const domain = escapeMrkdwn(tool.domain);
  const title = [`*${name}* (${domain})`];
  if (host !== tool.domain) title.push(`${escapeMrkdwn(host)} is covered by the ${domain} entry.`);

  const blocks: object[] = [
    section(title.join("\n")),
    {
      type: "section",
      fields: [
        `*Plan*\n${plan}`,
        `*Verdict*\n${verdict}`,
        `*Trains by default*\n${fact(FACT_LABEL[asked.trains_by_default])}`,
        `*Opt-out*\n${fact(FACT_LABEL[asked.opt_out_available], asked.opt_out_available === "yes" ? asked.opt_out_url : null)}`,
        `*DPA*\n${fact(asked.dpa_available === "unclear" ? "Not on file" : FACT_LABEL[asked.dpa_available], asked.dpa_url)}`,
      ].map(mrkdwn),
    },
  ];

  if (unchecked) {
    blocks.push(section(`For reference, the free plan's verdict is: ${verdictLabel(shown.effective_status)}. The ${plan} terms may differ.`));
  } else if (asked.effective_status === "shared_domain_unverified") {
    blocks.push(section("This policy covers many of the company's products, so it can't be tied to this one."));
  }

  const facts = tool.tier_facts[shown.context] ?? tool.policy_facts;
  const evidence = wholeVendor ? undefined : facts?.evidence?.trains_by_default;
  if (evidence?.quote) blocks.push(section(`>"${safe(evidence.quote, MAX_QUOTE_CHARS)}"`));

  const source = link(evidence?.url?.[0]) ?? (wholeVendor ? null : link(facts?.source_url)) ?? link(shown.source_urls[0]);
  const checked = /^\d{4}-\d{2}-\d{2}/.exec(shown.last_verified_at ?? "")?.[0] ?? "date not on file";
  blocks.push(
    section(
      [
        `*${unchecked ? "Free plan source" : "Source"}:* ${source ?? "Not on file"}`,
        `*Last checked:* ${checked}`,
        `*Full dossier:* ${link(`${SITE}/tools/${encodeURIComponent(tool.domain)}/`)}`,
      ].join("\n"),
    ),
    {
      type: "context",
      elements: [
        mrkdwn(`Want automatic alerts in this channel when vendors change terms? <${SITE}/pricing/|getpolicypeek.com/pricing>`),
        mrkdwn("Based on what vendors publish. Not legal advice."),
      ],
    },
  );
  return { response_type: share ? "in_channel" : "ephemeral", text: `${name}, ${plan}: ${verdict}`, blocks };
}

async function answer(env: Env, text: string): Promise<SlackMessage> {
  const command = parseCommand(text);
  if (command.kind === "help") return helpMessage();
  if (command.kind === "error") return note(`${command.message}\n${USAGE}`);

  const { host, context, share } = command;
  // As in /v2/lookup: an entry for the host itself or a parent wins over an alias.
  const alias = aliasTarget(host);
  const tools = await loadTools(env, alias ? [host, alias] : [host]);
  const tool = tools.get(host) ?? (alias ? tools.get(alias) : undefined);
  if (!tool) return note(`*${escapeMrkdwn(host)}* isn't in the PolicyPeek catalog yet, so there's no verdict. You can submit it at <${SITE}/tools/#submit|getpolicypeek.com/tools>.`);
  return toolCard(tool, host, context, share);
}

// Slack shows the user a bare "failed" for anything but a 200, so once a request is
// known to be Slack's, every outcome is a 200 with a message.
const reply = (message: SlackMessage) => Response.json(message, { headers: { "Cache-Control": "no-store" } });
const refuse = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function handleSlackCommand(request: Request, env: Env): Promise<Response> {
  const secret = env.SLACK_SIGNING_SECRET;
  if (!secret) return refuse(503, "slack_not_configured");

  const signature = request.headers.get("X-Slack-Signature");
  const timestamp = freshTimestamp(request, Date.now());
  if (!signature || !timestamp) return refuse(401, "invalid_signature");
  const body = await readBodyLimited(request, MAX_SLACK_BODY_BYTES);
  if (body === null) return refuse(413, "payload_too_large");
  if (!(await timingSafeEqual(signature, await slackSignature(timestamp, body, secret)))) return refuse(401, "invalid_signature");

  const form = new URLSearchParams(body);
  // Counted per workspace. Every workspace's requests come from Slack's own addresses, so
  // counting by IP would let one busy team block the others. The signature vouches for team_id.
  if (await isRateLimited(env.RL_V2_LOOKUP, `slack:${form.get("team_id") || "unknown"}`)) {
    return reply(note("Your workspace has sent a lot of lookups. Try again in a minute."));
  }

  try {
    return reply(await answer(env, form.get("text") ?? ""));
  } catch {
    console.error("[slack] lookup failed");
    return reply(note("PolicyPeek couldn't look that up just now. Try again in a minute."));
  }
}
