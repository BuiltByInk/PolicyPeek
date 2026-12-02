import type { Env } from "./index";
import type { ExtractedFacts } from "./extraction";
import { computeVerdict } from "./rules";
import { evaluateAutoPublish } from "./autoPublish";
import { cleanText } from "./textUtil";
import { THIN_CONTENT_CHARS } from "./htmlClean";

interface PendingCheckRow {
  id: number;
  domain: string;
  name?: string | null;
  is_recheck: number;
  status: string;
  source_url: string | null;
  extracted_facts: string | null;
  shared_domain: number;
  sourced_from_archive: number;
  archived_source_url?: string | null;
}

interface ToolRow {
  id: number;
  compliance_status: string;
}

export async function handleListPending(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT id, domain, name, is_recheck, status, source_url, extracted_facts, extraction_error, shared_domain,
       sourced_from_archive, archived_source_url, created_at, updated_at, length(raw_fetch) AS raw_fetch_chars
     FROM pending_checks ORDER BY created_at DESC`
  ).all<PendingCheckRow & { extraction_error: string | null; raw_fetch_chars: number | null }>();

  // Annotate every still-queued, already-extracted row with *why* it wasn't
  // auto-published, so admin approval is confirming a specific flagged
  // reason instead of re-deriving it from raw facts each time.
  // thin_content is derived from the stored page text, so it shows on every
  // row (even one whose extraction failed or that is queued for another
  // reason), not only when it is the reason for the hold. (2026-10-09.)
  const annotated = await Promise.all(
    results.map(async (rawRow) => {
      const { raw_fetch_chars, ...rest } = rawRow;
      const row = { ...rest, thin_content: raw_fetch_chars !== null && raw_fetch_chars < THIN_CONTENT_CHARS };
      if (row.status !== "extracted" || !row.extracted_facts) return row;
      const facts = JSON.parse(row.extracted_facts) as ExtractedFacts;
      const existing = row.is_recheck
        ? await env.DB.prepare("SELECT compliance_status FROM tools WHERE domain = ?")
            .bind(row.domain)
            .first<{ compliance_status: string }>()
        : null;
      const result = evaluateAutoPublish(facts, {
        sharedDomain: row.shared_domain === 1,
        isRecheck: row.is_recheck === 1,
        existingStatus: existing?.compliance_status as ReturnType<typeof computeVerdict> | undefined,
        sourcedFromArchive: row.sourced_from_archive === 1,
      });
      // A queued_for_review note (redirect left the domain, source host changed)
      // is the real reason this row is waiting; evaluateAutoPublish can't see it.
      const flagged = row.extraction_error?.startsWith("queued_for_review") ? row.extraction_error : null;
      return { ...row, queue_reason: flagged ?? result.reason };
    })
  );

  return Response.json({ pending_checks: annotated });
}

// Everything both publish paths (human approve and auto-publish) derive from
// a pending check before writing to `tools`, in one place so the two can't
// drift. `factColumns` is in the tools table's column order:
// data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available.
function buildPublishFields(pending: PendingCheckRow) {
  const facts = JSON.parse(pending.extracted_facts as string) as ExtractedFacts;
  const sharedDomain = pending.shared_domain === 1;
  const sourcedFromArchive = pending.sourced_from_archive === 1;
  const verdict = computeVerdict(facts, { sharedDomain });
  const archiveNote = sourcedFromArchive
    ? " (sourced from an archived snapshot, not the live page — the live page blocks automated checks)"
    : "";
  const summary = sharedDomain
    ? "Policy text is shared across multiple company products — not verified as specific to this tool."
    : (facts.relevant_clauses[0] ?? null) && `${facts.relevant_clauses[0]}${archiveNote}`;
  const sourceUrls = JSON.stringify(
    [pending.source_url, sourcedFromArchive ? pending.archived_source_url : null].filter((u): u is string => Boolean(u))
  );
  const nullableBool = (v: boolean | null) => (v === null ? null : Number(v));
  const factColumns = [
    facts.data_retention,
    nullableBool(facts.trains_on_user_data),
    nullableBool(facts.gdpr_mentioned),
    nullableBool(facts.opt_out_available),
  ] as const;

  return { verdict, factColumns, summary, sourceUrls, sharedDomain, sourcedFromArchive };
}

// Shared by the human-driven /approve endpoint and the automatic tier-A
// publish path in check.ts -- one place writes tools + changelog +
// pending_checks status, so "approved" always means the same thing
// regardless of who/what triggered it.
export async function approvePendingCheck(
  env: Env,
  pending: PendingCheckRow,
  opts: { autoPublished: boolean }
): Promise<{ toolId: number; verdict: string }> {
  const { verdict, factColumns, summary, sourceUrls, sharedDomain, sourcedFromArchive } = buildPublishFields(pending);

  const existing = await env.DB.prepare("SELECT id, compliance_status FROM tools WHERE domain = ?")
    .bind(pending.domain)
    .first<ToolRow>();

  let toolId: number;
  if (existing) {
    // Resubmission path: a domain that already has a rating gets updated in
    // place instead of dead-ending on a duplicate-domain conflict.
    await env.DB.prepare(
      `UPDATE tools SET compliance_status = ?, data_retention = ?, trains_on_user_data = ?, gdpr_mentioned = ?,
        opt_out_available = ?, source_urls = ?, verified = 1, summary = ?, shared_domain = ?, auto_published = ?, sourced_from_archive = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
        last_checked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), last_attempt_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), last_check_note = NULL
       WHERE id = ?`
    )
      .bind(
        verdict,
        ...factColumns,
        sourceUrls,
        summary,
        Number(sharedDomain),
        Number(opts.autoPublished),
        Number(sourcedFromArchive),
        existing.id
      )
      .run();
    toolId = existing.id;
  } else {
    const inserted = await env.DB.prepare(
      `INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')) RETURNING id`
    )
      .bind(
        pending.name || pending.domain,
        pending.domain,
        verdict,
        ...factColumns,
        sourceUrls,
        summary,
        Number(sharedDomain),
        Number(opts.autoPublished),
        Number(sourcedFromArchive)
      )
      .first<{ id: number }>();
    if (!inserted) throw new Error("insert_failed");
    toolId = inserted.id;
  }

  // Explicit log entry in addition to whatever the DB trigger already wrote —
  // last build's changelog history got lost when a trigger silently didn't
  // fire, so approval doesn't rely on the trigger alone. Only log when the
  // status actually moved (2026-09-06, Low finding from the concurrency
  // harness): a resubmission/recheck that resolves to the same verdict as
  // before is a legitimate no-op write, not an audit-worthy transition, and
  // logging it anyway on every one of N duplicate submissions is what made
  // the audit trail noisy.
  const statusChanged = existing === null || existing.compliance_status !== verdict;
  if (statusChanged) {
    const note = opts.autoPublished
      ? `auto-published from pending_check #${pending.id}`
      : `approved from pending_check #${pending.id}`;
    await env.DB.prepare(
      "INSERT INTO compliance_changelog (tool_id, old_status, new_status, note) VALUES (?, ?, ?, ?)"
    )
      .bind(toolId, existing?.compliance_status ?? null, verdict, note)
      .run();
  }

  await env.DB.prepare(
    "UPDATE pending_checks SET status = 'approved', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  )
    .bind(pending.id)
    .run();

  return { toolId, verdict };
}

// Race-safe alternative to approvePendingCheck, used ONLY by the automatic
// publish path (check.ts's runExtraction). A human clicking "approve" one
// at a time (handleApprove, above) is never racing itself, so that path
// keeps approvePendingCheck's simpler read-then-write shape unchanged.
//
// The bug this closes (2026-09-06, see DECISIONS_NEEDED.md): two
// concurrently-processed first-time checks of the same brand-new domain
// could each independently decide "nothing published yet, safe to
// auto-publish" and both write -- the loser's *different* verdict would
// silently overwrite the winner's with no human review, exactly the
// outcome evaluateAutoPublish's verdict-flip guard exists to prevent. The
// guard failed there because the caller's "does a verdict already exist"
// read happens once, well before this write -- fine most of the time, but
// stale by the time a slower concurrent sibling finally gets here.
//
// Fix: `freshRead` must be taken by the caller *immediately* before calling
// this, and the actual write is made conditional on that exact snapshot
// still holding -- an INSERT that backs off if the UNIQUE(domain)
// constraint would fire (someone else won), or an UPDATE guarded by `WHERE
// id = ? AND compliance_status = ?` (someone else changed it since we
// looked). Either way, `published: false` means we lost the race in the
// gap between the snapshot and this call -- the caller routes that to the
// human-review queue instead of assuming success or retrying blindly.
export async function tryAutoPublishAtomic(
  env: Env,
  pending: PendingCheckRow,
  freshRead: ToolRow | null
): Promise<{ toolId: number; verdict: string; published: boolean }> {
  const { verdict, factColumns, summary, sourceUrls, sharedDomain, sourcedFromArchive } = buildPublishFields(pending);

  let toolId: number;
  let published: boolean;

  if (freshRead === null) {
    // Believed brand-new. ON CONFLICT DO NOTHING means a concurrent winner's
    // row (if one appeared in the gap since freshRead was taken) is left
    // completely untouched -- we just detect that we lost, via RETURNING
    // giving back no row.
    const inserted = await env.DB.prepare(
      `INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT (domain) DO NOTHING
       RETURNING id`
    )
      .bind(
        pending.name || pending.domain,
        pending.domain,
        verdict,
        ...factColumns,
        sourceUrls,
        summary,
        Number(sharedDomain),
        Number(sourcedFromArchive)
      )
      .first<{ id: number }>();
    published = inserted !== null;
    toolId = inserted?.id ?? -1;
  } else {
    // Believed already published with a specific status. The UPDATE is
    // guarded on that exact status still holding (`WHERE id = ? AND
    // compliance_status = ?`) -- a classic compare-and-swap. If another
    // writer changed it in the gap between our read and this call,
    // meta.changes is 0 and we detect we lost, rather than assuming our
    // write landed.
    //
    // Keep steward-approved text (2026-11-29, Elliot's ruling; drift report in
    // data-updates/2026-11-29-d1-drift/). This branch only runs when the
    // verdict is unchanged (evaluateAutoPublish queues any recheck flip), so
    // the existing wording still fits the badge:
    //   - human-approved rows (auto_published = 0): summary and data_retention
    //     are never touched, a deliberate NULL included;
    //   - auto-published rows: existing text is kept, only a NULL is filled;
    //   - auto_published itself is never changed here, so a recheck can't
    //     re-mark a human-approved row as auto-published.
    // A shared-domain row therefore keeps its approved summary instead of
    // getting the generic line from buildPublishFields. SET expressions read
    // the row's values from before the UPDATE, so `auto_published = 0` below
    // is the pre-existing flag. Bind order is unchanged.
    const result = await env.DB.prepare(
      `UPDATE tools SET compliance_status = ?,
        data_retention = CASE WHEN auto_published = 0 THEN data_retention ELSE COALESCE(data_retention, ?) END,
        trains_on_user_data = ?, gdpr_mentioned = ?,
        opt_out_available = ?, source_urls = ?, verified = 1,
        summary = CASE WHEN auto_published = 0 THEN summary ELSE COALESCE(summary, ?) END,
        shared_domain = ?, auto_published = auto_published, sourced_from_archive = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
        last_checked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), last_attempt_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), last_check_note = NULL
       WHERE id = ? AND compliance_status = ?`
    )
      .bind(
        verdict,
        ...factColumns,
        sourceUrls,
        summary,
        Number(sharedDomain),
        Number(sourcedFromArchive),
        freshRead.id,
        freshRead.compliance_status
      )
      .run();
    published = result.meta.changes > 0;
    toolId = freshRead.id;
  }

  if (!published) {
    return { toolId, verdict, published: false };
  }

  // Same no-op guard as approvePendingCheck's explicit log entry above (2026-09-06
  // Low finding): the compare-and-swap WHERE clause above matches for every
  // concurrent racer as long as the verdict doesn't change value, so without this
  // guard N concurrent duplicate rechecks of an unchanged verdict each log an
  // identical old_status===new_status row.
  const statusChanged = freshRead === null || freshRead.compliance_status !== verdict;
  if (statusChanged) {
    await env.DB.prepare(
      "INSERT INTO compliance_changelog (tool_id, old_status, new_status, note) VALUES (?, ?, ?, ?)"
    )
      .bind(toolId, freshRead?.compliance_status ?? null, verdict, `auto-published from pending_check #${pending.id}`)
      .run();
  }

  await env.DB.prepare(
    "UPDATE pending_checks SET status = 'approved', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  )
    .bind(pending.id)
    .run();

  return { toolId, verdict, published: true };
}

// Deliberately no status check (2026-10-09, Elliot's ruling, item 3 of the
// submit-flow questions in DECISIONS_NEEDED.md): approving an already-approved
// row re-publishes it from that row's facts (the deploy runbook's hancocyber.com
// re-approve relies on this to apply a rule change), and approving a rejected
// row publishes it (a change of mind). Both are intentional; don't add a guard.
export async function handleApprove(env: Env, id: number): Promise<Response> {
  const pending = await env.DB.prepare(
    `SELECT id, domain, name, is_recheck, status, source_url, extracted_facts, shared_domain, sourced_from_archive, archived_source_url
     FROM pending_checks WHERE id = ?`
  )
    .bind(id)
    .first<PendingCheckRow>();

  if (!pending) {
    return Response.json({ error: "pending_check_not_found" }, { status: 404 });
  }
  if (!pending.extracted_facts) {
    return Response.json({ error: "not_yet_extracted" }, { status: 400 });
  }

  const { toolId, verdict } = await approvePendingCheck(env, pending, { autoPublished: false });

  return Response.json({ tool_id: toolId, domain: pending.domain, compliance_status: verdict });
}

export async function handleReject(env: Env, id: number): Promise<Response> {
  const result = await env.DB.prepare(
    "UPDATE pending_checks SET status = 'rejected', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND status != 'approved'"
  )
    .bind(id)
    .run();

  if (result.meta.changes === 0) {
    return Response.json({ error: "pending_check_not_found_or_already_approved" }, { status: 404 });
  }
  return Response.json({ pending_check_id: id, status: "rejected" });
}

// Demotes a published tool to `unrated` with a written reason and an audit
// trail (Elliot, 2026-09-19). Until this existed the only way to take back a
// badge that turned out to be unsupported was a hand-written remote database
// command. The stored training facts are cleared because "unrated" means we
// don't know, and a leftover "trains: No" beside it is exactly the
// contradiction a reader would notice; the old values go into the changelog
// note so it can be undone. A later recheck that computes a different verdict
// queues for review (the flip rule), so nothing re-promotes it automatically.
export async function handleDemote(request: Request, env: Env, id: number): Promise<Response> {
  let reason: string | null = null;
  try {
    const body = (await request.json()) as { reason?: unknown } | null;
    reason = cleanText(body?.reason, 300);
  } catch {
    // fall through: a missing or malformed body is the same as no reason
  }
  if (!reason) {
    return Response.json({ error: "reason_required" }, { status: 400 });
  }

  const tool = await env.DB.prepare(
    "SELECT id, domain, compliance_status, trains_on_user_data, opt_out_available, summary FROM tools WHERE id = ?"
  )
    .bind(id)
    .first<{
      id: number;
      domain: string;
      compliance_status: string;
      trains_on_user_data: number | null;
      opt_out_available: number | null;
      summary: string | null;
    }>();
  if (!tool) {
    return Response.json({ error: "tool_not_found" }, { status: 404 });
  }
  if (tool.compliance_status === "unrated") {
    return Response.json({ error: "already_unrated" }, { status: 409 });
  }

  // Compare-and-swap on the status we just read, like the auto-publish path:
  // if someone changed it in the meantime, don't overwrite blindly.
  const result = await env.DB.prepare(
    `UPDATE tools SET compliance_status = 'unrated', trains_on_user_data = NULL, opt_out_available = NULL, summary = NULL,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
     WHERE id = ? AND compliance_status = ?`
  )
    .bind(tool.id, tool.compliance_status)
    .run();
  if (result.meta.changes === 0) {
    return Response.json({ error: "status_changed_meanwhile" }, { status: 409 });
  }

  const oldSummary = cleanText(tool.summary, 120);
  const was = `was ${tool.compliance_status}, trains=${tool.trains_on_user_data ?? "null"}, opt_out=${tool.opt_out_available ?? "null"}${oldSummary ? `, summary="${oldSummary}"` : ""}`;
  await env.DB.prepare("INSERT INTO compliance_changelog (tool_id, old_status, new_status, note) VALUES (?, ?, 'unrated', ?)")
    .bind(tool.id, tool.compliance_status, `demoted by admin: ${reason} (${was})`)
    .run();

  return Response.json({ tool_id: tool.id, domain: tool.domain, old_status: tool.compliance_status, new_status: "unrated" });
}

// ---------------------------------------------------------------------------
// Challenge log (2 Dec 2026, Elliot's spec). A private record of questions
// raised with a vendor about its card and what came of them. Every row is
// entered by Elliot himself, one at a time or by CSV import, through the
// admin-token routes below. Deliberately:
//   - no AI step, cron, queue or email handler reads or writes challenge_log
//     (challengeLog.test.ts scans backend/src so only this file touches it);
//   - it lives in the main DB, never in the outreach D1 (OUTREACH_DB);
//   - nothing here feeds computeVerdict, tools.json or the open dataset. The
//     only exit is opt-in and off by default: PP_VENDOR_FEEDBACK=1 in
//     scripts/generate-tools-json.mjs copies the latest confirmed/corrected
//     outcome and its date onto the tool card. Nothing else leaves the table.
// Migration: migrations/2026-12-02-add-challenge-log.sql.
// ---------------------------------------------------------------------------

export const CHALLENGE_OUTCOMES = ["confirmed", "corrected", "disputed", "no_reply"] as const;
export type ChallengeOutcome = (typeof CHALLENGE_OUTCOMES)[number];
export const CHALLENGE_FORM_PATH = "/v1/admin/challenges/form";

export interface ChallengeFields {
  tool_key: string;
  date_raised: string;
  question: string;
  contacted_role_address: string | null;
  outcome: ChallengeOutcome;
  outcome_date: string | null;
  change_made: string | null;
  notes: string | null;
}

const CHALLENGE_COLUMNS = [
  "tool_key",
  "date_raised",
  "question",
  "contacted_role_address",
  "outcome",
  "outcome_date",
  "change_made",
  "notes",
] as const;
const CHALLENGE_MAX = { question: 2000, change_made: 1000, notes: 4000, contacted_role_address: 254 } as const;
const CATALOGUE_KEY_RE = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const ROLE_ADDRESS_RE = /^[^\s@<>"',;]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const IMPORT_MAX_BYTES = 256 * 1024;
const IMPORT_MAX_ROWS = 1000;

function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const blankToNull = (v: unknown) => (v === undefined || v === null || (typeof v === "string" && v.trim() === "") ? null : v);

/**
 * Validates and normalises one challenge entry. `raw` is a full set of fields
 * (for an update, the stored row with the changes laid over it). Returns the
 * clean value or every problem found, never a partial write.
 */
export function validateChallenge(raw: Record<string, unknown>): { value: ChallengeFields | null; errors: string[] } {
  const errors: string[] = [];
  const key = typeof raw.tool_key === "string" ? raw.tool_key.trim().toLowerCase() : "";
  if (!CATALOGUE_KEY_RE.test(key)) errors.push("tool_key must be a catalogue key (a lower-case domain, e.g. v0.app)");

  const dateRaised = typeof raw.date_raised === "string" ? raw.date_raised.trim() : "";
  if (!isIsoDate(dateRaised)) errors.push("date_raised must be a date, YYYY-MM-DD");

  const question = cleanText(raw.question, CHALLENGE_MAX.question);
  if (!question) errors.push("question is required");
  if (typeof raw.question === "string" && [...raw.question.trim()].length > CHALLENGE_MAX.question) errors.push(`question is longer than ${CHALLENGE_MAX.question} characters`);

  let address: string | null = null;
  const rawAddress = blankToNull(raw.contacted_role_address);
  if (rawAddress !== null) {
    address = typeof rawAddress === "string" ? rawAddress.trim().toLowerCase() : "";
    if (address.length > CHALLENGE_MAX.contacted_role_address || !ROLE_ADDRESS_RE.test(address)) {
      errors.push("contacted_role_address must be one email address (a role mailbox such as privacy@vendor.com)");
    }
  }

  const rawOutcome = blankToNull(raw.outcome) ?? "no_reply";
  const outcome = typeof rawOutcome === "string" ? (rawOutcome.trim().toLowerCase() as ChallengeOutcome) : ("" as ChallengeOutcome);
  if (!CHALLENGE_OUTCOMES.includes(outcome)) errors.push(`outcome must be one of ${CHALLENGE_OUTCOMES.join(", ")}`);

  let outcomeDate: string | null = null;
  const rawOutcomeDate = blankToNull(raw.outcome_date);
  if (rawOutcomeDate !== null) {
    outcomeDate = typeof rawOutcomeDate === "string" ? rawOutcomeDate.trim() : "";
    if (!isIsoDate(outcomeDate)) errors.push("outcome_date must be a date, YYYY-MM-DD");
    else if (isIsoDate(dateRaised) && outcomeDate < dateRaised) errors.push("outcome_date is before date_raised");
  }
  if (outcome !== "no_reply" && CHALLENGE_OUTCOMES.includes(outcome) && outcomeDate === null) {
    errors.push(`outcome "${outcome}" needs an outcome_date`);
  }

  const optional = (field: "change_made" | "notes") => {
    const v = blankToNull(raw[field]);
    if (v === null) return null;
    if (typeof v !== "string") {
      errors.push(`${field} must be text`);
      return null;
    }
    if ([...v.trim()].length > CHALLENGE_MAX[field]) errors.push(`${field} is longer than ${CHALLENGE_MAX[field]} characters`);
    return cleanText(v, CHALLENGE_MAX[field]);
  };
  const changeMade = optional("change_made");
  const notes = optional("notes");

  if (errors.length) return { value: null, errors };
  return {
    value: {
      tool_key: key,
      date_raised: dateRaised,
      question: question!,
      contacted_role_address: address,
      outcome,
      outcome_date: outcomeDate,
      change_made: changeMade,
      notes,
    },
    errors: [],
  };
}

interface ChallengeRow extends ChallengeFields {
  id: number;
  created_at: string;
  updated_at: string;
}

const CHALLENGE_SELECT =
  "SELECT id, tool_key, date_raised, question, contacted_role_address, outcome, outcome_date, change_made, notes, created_at, updated_at FROM challenge_log";
const CHALLENGE_INSERT =
  "INSERT INTO challenge_log (tool_key, date_raised, question, contacted_role_address, outcome, outcome_date, change_made, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
const CHALLENGE_UPDATE =
  "UPDATE challenge_log SET tool_key = ?, date_raised = ?, question = ?, contacted_role_address = ?, outcome = ?, outcome_date = ?, change_made = ?, notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?";
const challengeBinds = (v: ChallengeFields) => CHALLENGE_COLUMNS.map((c) => v[c]);

async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// GET /v1/admin/challenges[?tool_key=...]
export async function handleListChallenges(env: Env, url: URL): Promise<Response> {
  const key = url.searchParams.get("tool_key")?.trim().toLowerCase();
  const stmt = key
    ? env.DB.prepare(`${CHALLENGE_SELECT} WHERE tool_key = ? ORDER BY date_raised DESC, id DESC`).bind(key)
    : env.DB.prepare(`${CHALLENGE_SELECT} ORDER BY date_raised DESC, id DESC`);
  const { results } = await stmt.all<ChallengeRow>();
  return Response.json({ challenges: results }, { headers: { "Cache-Control": "no-store" } });
}

// POST /v1/admin/challenges  (JSON body, one entry)
export async function handleCreateChallenge(request: Request, env: Env): Promise<Response> {
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "json_object_required" }, { status: 400 });
  const { value, errors } = validateChallenge(body);
  if (!value) return Response.json({ error: "invalid", details: errors }, { status: 400 });
  const row = await env.DB.prepare(`${CHALLENGE_INSERT} RETURNING id`).bind(...challengeBinds(value)).first<{ id: number }>();
  if (!row) return Response.json({ error: "insert_failed" }, { status: 500 });
  return Response.json({ id: row.id, ...value }, { status: 201 });
}

// POST /v1/admin/challenges/:id  (JSON body, only the fields to change)
export async function handleUpdateChallenge(request: Request, env: Env, id: number): Promise<Response> {
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "json_object_required" }, { status: 400 });
  const unknown = Object.keys(body).filter((k) => !(CHALLENGE_COLUMNS as readonly string[]).includes(k));
  if (unknown.length) return Response.json({ error: "invalid", details: [`unknown field(s): ${unknown.join(", ")}`] }, { status: 400 });
  const existing = await env.DB.prepare(`${CHALLENGE_SELECT} WHERE id = ?`).bind(id).first<ChallengeRow>();
  if (!existing) return Response.json({ error: "challenge_not_found" }, { status: 404 });
  const { value, errors } = validateChallenge({ ...existing, ...body });
  if (!value) return Response.json({ error: "invalid", details: errors }, { status: 400 });
  await env.DB.prepare(CHALLENGE_UPDATE).bind(...challengeBinds(value), id).run();
  return Response.json({ id, ...value });
}

/** RFC 4180 CSV: quoted fields, "" escapes, CRLF or LF rows, optional BOM. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("unterminated quoted field");
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

// POST /v1/admin/challenges/import[?dry_run=1]  (text/csv body)
// Header row names the columns (any order): tool_key, date_raised, question
// are required; contacted_role_address, outcome, outcome_date, change_made,
// notes optional; `id` optional. A row with an id updates that entry (columns
// left out of the file are kept; an empty cell clears an optional field); a
// row without one adds a new entry. Every row is validated before anything is
// written, and the writes go in one D1 batch, so it's all or nothing.
export async function handleImportChallenges(request: Request, env: Env, url: URL): Promise<Response> {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > IMPORT_MAX_BYTES) {
    return Response.json({ error: "too_large", details: [`CSV over ${IMPORT_MAX_BYTES / 1024} KB`] }, { status: 413 });
  }
  let rows: string[][];
  try {
    rows = parseCsv(text);
  } catch (e) {
    return Response.json({ error: "invalid_csv", details: [(e as Error).message] }, { status: 400 });
  }
  if (rows.length < 2) return Response.json({ error: "invalid_csv", details: ["need a header row and at least one entry"] }, { status: 400 });
  if (rows.length - 1 > IMPORT_MAX_ROWS) return Response.json({ error: "too_large", details: [`more than ${IMPORT_MAX_ROWS} rows`] }, { status: 413 });

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const allowed = new Set<string>(["id", ...CHALLENGE_COLUMNS]);
  const headerErrors: string[] = [];
  const unknownCols = header.filter((h) => !allowed.has(h));
  if (unknownCols.length) headerErrors.push(`unknown column(s): ${unknownCols.join(", ")}`);
  const dupes = header.filter((h, i) => header.indexOf(h) !== i);
  if (dupes.length) headerErrors.push(`duplicate column(s): ${[...new Set(dupes)].join(", ")}`);
  if (headerErrors.length) return Response.json({ error: "invalid_csv", details: headerErrors }, { status: 400 });

  const errors: string[] = [];
  const plan: { line: number; action: "insert" | "update"; id?: number; value: ChallengeFields }[] = [];
  const seenIds = new Set<number>();
  for (let r = 1; r < rows.length; r++) {
    const line = r + 1;
    const cells = rows[r];
    if (cells.length !== header.length) {
      errors.push(`line ${line}: ${cells.length} cells, header has ${header.length}`);
      continue;
    }
    const rec: Record<string, string> = Object.fromEntries(header.map((h, i) => [h, cells[i]]));
    const idText = (rec.id ?? "").trim();
    delete rec.id;
    if (idText) {
      if (!/^\d+$/.test(idText)) {
        errors.push(`line ${line}: id must be a whole number`);
        continue;
      }
      const id = Number(idText);
      if (seenIds.has(id)) {
        errors.push(`line ${line}: id ${id} appears more than once`);
        continue;
      }
      seenIds.add(id);
      const existing = await env.DB.prepare(`${CHALLENGE_SELECT} WHERE id = ?`).bind(id).first<ChallengeRow>();
      if (!existing) {
        errors.push(`line ${line}: no entry with id ${id}`);
        continue;
      }
      const { value, errors: e } = validateChallenge({ ...existing, ...rec });
      if (!value) errors.push(...e.map((m) => `line ${line}: ${m}`));
      else plan.push({ line, action: "update", id, value });
    } else {
      for (const req of ["tool_key", "date_raised", "question"]) if (!header.includes(req)) errors.push(`line ${line}: ${req} column is required for a new entry`);
      const { value, errors: e } = validateChallenge(rec);
      if (!value) errors.push(...e.map((m) => `line ${line}: ${m}`));
      else plan.push({ line, action: "insert", value });
    }
  }
  if (errors.length) return Response.json({ error: "invalid", details: [...new Set(errors)], written: 0 }, { status: 400 });

  const summary = { inserted: plan.filter((p) => p.action === "insert").length, updated: plan.filter((p) => p.action === "update").length };
  if (url.searchParams.get("dry_run") === "1") return Response.json({ dry_run: true, ...summary, rows: plan });

  await env.DB.batch(
    plan.map((p) =>
      p.action === "insert"
        ? env.DB.prepare(CHALLENGE_INSERT).bind(...challengeBinds(p.value))
        : env.DB.prepare(CHALLENGE_UPDATE).bind(...challengeBinds(p.value), p.id!)
    )
  );
  return Response.json({ dry_run: false, ...summary });
}

/** Content-Security-Policy for the admin form page only (every other response keeps the API lock-down CSP). */
export function challengeFormCsp(nonce: string): string {
  return `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`;
}

// GET /v1/admin/challenges/form. A static page: it holds no data and no
// secret, so a browser can open it without the token header. Every read and
// write it makes goes to the routes above with the admin token Elliot types
// into it (kept in a page variable, never stored), so the data stays behind
// the same admin auth as every other admin route. All values are written
// with textContent, never as HTML.
export function handleChallengeForm(): Response {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const nonce = btoa(String.fromCharCode(...bytes));
  return new Response(challengeFormHtml(nonce), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": challengeFormCsp(nonce),
    },
  });
}

function challengeFormHtml(nonce: string): string {
  // Blank first: a new entry then defaults to no_reply, and an update leaves the outcome as it is.
  const outcomes = `<option value="">(no change / no_reply)</option>${CHALLENGE_OUTCOMES.map((o) => `<option>${o}</option>`).join("")}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin: challenge log</title>
<style nonce="${nonce}">
body{font:15px/1.4 system-ui,sans-serif;max-width:60rem;margin:1.5rem auto;padding:0 1rem}
fieldset{margin:0 0 1.2rem;border:1px solid #ccc}label{display:block;margin:.35rem 0}
input,select,textarea{font:inherit;width:100%;box-sizing:border-box}textarea{min-height:4rem}
button{font:inherit;margin-top:.4rem}table{border-collapse:collapse;width:100%;font-size:13px}
td,th{border-bottom:1px solid #ddd;padding:.25rem .4rem;text-align:left;vertical-align:top}
.tick{width:auto}#out{white-space:pre-wrap;background:#f6f6f6;padding:.5rem;min-height:1.5rem}
</style></head><body>
<h1>Challenge log (private)</h1>
<p>Entries are typed in by you. Nothing here is public, and nothing reads vendor replies automatically.</p>
<fieldset><legend>Admin token</legend><label>Token <input id="token" type="password" autocomplete="off"></label></fieldset>
<fieldset><legend>Entries</legend>
<label>Tool key (blank for all) <input id="filter" placeholder="v0.app"></label><button id="load" type="button">Load</button>
<table><thead><tr><th>id</th><th>tool_key</th><th>raised</th><th>question</th><th>contacted</th><th>outcome</th><th>outcome date</th><th>change made</th><th>notes</th></tr></thead><tbody id="rows"></tbody></table>
</fieldset>
<fieldset><legend>Add an entry, or update one (fill in id)</legend>
<label>id (only to update an existing entry) <input id="f-id" inputmode="numeric"></label>
<label>tool_key <input id="f-tool_key" placeholder="v0.app"></label>
<label>date_raised <input id="f-date_raised" type="date"></label>
<label>question <textarea id="f-question"></textarea></label>
<label>contacted_role_address <input id="f-contacted_role_address" placeholder="privacy@vendor.com"></label>
<label>outcome <select id="f-outcome">${outcomes}</select></label>
<label>outcome_date <input id="f-outcome_date" type="date"></label>
<label>change_made <textarea id="f-change_made"></textarea></label>
<label>notes <textarea id="f-notes"></textarea></label>
<button id="save" type="button">Save</button>
</fieldset>
<fieldset><legend>CSV import</legend>
<p>Header row: tool_key,date_raised,question,contacted_role_address,outcome,outcome_date,change_made,notes (and optionally id, to update). All rows are checked first; nothing is written if any row is wrong.</p>
<label>CSV file <input id="csv" type="file" accept=".csv,text/csv"></label>
<label><input id="dry" type="checkbox" checked class="tick"> Dry run (check only)</label>
<button id="import" type="button">Import</button>
</fieldset>
<div id="out" role="status"></div>
<script nonce="${nonce}">
(function () {
  "use strict";
  var FIELDS = ${JSON.stringify(CHALLENGE_COLUMNS)};
  var $ = function (id) { return document.getElementById(id); };
  var out = function (v) { $("out").textContent = typeof v === "string" ? v : JSON.stringify(v, null, 2); };
  function api(method, path, body, type) {
    var token = $("token").value;
    if (!token) { out("Enter the admin token first."); return Promise.reject(new Error("no token")); }
    var headers = { "X-Admin-Token": token };
    if (body !== undefined) headers["Content-Type"] = type || "application/json";
    return fetch(path, { method: method, headers: headers, body: body, credentials: "omit", cache: "no-store" })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); });
  }
  function load() {
    var key = $("filter").value.trim();
    api("GET", "/v1/admin/challenges" + (key ? "?tool_key=" + encodeURIComponent(key) : "")).then(function (r) {
      if (!r.ok) { out(r.body); return; }
      var tbody = $("rows");
      while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
      r.body.challenges.forEach(function (c) {
        var tr = document.createElement("tr");
        ["id"].concat(FIELDS).forEach(function (f) {
          var td = document.createElement("td");
          td.textContent = c[f] == null ? "" : String(c[f]);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      out(r.body.challenges.length + " entr" + (r.body.challenges.length === 1 ? "y" : "ies"));
    }).catch(function () {});
  }
  $("load").addEventListener("click", load);
  $("save").addEventListener("click", function () {
    var id = $("f-id").value.trim();
    var body = {};
    FIELDS.forEach(function (f) { var v = $("f-" + f).value; if (!id || v !== "") body[f] = v; });
    api("POST", "/v1/admin/challenges" + (id ? "/" + encodeURIComponent(id) : ""), JSON.stringify(body)).then(function (r) { out(r.body); if (r.ok) load(); }).catch(function () {});
  });
  $("import").addEventListener("click", function () {
    var file = $("csv").files[0];
    if (!file) { out("Choose a CSV file."); return; }
    file.text().then(function (text) {
      return api("POST", "/v1/admin/challenges/import" + ($("dry").checked ? "?dry_run=1" : ""), text, "text/csv");
    }).then(function (r) { out(r.body); if (r.ok && !r.body.dry_run) load(); }).catch(function () {});
  });
})();
</script></body></html>`;
}
