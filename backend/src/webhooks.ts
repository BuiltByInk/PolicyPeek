// Watchlist webhooks (25 Dec 2026): which addresses are accepted, what each service
// is sent, and how it is sent. A watchlist has one webhook. Wording always comes from
// verdictLabels.ts, and changelog notes are never included.
import { SsrfBlockedError, assertPublicHttpsUrl, safePost } from "./ssrf";
import { cleanText } from "./textUtil";
import { verdictLabel } from "./verdictLabels";

export const WEBHOOK_TYPES = ["slack", "teams", "discord", "generic"] as const;
export type WebhookType = (typeof WEBHOOK_TYPES)[number];

export const WEBHOOK_NAMES: Record<WebhookType, string> = {
  slack: "Slack",
  teams: "Microsoft Teams",
  discord: "Discord",
  generic: "Webhook",
};

const WEBHOOK_TIMEOUT_MS = 5_000;
const MAX_URL_CHARS = 2_000;
const MAX_LISTED_CHANGES = 10;
export const TIMED_OUT = "timed out";

// --- Addresses ------------------------------------------------------------

const SLACK_WEBHOOK_PATH_RE = /^\/services\/[A-Za-z0-9_-]{8,}\/[A-Za-z0-9_-]{8,}\/[A-Za-z0-9_-]{16,}$/;
const DISCORD_PATH_RE = /^\/api\/(?:v\d{1,2}\/)?webhooks\/\d{15,22}\/[A-Za-z0-9_-]{40,120}$/;
const DISCORD_HOSTS = new Set(["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"]);
// Teams "Workflows" addresses, current and older. The Office 365 connector addresses
// (webhook.office.com) are left out: Microsoft retired them in May 2026.
const TEAMS_ADDRESSES: { hostEnd: string; path: RegExp }[] = [
  {
    hostEnd: ".environment.api.powerplatform.com",
    path: /^\/powerautomate\/automations\/direct\/(?:[\w-]+\/){0,3}workflows\/[\w-]+\/triggers\/[\w-]+\/paths\/invoke$/,
  },
  { hostEnd: ".logic.azure.com", path: /^\/workflows\/[\w-]+\/triggers\/[\w-]+\/paths\/invoke$/ },
];

function parseHttps(raw: unknown, maxChars = MAX_URL_CHARS): URL | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > maxChars) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || url.port !== "" || url.username || url.password || url.hash) return null;
    return url.href.length <= maxChars ? url : null;
  } catch {
    return null;
  }
}

export function validateSlackWebhookUrl(raw: unknown): string | null {
  const url = parseHttps(raw, 500);
  if (!url || url.hostname !== "hooks.slack.com" || url.search) return null;
  return SLACK_WEBHOOK_PATH_RE.test(url.pathname) ? url.href : null;
}

function validateTeamsWebhookUrl(raw: unknown): string | null {
  const url = parseHttps(raw);
  if (!url || !url.searchParams.get("sig")) return null;
  return TEAMS_ADDRESSES.some((a) => url.hostname.endsWith(a.hostEnd) && a.path.test(url.pathname)) ? url.href : null;
}

function validateDiscordWebhookUrl(raw: unknown): string | null {
  const url = parseHttps(raw);
  if (!url || !DISCORD_HOSTS.has(url.hostname) || url.search || !DISCORD_PATH_RE.test(url.pathname)) return null;
  // The other hosts can redirect here, and redirects are never followed.
  url.hostname = "discord.com";
  return url.href;
}

function validateGenericWebhookUrl(raw: unknown): string | null {
  const url = parseHttps(raw);
  if (!url) return null;
  // Names that only exist on a private network: "intranet", "db.internal", "nas.local".
  const host = url.hostname.replace(/\.+$/, "");
  if (!host.startsWith("[") && (!host.includes(".") || /\.(?:internal|local|localhost|lan|home\.arpa)$/.test(host))) return null;
  return url.href;
}

/** The address in its stored form, or null. For `generic` this is only the shape: the host is checked by isPublicWebhookUrl and again on every send. */
export function validateWebhookUrl(type: WebhookType, raw: unknown): string | null {
  switch (type) {
    case "slack": return validateSlackWebhookUrl(raw);
    case "teams": return validateTeamsWebhookUrl(raw);
    case "discord": return validateDiscordWebhookUrl(raw);
    case "generic": return validateGenericWebhookUrl(raw);
  }
}

/** False when the host is, or resolves to, a private, loopback, link-local or metadata address, or can't be looked up. */
export async function isPublicWebhookUrl(url: string): Promise<boolean> {
  try {
    await assertPublicHttpsUrl(url);
    return true;
  } catch {
    return false;
  }
}

export interface WebhookColumns {
  slack_webhook_url: string | null;
  webhook_type: string | null;
  webhook_url: string | null;
  webhook_secret: string | null;
}

export interface WebhookTarget {
  type: WebhookType;
  url: string;
  secret: string | null;
}

/** The watchlist's webhook, checked again, or null. Rows from before webhook_type existed have only slack_webhook_url. */
export function webhookTarget(row: WebhookColumns): WebhookTarget | null {
  const type = WEBHOOK_TYPES.find((t) => t === row.webhook_type) ?? "slack";
  const url = validateWebhookUrl(type, type === "slack" ? row.slack_webhook_url : row.webhook_url);
  return url ? { type, url, secret: type === "generic" ? row.webhook_secret : null } : null;
}

// --- Messages -------------------------------------------------------------

export interface VerdictChange {
  tool_name: string;
  domain: string;
  old_status: string;
  new_status: string;
  changed_at: string;
}

export interface MonitoredTool {
  tool_name: string | null;
  domain: string;
  compliance_status: string | null;
  last_checked_at: string | null;
  source_url: string | null;
}

interface MessageBase {
  /** The same for every attempt to deliver this message, so a receiver can drop repeats. */
  id: string;
  /** The subject line the email uses. */
  subject: string;
  watchlist: { id: number; name: string };
  baseUrl: string;
}

export type WebhookMessage =
  | (MessageBase & { event: "verdict_changed"; change: VerdictChange; last_checked_at: string | null; source_url: string | null })
  | (MessageBase & { event: "monthly_summary"; month: string; checked: number; tools: MonitoredTool[]; changes: VerdictChange[] })
  | (MessageBase & { event: "test" });

export const TEST_SUBJECT = "[PolicyPeek] Test alert: your webhook works";
const TEST_TEXT = "This is a test. Real alerts arrive here when a monitored tool's published verdict changes, plus a summary on the 1st of each month.";

const toolUrl = (m: MessageBase, domain: string) => `${m.baseUrl}/tools/${encodeURIComponent(domain)}/`;
const changesUrl = (m: MessageBase) => `${m.baseUrl}/changes/`;
const clip = (text: string, max: number) => cleanText(text, max, { ellipsis: true }) ?? "";

/** The first published source in a tools.source_urls JSON array. */
export function firstSourceUrl(sourceUrls: string | null): string | null {
  try {
    const parsed: unknown = JSON.parse(sourceUrls ?? "[]");
    const first: unknown = Array.isArray(parsed) ? parsed[0] : null;
    return typeof first === "string" && /^https?:\/\//.test(first) ? first : null;
  } catch {
    return null;
  }
}

function slackPayload(m: WebhookMessage) {
  switch (m.event) {
    case "verdict_changed": return { text: `*${m.subject}*\nWatchlist: ${m.watchlist.name}\n${toolUrl(m, m.change.domain)}` };
    case "monthly_summary": return { text: `*${m.subject}*\nMonitored tools: ${m.tools.length}\n${changesUrl(m)}` };
    case "test": return { text: `*${m.subject}*\nWatchlist: ${m.watchlist.name}\n${TEST_TEXT}` };
  }
}

/** What the Teams card and the Discord embed both show. */
interface Card {
  title: string;
  text: string | null;
  facts: [string, string][];
  lines: string[];
  link: { title: string; url: string };
}

function card(m: WebhookMessage): Card {
  const watchlist: [string, string] = ["Watchlist", clip(m.watchlist.name, 120)];
  if (m.event === "verdict_changed") {
    const c = m.change;
    return {
      title: `${clip(c.tool_name, 120)}: published verdict changed`,
      text: null,
      facts: [
        ["Tool", `${clip(c.tool_name, 120)} (${c.domain})`],
        ["Previous verdict", verdictLabel(c.old_status)],
        ["New verdict", verdictLabel(c.new_status)],
        ["Recorded", c.changed_at.slice(0, 10)],
        ["Last checked", m.last_checked_at?.slice(0, 10) ?? "No check on record"],
        watchlist,
      ],
      lines: [],
      link: { title: "Open tool report", url: toolUrl(m, c.domain) },
    };
  }
  if (m.event === "monthly_summary") {
    const lines = m.changes.slice(0, MAX_LISTED_CHANGES).map((c) =>
      clip(`${c.tool_name} (${c.domain}): from "${verdictLabel(c.old_status)}" to "${verdictLabel(c.new_status)}" (${c.changed_at.slice(0, 10)})`, 300));
    if (m.changes.length > MAX_LISTED_CHANGES) lines.push(`and ${m.changes.length - MAX_LISTED_CHANGES} more`);
    return {
      title: `Monthly Verdict-Change Summary (${m.month})`,
      text: m.changes.length === 0 ? "No verdict changes were recorded for your monitored tools." : null,
      facts: [
        watchlist,
        ["Monitored tools", String(m.tools.length)],
        [`Checked since ${m.month}-01`, `${m.checked} of ${m.tools.length}`],
        ["Recorded verdict changes", String(m.changes.length)],
      ],
      lines,
      link: { title: "Open change history", url: changesUrl(m) },
    };
  }
  return { title: "Test alert: your webhook works", text: TEST_TEXT, facts: [watchlist], lines: [], link: { title: "Open your watchlist", url: `${m.baseUrl}/watchlist/` } };
}

const FOOTER = "PolicyPeek. Informational, not legal advice.";

function teamsPayload(m: WebhookMessage) {
  const c = card(m);
  const block = (text: string, style: object = {}) => ({ type: "TextBlock", text, wrap: true, ...style });
  return {
    type: "message",
    attachments: [
      {
        contentType: "application/vnd.microsoft.card.adaptive",
        contentUrl: null,
        content: {
          $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
          type: "AdaptiveCard",
          version: "1.4",
          body: [
            block(c.title, { size: "Medium", weight: "Bolder" }),
            ...(c.text ? [block(c.text)] : []),
            { type: "FactSet", facts: c.facts.map(([title, value]) => ({ title, value })) },
            ...c.lines.map((l) => block(l)),
            block(FOOTER, { size: "Small", isSubtle: true }),
          ],
          actions: [{ type: "Action.OpenUrl", title: c.link.title, url: c.link.url }],
        },
      },
    ],
  };
}

function discordPayload(m: WebhookMessage) {
  const c = card(m);
  const description = [c.text, ...c.lines.map((l) => `• ${l}`)].filter(Boolean).join("\n");
  return {
    username: "PolicyPeek",
    // Text in a watchlist name must never ping anyone.
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: c.title,
        url: c.link.url,
        ...(description ? { description } : {}),
        fields: c.facts.map(([name, value]) => ({ name, value })),
        footer: { text: FOOTER },
      },
    ],
  };
}

function genericPayload(m: WebhookMessage, sentAt: string) {
  const base = { version: 1, event: m.event, id: m.id, sent_at: sentAt, watchlist: m.watchlist };
  const changeFields = (c: VerdictChange) => ({
    tool_name: c.tool_name,
    domain: c.domain,
    verdict: verdictLabel(c.new_status),
    status_code: c.new_status,
    previous_verdict: verdictLabel(c.old_status),
    previous_status_code: c.old_status,
    changed_at: c.changed_at,
  });
  switch (m.event) {
    case "verdict_changed":
      return {
        ...base,
        data: { ...changeFields(m.change), last_checked_at: m.last_checked_at, source_url: m.source_url, report_url: toolUrl(m, m.change.domain) },
      };
    case "monthly_summary":
      return {
        ...base,
        data: {
          month: m.month,
          monitored_tools: m.tools.length,
          checked_tools: m.checked,
          changes: m.changes.map(changeFields),
          tools: m.tools.map((t) => ({
            tool_name: t.tool_name,
            domain: t.domain,
            verdict: t.compliance_status ? verdictLabel(t.compliance_status) : "Not in the catalog yet",
            status_code: t.compliance_status,
            last_checked_at: t.last_checked_at,
            source_url: t.source_url,
          })),
          changes_url: changesUrl(m),
        },
      };
    case "test":
      return { ...base, data: { message: TEST_TEXT } };
  }
}

export function webhookPayload(type: WebhookType, message: WebhookMessage, sentAt = new Date().toISOString()): object {
  switch (type) {
    case "slack": return slackPayload(message);
    case "teams": return teamsPayload(message);
    case "discord": return discordPayload(message);
    case "generic": return genericPayload(message, sentAt);
  }
}

// --- Sending --------------------------------------------------------------

/** `sha256=<hex>`: HMAC-SHA256 of the exact request body, keyed with the signing secret as shown to the customer. */
export async function signWebhookBody(body: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
  return `sha256=${[...mac].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Sends one message. The address is checked again here, because its DNS may have changed
 * since it was saved. `error` is safe to store and show: it never contains the address.
 */
export async function sendWebhook(target: WebhookTarget, message: WebhookMessage): Promise<{ ok: boolean; error?: string }> {
  const name = WEBHOOK_NAMES[target.type];
  const url = validateWebhookUrl(target.type, target.url);
  if (!url) return { ok: false, error: `${name}: address not allowed` };
  const body = JSON.stringify(webhookPayload(target.type, message));
  const headers: Record<string, string> = { "Content-Type": "application/json", "User-Agent": "PolicyPeek-Webhooks/1.0" };
  if (target.type === "generic" && target.secret) {
    headers["X-PolicyPeek-Signature-256"] = await signWebhookBody(body, target.secret);
  }
  try {
    const { status } = await safePost(url, { body, headers, timeoutMs: WEBHOOK_TIMEOUT_MS });
    if (status >= 200 && status < 300) return { ok: true };
    if (status >= 300 && status < 400) return { ok: false, error: `${name}: redirected (HTTP ${status}), which is not followed` };
    return { ok: false, error: `${name}: HTTP ${status}` };
  } catch (err) {
    if (err instanceof SsrfBlockedError) return { ok: false, error: `${name}: address not allowed or not found` };
    const timedOut = err instanceof Error && err.name === "AbortError";
    return { ok: false, error: `${name}: ${timedOut ? TIMED_OUT : "connection failed"}` };
  }
}
