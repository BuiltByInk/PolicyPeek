import type { Env } from "./index";
import { registrableDomain } from "./domainUtil";

// Clarification emails to AI tool companies (29 Nov 2026, PR only, not deployed).
//
// Up to 5 short, neutral emails a UTC day asking a company to confirm or correct
// how PolicyPeek reads its published policy on AI training. One follow-up after
// 14 days if Elliot hasn't marked the row replied. Replies go to Elliot's inbox
// (Reply-To). Nothing in this Worker ever reads a reply.
//
// Off by default. OUTREACH_AUTOSEND:
//   unset / "off" (or anything else)  -> nothing runs, no D1 read, no email
//   "dry_run"                         -> plans the day, logs every email it WOULD
//                                        send (console + dry_run rows), sends nothing
//   "on"                              -> sends, within every cap below
//
// SECURITY (OUTREACH_DB): this is the only module besides heldDetail.ts that may
// touch OUTREACH_DB. Every SQL string it sends there is a top-level Q_* constant
// with no interpolation; writes go only to clarify_* tables plus
// `INSERT OR IGNORE INTO suppressions`. It has no fetch(). Enforced by
// outreachDbScan.test.ts. Any change here goes to Security review.

export const CLARIFY_FROM_EMAIL = "privacy@mail.getpolicypeek.com";
export const CLARIFY_FROM_NAME = "Elliot Inkley, PolicyPeek";
// TO CONFIRM WITH ELLIOT (PR description). Replies land here, never in a Worker.
export const CLARIFY_REPLY_TO = "elliotink@pm.me";
export const CARD_BASE = "https://getpolicypeek.com/tools/";
export const FOOTER = "Sent by Elliot Inkley, PolicyPeek (getpolicypeek.com). Reply 'stop' and we won't email again.";

// Keep DAILY_CAP and MAX_EMAILS_PER_VERSION in step with the literals in Q_CLAIM
// (a test checks this). The database also refuses a 6th live row per day
// (slot 1..5, UNIQUE (send_day, slot)).
export const DAILY_CAP = 5;
export const MAX_EMAILS_PER_VERSION = 2;
export const FOLLOWUP_AFTER_DAYS = 14;
export const SEND_HOUR_UTC = 10; // runs on the */15 cron's 10:00 UTC tick
export const SEND_TIMEOUT_MS = 10_000;
const DAY_MS = 86_400_000;

const ROLE_LOCAL_PARTS = new Set(["privacy", "dpo", "dataprotection", "legal", "compliance"]);

// The 10 Nov 2026 ambiguous-cards audit and the 10 Nov flagged recheck
// (Project doc 02-policypeek-catalog.md, "Excluded and held tools"). A tool on
// this list, or flagged = 1 in OUTREACH_DB card_gate, is excluded until Elliot
// re-approves its CURRENT verdict (clarify_verdict_reapprovals). ChatGPT is on
// it: it carries a medium wording flag even though it is approved as an InkLLM hook.
export const AUDIT_FLAGGED_2026_11_10: ReadonlySet<string> = new Set([
  // 10 Nov flagged recheck (24 cards)
  "ahrefs.com", "amazon.com", "bolt.new", "buffer.com", "copy.ai", "cursor.com", "google.com", "invideo.io",
  "jasper.ai", "kagi.com", "kling.ai", "mailchimp.com", "meshy.ai", "microsoft.com", "otter.ai", "pika.art",
  "poe.com", "replit.com", "remove.bg", "runway.com", "sourcegraph.com", "stability.ai", "vercel.com", "windsurf.com",
  // 10 Nov ambiguity audit, medium flag
  "claude.com", "deepl.com", "duckduckgo.com", "figma.com", "github.com", "grammarly.com", "heygen.com",
  "hubspot.com", "intercom.com", "jetbrains.com", "kimi.com", "lovable.dev", "midjourney.com", "mistral.ai",
  "notion.com", "openai.com", "perplexity.ai", "slack.com", "tabnine.com", "you.com", "zapier.com", "zendesk.com",
]);

// A card with one of these verdicts doesn't describe the company's own product
// policy, so there is nothing specific to ask them to confirm.
const NEVER_EMAIL_VERDICTS = new Set(["shared_domain_unverified", "not_ai_tool"]);

// ---------------------------------------------------------------- SQL (OUTREACH_DB)
// Fixed strings only. No ${...}. See outreachDbScan.test.ts.

const Q_CANDIDATES = `SELECT id, tool_id, tool_name, domain, role_address, address_source_url, address_verified_by,
  address_verified_at, address_domain_exception, support_fallback, summary_line, policy_quote, policy_source_url,
  question_text, verdict_at_queue, policy_version, view_rank, status, sent_at, created_at
  FROM clarify_queue WHERE status IN ('queued', 'sent')`;
const Q_LIVE_LOG = `SELECT queue_id, domain, policy_version, kind, status, send_day FROM clarify_send_log WHERE mode = 'live'`;
const Q_LEGACY_TODAY = `SELECT COUNT(*) AS n FROM outreach_sends WHERE claimed_at >= ? AND status IN ('claimed', 'sent')`;
const Q_LEGACY_CONTACTS = `SELECT tool_domain AS domain, contact_email FROM outreach_contacts`;
const Q_LEGACY_SENDS = `SELECT recipient_domain AS domain, contact_email FROM outreach_sends`;
const Q_FLAGGED = `SELECT tool_slug FROM card_gate WHERE flagged = 1`;
const Q_REAPPROVALS = `SELECT domain, verdict FROM clarify_verdict_reapprovals`;
const Q_SUPPRESSIONS = `SELECT kind, value FROM suppressions`;
// Every row, any status: used to spot a later row that differs from an earlier
// one for the same company only by its date (see substanceKey).
const Q_SUBSTANCE = `SELECT id, domain, policy_quote, policy_source_url, verdict_at_queue FROM clarify_queue`;

// The claim is the final authority: it re-checks the row's status, the day's
// cap across BOTH senders (this one and the policypeek-outreach Worker's
// outreach_sends), the 2-per-company-per-version cap, the suppression list and
// (exact text only; the code also ignores dates) that no earlier row for the
// company asks about the same quote, source and verdict, in one statement. Inserts nothing if any of them fails.
// ?1 queue id, ?2 kind, ?3 send_day, ?4 subject, ?5 now ISO, ?6 expected status,
// ?7 start of UTC day ISO, ?8 the address's registrable domain
const Q_CLAIM = `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
  SELECT q.id, q.domain, q.policy_version, ?2, 'live', 'claimed', ?3,
    (SELECT COUNT(*) FROM clarify_send_log WHERE send_day = ?3 AND mode = 'live') + 1,
    q.role_address, ?4, ?5
  FROM clarify_queue q
  WHERE q.id = ?1 AND q.status = ?6
    AND (SELECT COUNT(*) FROM clarify_send_log WHERE send_day = ?3 AND mode = 'live')
      + (SELECT COUNT(*) FROM outreach_sends WHERE claimed_at >= ?7 AND status IN ('claimed', 'sent')) < 5
    AND (SELECT COUNT(*) FROM clarify_send_log l WHERE l.domain = q.domain AND l.policy_version = q.policy_version
         AND l.mode = 'live' AND l.status IN ('claimed', 'sent')) < 2
    AND NOT EXISTS (SELECT 1 FROM suppressions s
         WHERE (s.kind = 'address' AND s.value = q.role_address) OR (s.kind = 'domain' AND (s.value = q.domain OR s.value = ?8)))
    AND NOT EXISTS (SELECT 1 FROM clarify_queue o
         WHERE o.domain = q.domain AND o.id < q.id AND o.policy_quote = q.policy_quote
           AND o.policy_source_url = q.policy_source_url AND o.verdict_at_queue = q.verdict_at_queue)`;
/** For tests only: the claim statement, so a test can check its date-only guard. */
export const __Q_CLAIM_FOR_TESTS = Q_CLAIM;
const Q_LOG_SENT = `UPDATE clarify_send_log SET status = 'sent', message_id = ?, sent_at = ? WHERE queue_id = ? AND kind = ? AND mode = 'live' AND status = 'claimed'`;
const Q_LOG_FAILED = `UPDATE clarify_send_log SET status = 'failed', error_code = ? WHERE queue_id = ? AND kind = ? AND mode = 'live' AND status = 'claimed'`;
const Q_QUEUE_SENT = `UPDATE clarify_queue SET status = 'sent', sent_at = ?, message_id = ? WHERE id = ? AND status = 'queued'`;
const Q_QUEUE_FOLLOWED_UP = `UPDATE clarify_queue SET status = 'followed_up', followup_at = ? WHERE id = ? AND status = 'sent'`;
const Q_QUEUE_BOUNCED = `UPDATE clarify_queue SET status = 'stopped', stopped_at = ?, last_skip_reason = 'bounced' WHERE id = ?`;
const Q_QUEUE_SKIP = `UPDATE clarify_queue SET last_skip_reason = ?, last_skip_at = ? WHERE id = ?`;
const Q_DRY_RUN_LOG = `INSERT INTO clarify_send_log (queue_id, domain, policy_version, kind, mode, status, send_day, slot, recipient, subject, created_at)
  VALUES (?, ?, ?, ?, 'dry_run', 'dry_run', ?, NULL, ?, ?, ?)`;
const Q_SUPPRESS_ADDRESS = `INSERT OR IGNORE INTO suppressions (kind, value, reason) VALUES ('address', ?, ?)`;
const Q_SUPPRESS_DOMAIN = `INSERT OR IGNORE INTO suppressions (kind, value, reason) VALUES ('domain', ?, 'manual')`;
// admin
const Q_ROW = `SELECT id, domain, role_address, status FROM clarify_queue WHERE id = ?`;
const Q_MARK_REPLIED = `UPDATE clarify_queue SET status = 'replied', replied_at = ? WHERE id = ? AND status IN ('sent', 'followed_up')`;
const Q_MARK_STOPPED = `UPDATE clarify_queue SET status = 'stopped', stopped_at = ? WHERE id = ? AND status <> 'stopped'`;
const Q_ADD_CONFIRMATION = `INSERT INTO clarify_confirmations (queue_id, domain, company, confirmed_on, quote, approved, approved_at)
  VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`;
const Q_APPROVE_CONFIRMATION = `UPDATE clarify_confirmations SET approved = 1, approved_at = ? WHERE id = ? AND approved = 0`;
const Q_UPSERT_REAPPROVAL = `INSERT INTO clarify_verdict_reapprovals (domain, verdict, approved_at, note) VALUES (?, ?, ?, ?)
  ON CONFLICT (domain) DO UPDATE SET verdict = excluded.verdict, approved_at = excluded.approved_at, note = excluded.note`;

// policypeek-db (env.DB), read only
const Q_TOOLS = `SELECT domain, name, compliance_status, created_at FROM tools WHERE verified = 1`;
const Q_TOOL_VERDICT = `SELECT compliance_status FROM tools WHERE domain = ? AND verified = 1`;

// ---------------------------------------------------------------- types

export type Mode = "off" | "dry_run" | "live";
export type Kind = "initial" | "followup";

export interface QueueRow {
  id: number;
  tool_id: number | null;
  tool_name: string;
  domain: string;
  role_address: string;
  address_source_url: string;
  address_verified_by: string | null;
  address_verified_at: string | null;
  address_domain_exception: string | null;
  support_fallback: number;
  summary_line: string;
  policy_quote: string;
  policy_source_url: string;
  question_text: string;
  verdict_at_queue: string;
  policy_version: string;
  view_rank: number | null;
  status: string;
  sent_at: string | null;
  created_at: string;
}

interface ToolRow {
  domain: string;
  name: string;
  compliance_status: string;
  created_at: string;
}

interface LogRow {
  queue_id: number;
  domain: string;
  policy_version: string;
  kind: Kind;
  status: string;
  send_day: string;
}

export interface DayContext {
  tools: Map<string, ToolRow>;
  flagged: Set<string>;
  reapprovals: Map<string, string>;
  suppressedAddresses: Set<string>;
  suppressedDomains: Set<string>;
  legacyDomains: Set<string>;
  legacyAddresses: Set<string>;
  liveLog: LogRow[];
  /** substanceKey -> lowest clarify_queue id with that key. Missing = no date-only check. */
  substanceOwner?: Map<string, number>;
}

export interface Email {
  subject: string;
  text: string;
}

export interface PlannedSend {
  queue_id: number;
  domain: string;
  kind: Kind;
  to: string;
  subject: string;
  text: string;
}

export interface Skip {
  queue_id: number;
  domain: string;
  kind: Kind;
  reason: string;
}

export interface DayPlan {
  day: string;
  cap: number;
  used_today_this_sender: number;
  used_today_legacy_sender: number;
  remaining: number;
  planned: PlannedSend[];
  skipped: Skip[];
}

export interface RunReport extends Partial<DayPlan> {
  mode: Mode;
  reason?: string;
  sent: { queue_id: number; domain: string; kind: Kind; message_id: string | null }[];
  failed: { queue_id: number; domain: string; kind: Kind; error: string }[];
}

// ---------------------------------------------------------------- small helpers

export function modeOf(env: Pick<Env, "OUTREACH_AUTOSEND">): Mode {
  const v = (env.OUTREACH_AUTOSEND ?? "off").trim().toLowerCase();
  if (v === "on") return "live";
  if (v === "dry_run") return "dry_run";
  return "off";
}

export function isSendWindow(now: Date): boolean {
  return now.getUTCHours() === SEND_HOUR_UTC && now.getUTCMinutes() < 15;
}

const iso = (d: Date) => d.toISOString();
export const utcDay = (d: Date) => d.toISOString().slice(0, 10);
const dayStartIso = (d: Date) => `${utcDay(d)}T00:00:00.000Z`;
const lc = (s: string) => s.trim().toLowerCase();
const slugDomain = (slug: string) => lc(slug.split("#")[0] ?? "");

export class TemplateError extends Error {}

/** One line of plain text: no control characters, collapsed whitespace. */
function line(value: string, max: number, field: string): string {
  const s = String(value ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
  if (!s) throw new TemplateError(`empty_${field}`);
  if (s.length > max) throw new TemplateError(`${field}_too_long`); // never truncate a quote
  return s;
}

function httpsUrl(value: string, field: string): URL {
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    throw new TemplateError(`${field}_invalid`);
  }
  if (u.protocol !== "https:" || u.username || u.password || /[\s\u0000-\u001f]/.test(value)) {
    throw new TemplateError(`${field}_invalid`);
  }
  return u;
}

export function cardUrl(domain: string): string {
  return `${CARD_BASE}${lc(domain)}/`;
}

function formatUkDate(isoString: string): string {
  const d = new Date(isoString);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// ---------------------------------------------------------------- date-only changes

// Elliot, 1 Dec 2026: a policy whose only change is the date bump is not a
// change. policy_version is the card's last-checked date, so a recheck that
// finds the same text gives a new date but the same policy. Two rows for one
// company whose quoted sentence, source page and verdict are the same (dates
// ignored) are one policy version: only the earliest row may ever be emailed,
// so a date bump never opens a fresh 2-email allowance.
const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATE_PATTERNS: RegExp[] = [
  /\b\d{4}-\d{1,2}-\d{1,2}\b/g, // 2026-11-30
  /\b\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/g, // 30/11/2026, 11.30.26
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})\\.?,?\\s+\\d{4}\\b`, "gi"), // 30 November 2026
  new RegExp(`\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b`, "gi"), // November 30, 2026
  new RegExp(`\\b(?:${MONTHS})\\.?\\s+\\d{4}\\b`, "gi"), // November 2026
];
const DATE_LABEL = /\b(?:last\s+(?:updated|modified|revised|reviewed)|effective(?:\s+(?:date|from|as\s+of))?|updated(?:\s+on)?|revised(?:\s+on)?)\s*:?\s*(?:on\s+)?/gi;

/** The text with dates (and "last updated:"-style labels in front of them) removed. */
export function withoutDates(text: string): string {
  let s = String(text ?? "").normalize("NFKC").toLowerCase();
  for (const re of DATE_PATTERNS) s = s.replace(re, " <date> ");
  s = s.replace(new RegExp(DATE_LABEL.source + "<date>", "gi"), " <date> ");
  return s.replace(/[“”"']/g, "").replace(/\s+/g, " ").replace(/(?:\s*<date>\s*)+/g, " <date> ").trim();
}

/** What the email asks the company about, with dates ignored. Equal keys = same policy version. */
export function substanceKey(row: Pick<QueueRow, "domain" | "policy_quote" | "policy_source_url" | "verdict_at_queue">): string {
  let src = String(row.policy_source_url ?? "").trim();
  try {
    const u = new URL(src);
    u.hash = "";
    src = `${u.hostname.toLowerCase().replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "")}${u.search}`;
  } catch {
    src = src.toLowerCase();
  }
  return [lc(row.domain), withoutDates(row.policy_quote), src, String(row.verdict_at_queue ?? "").trim()].join("\u0001");
}

export function substanceOwners(rows: Pick<QueueRow, "id" | "domain" | "policy_quote" | "policy_source_url" | "verdict_at_queue">[]): Map<string, number> {
  const owners = new Map<string, number>();
  for (const r of rows) {
    const k = substanceKey(r);
    const cur = owners.get(k);
    if (cur === undefined || r.id < cur) owners.set(k, r.id);
  }
  return owners;
}

// ---------------------------------------------------------------- address vetting

export type VetResult = { ok: true; address: string; addressDomain: string } | { ok: false; reason: string };

/**
 * Role address only, on the company's own domain (or a recorded exception),
 * copied from a page on the company's own site, and checked by a person.
 */
export function vetAddress(row: Pick<QueueRow,
  "role_address" | "domain" | "address_source_url" | "address_verified_by" | "address_verified_at" |
  "address_domain_exception" | "support_fallback">): VetResult {
  if (!row.address_verified_by || !row.address_verified_at) return { ok: false, reason: "address_not_verified" };
  const raw = String(row.role_address ?? "");
  if (/[\s<>,;"'()\[\]\\]/.test(raw)) return { ok: false, reason: "address_invalid" };
  const m = raw.match(/^([a-z0-9._+-]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i);
  if (!m) return { ok: false, reason: "address_invalid" };
  const local = m[1].toLowerCase();
  const host = m[2].toLowerCase();
  if (!(ROLE_LOCAL_PARTS.has(local) || (local === "support" && row.support_fallback === 1))) {
    return { ok: false, reason: local === "support" ? "support_without_fallback" : "not_a_role_address" };
  }
  const addressDomain = registrableDomain(host);
  const toolDomain = registrableDomain(lc(row.domain));
  if (!addressDomain || !toolDomain) return { ok: false, reason: "address_invalid" };
  if (addressDomain !== toolDomain && !(row.address_domain_exception ?? "").trim()) {
    return { ok: false, reason: "address_domain_mismatch" };
  }
  let src: URL;
  try {
    src = httpsUrl(row.address_source_url, "address_source_url");
  } catch {
    return { ok: false, reason: "address_source_invalid" };
  }
  const srcDomain = registrableDomain(src.hostname);
  if (srcDomain !== toolDomain && srcDomain !== addressDomain) return { ok: false, reason: "address_source_not_company_site" };
  return { ok: true, address: `${local}@${host}`, addressDomain };
}

// ---------------------------------------------------------------- template

const BANNED: RegExp[] = [
  /inkllm/i, /£|\$|€/, /\bpric(e|es|ing)\b/i, /\boffer\b/i, /\bdiscount/i, /\bbook a\b/i, /\bcall\b/i,
  /\bconsult/i, /\bour services\b/i, /\bsponsor/i, /\bsubscribe/i, /\bpartner(ship)?\b/i, /\baigp\b/i,
  // accusations or legal-sounding verdicts
  /\bbreach/i, /\billegal/i, /\bunlawful/i, /\bviolat/i, /\bnon-?complian/i, /\bcomplian(t|ce)\b/i,
  /\bguarantee/i, /\bexpos(e|ed|ing)\b/i, /\bcaught\b/i, /\bquietly\b/i, /\bscandal/i,
];
const MAX_WORDS = 220;

export function assertContent(e: Email, row: Pick<QueueRow, "domain" | "policy_source_url">, quote = ""): void {
  // The banned-wording check covers our words only: the quoted sentence is the
  // company's own policy text (it may say "our services", "compliance", "$").
  const ours = quote ? e.text.split(`"${quote}"`).join('""') : e.text;
  for (const b of BANNED) {
    if (b.test(e.subject) || b.test(ours)) throw new TemplateError(`banned_wording ${b}`);
  }
  if (/[{}]/.test(e.subject + e.text)) throw new TemplateError("unfilled_placeholder");
  if (/[\r\n]/.test(e.subject)) throw new TemplateError("subject_newline");
  // The only links: the tool's own PolicyPeek card, and the company's own policy page we quote.
  const allowed = new Set([cardUrl(row.domain), row.policy_source_url]);
  for (const u of e.text.match(/https?:\/\/\S+/gi) ?? []) {
    if (!allowed.has(u)) throw new TemplateError(`unexpected_link ${u.slice(0, 80)}`);
  }
  if (!e.text.includes(cardUrl(row.domain))) throw new TemplateError("missing_card_link");
  if (!e.text.endsWith(FOOTER)) throw new TemplateError("missing_footer");
  const words = e.text.split(/\s+/).filter(Boolean).length;
  if (words > MAX_WORDS) throw new TemplateError(`too_long ${words} words`);
}

export function renderEmail(row: QueueRow, kind: Kind): Email {
  const tool = line(row.tool_name, 60, "tool_name");
  const summary = line(row.summary_line, 300, "summary_line");
  const quote = line(row.policy_quote, 500, "policy_quote").replace(/^["“”']+|["“”']+$/g, "");
  const sourceUrl = httpsUrl(row.policy_source_url, "policy_source_url");
  if (sourceUrl.href !== row.policy_source_url) throw new TemplateError("policy_source_url_not_normalised");
  const source = row.policy_source_url;
  const sourceDomain = registrableDomain(sourceUrl.hostname);
  if (sourceDomain !== registrableDomain(lc(row.domain))) throw new TemplateError("policy_source_not_company_site");
  const question = line(row.question_text, 300, "question_text");

  const subject = line(`Quick question about ${tool}'s AI training policy`, 120, "subject");
  const opener = kind === "initial"
    ? `PolicyPeek is a free, independent record of what AI tools' own policies say about training on customer data. We'd like to check that we've read ${tool}'s policy correctly.`
    : `I'm following up once on my email of ${formatUkDate(row.sent_at ?? "")} about ${tool}'s AI training policy. This is the only follow-up we'll send.`;
  if (kind === "followup" && !row.sent_at) throw new TemplateError("followup_without_initial");

  const text = [
    "Hello,",
    "",
    opener,
    "",
    `What we recorded: ${summary}`,
    `Your policy says: "${quote}"`,
    `Source: ${source}`,
    `Our entry: ${cardUrl(row.domain)}`,
    "",
    `Our question: ${question}`,
    "",
    "Could you confirm whether we've got this right, or tell us what we should correct? A short reply is fine.",
    "",
    "Thank you,",
    "Elliot",
    "",
    FOOTER,
  ].join("\n");

  const e = { subject: kind === "initial" ? subject : `Re: ${subject}`, text };
  assertContent(e, row, quote);
  return e;
}

// ---------------------------------------------------------------- eligibility

export function isAuditFlagged(domain: string, ctx: Pick<DayContext, "flagged">): boolean {
  const d = lc(domain);
  return AUDIT_FLAGGED_2026_11_10.has(d) || ctx.flagged.has(d);
}

/** Why this row can't be emailed today, or null if it can. Pure. */
export function ineligibleReason(row: QueueRow, kind: Kind, ctx: DayContext, now: Date): string | null {
  const domain = lc(row.domain);
  const vet = vetAddress(row);
  if (!vet.ok) return vet.reason;

  if (ctx.suppressedAddresses.has(vet.address) || ctx.suppressedDomains.has(domain) || ctx.suppressedDomains.has(vet.addressDomain)) {
    return "suppressed";
  }
  if (ctx.legacyDomains.has(domain) || ctx.legacyDomains.has(vet.addressDomain) || ctx.legacyAddresses.has(vet.address)) {
    return "already_in_policypeek_outreach";
  }

  const tool = ctx.tools.get(domain);
  if (!tool) return "not_in_published_catalog";
  if (NEVER_EMAIL_VERDICTS.has(tool.compliance_status)) return `verdict_${tool.compliance_status}`;
  if (tool.compliance_status !== row.verdict_at_queue) {
    return `verdict_changed_since_queued (${row.verdict_at_queue} -> ${tool.compliance_status})`;
  }
  if (isAuditFlagged(domain, ctx) && ctx.reapprovals.get(domain) !== tool.compliance_status) {
    return "audit_flagged_awaiting_reapproval";
  }

  const owner = ctx.substanceOwner?.get(substanceKey(row));
  if (owner !== undefined && owner !== row.id) return `date_only_change_of_row_${owner}`;

  const sameVersion = ctx.liveLog.filter(
    (l) => lc(l.domain) === domain && l.policy_version === row.policy_version && (l.status === "claimed" || l.status === "sent")
  );
  if (sameVersion.length >= MAX_EMAILS_PER_VERSION) return "max_emails_for_policy_version";
  const mine = ctx.liveLog.filter((l) => l.queue_id === row.id);
  if (mine.some((l) => l.kind === kind)) return `${kind}_already_claimed`;

  if (kind === "followup") {
    if (row.status !== "sent" || !row.sent_at) return "no_initial_sent";
    if (now.getTime() - Date.parse(row.sent_at) < FOLLOWUP_AFTER_DAYS * DAY_MS) return "followup_not_due";
  } else if (row.status !== "queued") {
    return `status_${row.status}`;
  }

  try {
    renderEmail(row, kind);
  } catch (err) {
    return `template: ${err instanceof Error ? err.message : String(err)}`;
  }
  return null;
}

// ---------------------------------------------------------------- planning (read only)

async function loadContext(env: Env, now: Date): Promise<{ ctx: DayContext; rows: QueueRow[]; legacyToday: number }> {
  const [rows, log, legacyToday, lc1, ls1, flagged, re, sup, tools, all] = await Promise.all([
    env.OUTREACH_DB!.prepare(Q_CANDIDATES).all<QueueRow>(),
    env.OUTREACH_DB!.prepare(Q_LIVE_LOG).all<LogRow>(),
    env.OUTREACH_DB!.prepare(Q_LEGACY_TODAY).bind(dayStartIso(now)).first<{ n: number }>(),
    env.OUTREACH_DB!.prepare(Q_LEGACY_CONTACTS).all<{ domain: string; contact_email: string }>(),
    env.OUTREACH_DB!.prepare(Q_LEGACY_SENDS).all<{ domain: string; contact_email: string }>(),
    env.OUTREACH_DB!.prepare(Q_FLAGGED).all<{ tool_slug: string }>(),
    env.OUTREACH_DB!.prepare(Q_REAPPROVALS).all<{ domain: string; verdict: string }>(),
    env.OUTREACH_DB!.prepare(Q_SUPPRESSIONS).all<{ kind: string; value: string }>(),
    env.DB.prepare(Q_TOOLS).all<ToolRow>(),
    env.OUTREACH_DB!.prepare(Q_SUBSTANCE).all<Pick<QueueRow, "id" | "domain" | "policy_quote" | "policy_source_url" | "verdict_at_queue">>(),
  ]);
  const legacy = [...lc1.results, ...ls1.results];
  const ctx: DayContext = {
    tools: new Map(tools.results.map((t) => [lc(t.domain), t])),
    flagged: new Set(flagged.results.map((f) => slugDomain(f.tool_slug))),
    reapprovals: new Map(re.results.map((r) => [lc(r.domain), r.verdict])),
    suppressedAddresses: new Set(sup.results.filter((s) => s.kind === "address").map((s) => lc(s.value))),
    suppressedDomains: new Set(sup.results.filter((s) => s.kind === "domain").map((s) => lc(s.value))),
    legacyDomains: new Set(
      legacy.flatMap((l) => [lc(l.domain), registrableDomain(lc(l.contact_email.split("@")[1] ?? "")) ?? ""]).filter(Boolean)
    ),
    legacyAddresses: new Set(legacy.map((l) => lc(l.contact_email))),
    liveLog: log.results,
    substanceOwner: substanceOwners(all.results),
  };
  return { ctx, rows: rows.results, legacyToday: Number(legacyToday?.n ?? 0) };
}

/** Works out today's sends without writing anything. Throws if any read fails (callers fail closed). */
export async function planDay(env: Env, now: Date): Promise<DayPlan & { rows: Map<number, QueueRow> }> {
  const { ctx, rows, legacyToday } = await loadContext(env, now);
  const day = utcDay(now);
  const usedHere = ctx.liveLog.filter((l) => l.send_day === day).length;
  const remaining = Math.max(0, DAILY_CAP - usedHere - legacyToday);

  const skipped: Skip[] = [];
  const followups: { row: QueueRow; kind: Kind }[] = [];
  const initials: { row: QueueRow; kind: Kind }[] = [];
  for (const row of rows) {
    const kind: Kind = row.status === "queued" ? "initial" : "followup";
    // A sent row that isn't due yet is normal; don't list it as skipped.
    if (kind === "followup" && row.sent_at && now.getTime() - Date.parse(row.sent_at) < FOLLOWUP_AFTER_DAYS * DAY_MS) continue;
    const reason = ineligibleReason(row, kind, ctx, now);
    if (reason) skipped.push({ queue_id: row.id, domain: row.domain, kind, reason });
    else (kind === "followup" ? followups : initials).push({ row, kind });
  }

  // Follow-ups first (they're owed, oldest first), then initials: most-viewed
  // cards (view_rank, lowest first), then the newest tools in the catalog.
  followups.sort((a, b) => (a.row.sent_at ?? "").localeCompare(b.row.sent_at ?? "") || a.row.id - b.row.id);
  initials.sort((a, b) => {
    const ra = a.row.view_rank ?? Number.MAX_SAFE_INTEGER;
    const rb = b.row.view_rank ?? Number.MAX_SAFE_INTEGER;
    if (ra !== rb) return ra - rb;
    const ca = ctx.tools.get(lc(a.row.domain))?.created_at ?? "";
    const cb = ctx.tools.get(lc(b.row.domain))?.created_at ?? "";
    return cb.localeCompare(ca) || a.row.id - b.row.id;
  });

  const planned: PlannedSend[] = [];
  const seenDomains = new Set<string>(); // never two emails to one company in one run
  for (const { row, kind } of [...followups, ...initials]) {
    const d = lc(row.domain);
    if (planned.length >= remaining) {
      skipped.push({ queue_id: row.id, domain: row.domain, kind, reason: "daily_cap" });
      continue;
    }
    if (seenDomains.has(d)) {
      skipped.push({ queue_id: row.id, domain: row.domain, kind, reason: "one_email_per_company_per_day" });
      continue;
    }
    seenDomains.add(d);
    const e = renderEmail(row, kind);
    planned.push({ queue_id: row.id, domain: row.domain, kind, to: lc(row.role_address), subject: e.subject, text: e.text });
  }

  return {
    day,
    cap: DAILY_CAP,
    used_today_this_sender: usedHere,
    used_today_legacy_sender: legacyToday,
    remaining,
    planned,
    skipped,
    rows: new Map(rows.map((r) => [r.id, r])),
  };
}

// ---------------------------------------------------------------- the cron run

const BOUNCE_RE = /bounce|suppress|invalid.?recipient|recipient.?(?:rejected|invalid|not.?found)|mailbox|no such user/i;

export async function runClarifySends(env: Env, now: Date = new Date()): Promise<RunReport> {
  const mode = modeOf(env);
  const report: RunReport = { mode, sent: [], failed: [] };
  if (mode === "off") {
    report.reason = "OUTREACH_AUTOSEND is off";
    console.log(JSON.stringify({ event: "clarify_off" }));
    return report;
  }
  if (!env.OUTREACH_DB) {
    report.reason = "no outreach database binding";
    console.warn("[clarify] no outreach database binding; nothing sent");
    return report;
  }
  if (mode === "live" && !env.CLARIFY_EMAIL) {
    report.reason = "no CLARIFY_EMAIL binding";
    console.warn("[clarify] OUTREACH_AUTOSEND=on but no CLARIFY_EMAIL binding; nothing sent");
    return report;
  }

  let plan: Awaited<ReturnType<typeof planDay>>;
  try {
    plan = await planDay(env, now);
  } catch (err) {
    report.reason = "read_failed";
    console.warn(`[clarify] planning failed, nothing sent: ${err instanceof Error ? err.message.slice(0, 120) : "error"}`);
    return report;
  }
  const { rows, ...visible } = plan;
  Object.assign(report, visible);

  // Note why held-back rows were held back, so Elliot can see it on the row.
  for (const s of plan.skipped) {
    if (s.reason === "daily_cap") continue;
    await env.OUTREACH_DB.prepare(Q_QUEUE_SKIP).bind(s.reason.slice(0, 200), iso(now), s.queue_id).run().catch(() => {});
  }

  if (mode === "dry_run") {
    for (const p of plan.planned) {
      const row = rows.get(p.queue_id)!;
      await env.OUTREACH_DB.prepare(Q_DRY_RUN_LOG)
        .bind(p.queue_id, row.domain, row.policy_version, p.kind, plan.day, p.to, p.subject, iso(now))
        .run()
        .catch(() => {});
      console.log(JSON.stringify({ event: "clarify_dry_run", queue_id: p.queue_id, kind: p.kind, to: p.to, subject: p.subject, text: p.text }));
    }
    report.reason = "dry_run: nothing sent";
    return report;
  }

  for (const p of plan.planned) {
    if (modeOf(env) !== "live") {
      report.reason = "kill switch flipped mid-run";
      break;
    }
    const row = rows.get(p.queue_id)!;
    const vet = vetAddress(row);
    if (!vet.ok || vet.address !== p.to) continue; // belt and braces: never send to anything but the vetted address
    const expected = p.kind === "initial" ? "queued" : "sent";
    const claimed = await env.OUTREACH_DB.prepare(Q_CLAIM)
      .bind(p.queue_id, p.kind, plan.day, p.subject, iso(now), expected, dayStartIso(now), vet.addressDomain)
      .run()
      .then((r) => Number(r.meta?.changes ?? 0) === 1)
      .catch(() => false);
    if (!claimed) {
      report.skipped!.push({ queue_id: p.queue_id, domain: p.domain, kind: p.kind, reason: "claim_refused" });
      continue;
    }
    try {
      const r = await Promise.race([
        env.CLARIFY_EMAIL!.send({
          from: { email: CLARIFY_FROM_EMAIL, name: CLARIFY_FROM_NAME },
          to: p.to,
          replyTo: CLARIFY_REPLY_TO,
          subject: p.subject,
          text: p.text,
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), SEND_TIMEOUT_MS)),
      ]);
      const messageId = (r as EmailSendResult | undefined)?.messageId ?? null;
      const at = iso(now);
      await env.OUTREACH_DB.prepare(Q_LOG_SENT).bind(messageId, at, p.queue_id, p.kind).run();
      if (p.kind === "initial") await env.OUTREACH_DB.prepare(Q_QUEUE_SENT).bind(at, messageId, p.queue_id).run();
      else await env.OUTREACH_DB.prepare(Q_QUEUE_FOLLOWED_UP).bind(at, p.queue_id).run();
      report.sent.push({ queue_id: p.queue_id, domain: p.domain, kind: p.kind, message_id: messageId });
      console.log(JSON.stringify({ event: "clarify_sent", queue_id: p.queue_id, kind: p.kind, recipient_domain: vet.addressDomain }));
    } catch (err) {
      // A claimed row stays counted against the cap and is never retried:
      // the email may have gone even if we didn't hear back.
      const msg = err instanceof Error ? `${(err as { code?: string }).code ?? ""} ${err.message}` : String(err);
      const code = msg.trim().slice(0, 60) || "send_error";
      await env.OUTREACH_DB.prepare(Q_LOG_FAILED).bind(code, p.queue_id, p.kind).run().catch(() => {});
      if (BOUNCE_RE.test(msg)) {
        await env.OUTREACH_DB.prepare(Q_SUPPRESS_ADDRESS).bind(vet.address, "bounce").run().catch(() => {});
        await env.OUTREACH_DB.prepare(Q_QUEUE_BOUNCED).bind(iso(now), p.queue_id).run().catch(() => {});
      }
      report.failed.push({ queue_id: p.queue_id, domain: p.domain, kind: p.kind, error: code });
      console.warn(JSON.stringify({ event: "clarify_send_failed", queue_id: p.queue_id, recipient_domain: vet.addressDomain }));
    }
  }
  return report;
}

// ---------------------------------------------------------------- admin (behind ADMIN_TOKEN, see index.ts)

const MAX_BODY_BYTES = 10_000;
const json = (body: unknown, status = 200) => Response.json(body, { status });

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const len = Number(request.headers.get("content-length") ?? "0");
  if (len > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s && s.length <= max ? s : null;
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/**
 * GET  /v1/admin/clarify/preview                      what would send today (no writes, no email)
 * POST /v1/admin/clarify/queue/:id/replied            stop the follow-up
 * POST /v1/admin/clarify/queue/:id/stopped            stop + suppress the address and the company's domain
 * POST /v1/admin/clarify/confirmations                {domain, company, confirmed_on, quote, approved?, queue_id?}
 * POST /v1/admin/clarify/confirmations/:id/approve
 * POST /v1/admin/clarify/reapprovals                  {domain, verdict, note?}  (verdict must match the live card)
 */
export async function handleClarifyAdmin(request: Request, env: Env, pathname: string): Promise<Response> {
  if (!env.OUTREACH_DB) return json({ error: "outreach_db_not_bound" }, 503);
  const now = new Date();
  const rest = pathname.slice("/v1/admin/clarify/".length);

  if (rest === "preview" && request.method === "GET") {
    try {
      const { rows: _rows, ...plan } = await planDay(env, now);
      return json({ mode: modeOf(env), would_send_at: `${SEND_HOUR_UTC}:00 UTC`, ...plan });
    } catch {
      return json({ error: "read_failed" }, 500);
    }
  }

  const q = rest.match(/^queue\/(\d+)\/(replied|stopped)$/);
  if (q && request.method === "POST") {
    const id = Number(q[1]);
    const row = await env.OUTREACH_DB.prepare(Q_ROW).bind(id).first<{ id: number; domain: string; role_address: string; status: string }>();
    if (!row) return json({ error: "not_found" }, 404);
    if (q[2] === "replied") {
      const r = await env.OUTREACH_DB.prepare(Q_MARK_REPLIED).bind(iso(now), id).run();
      if (Number(r.meta?.changes ?? 0) !== 1) return json({ error: "not_sent_yet_or_already_closed", status: row.status }, 409);
      return json({ ok: true, id, status: "replied" });
    }
    await env.OUTREACH_DB.prepare(Q_MARK_STOPPED).bind(iso(now), id).run();
    await env.OUTREACH_DB.prepare(Q_SUPPRESS_ADDRESS).bind(lc(row.role_address), "manual").run();
    await env.OUTREACH_DB.prepare(Q_SUPPRESS_DOMAIN).bind(lc(row.domain)).run();
    const addrDomain = registrableDomain(lc(row.role_address.split("@")[1] ?? ""));
    if (addrDomain && addrDomain !== lc(row.domain)) await env.OUTREACH_DB.prepare(Q_SUPPRESS_DOMAIN).bind(addrDomain).run();
    return json({ ok: true, id, status: "stopped", suppressed: [lc(row.role_address), lc(row.domain)] });
  }

  if (rest === "confirmations" && request.method === "POST") {
    const b = await readJson(request);
    if (!b) return json({ error: "invalid_json" }, 400);
    const domain = str(b.domain, 253)?.toLowerCase() ?? null;
    const company = str(b.company, 200);
    const confirmedOn = str(b.confirmed_on, 10);
    const quote = typeof b.quote === "string" && b.quote.trim() && b.quote.length <= 4000 ? b.quote : null; // exact, not trimmed inside
    const approved = b.approved === true ? 1 : 0;
    const queueId = typeof b.queue_id === "number" && Number.isInteger(b.queue_id) ? b.queue_id : null;
    if (!domain || !registrableDomain(domain) || !company || !confirmedOn || !isDate(confirmedOn) || !quote) {
      return json({ error: "need domain, company, confirmed_on (YYYY-MM-DD) and quote" }, 400);
    }
    const r = await env.OUTREACH_DB.prepare(Q_ADD_CONFIRMATION)
      .bind(queueId, domain, company, confirmedOn, quote, approved, approved ? iso(now) : null)
      .first<{ id: number }>();
    return json({ ok: true, id: r?.id ?? null, approved: approved === 1 }, 201);
  }

  const c = rest.match(/^confirmations\/(\d+)\/approve$/);
  if (c && request.method === "POST") {
    const r = await env.OUTREACH_DB.prepare(Q_APPROVE_CONFIRMATION).bind(iso(now), Number(c[1])).run();
    if (Number(r.meta?.changes ?? 0) !== 1) return json({ error: "not_found_or_already_approved" }, 409);
    return json({ ok: true, id: Number(c[1]), approved: true });
  }

  if (rest === "reapprovals" && request.method === "POST") {
    const b = await readJson(request);
    if (!b) return json({ error: "invalid_json" }, 400);
    const domain = str(b.domain, 253)?.toLowerCase() ?? null;
    const verdict = str(b.verdict, 40);
    const note = b.note === undefined ? null : str(b.note, 500);
    if (!domain || !verdict) return json({ error: "need domain and verdict" }, 400);
    const live = await env.DB.prepare(Q_TOOL_VERDICT).bind(domain).first<{ compliance_status: string }>();
    if (!live) return json({ error: "not_in_published_catalog" }, 404);
    if (live.compliance_status !== verdict) {
      return json({ error: "verdict_does_not_match_live_card", live_verdict: live.compliance_status }, 409);
    }
    await env.OUTREACH_DB.prepare(Q_UPSERT_REAPPROVAL).bind(domain, verdict, iso(now), note).run();
    return json({ ok: true, domain, verdict });
  }

  return json({ error: "not_found" }, 404);
}
