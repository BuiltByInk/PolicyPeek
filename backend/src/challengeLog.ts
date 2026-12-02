// Challenge log (2 Dec 2026, Elliot): a private record of questions Elliot puts
// to AI vendors about their PolicyPeek cards, and what came back.
//
// Hard rules:
//   * Elliot enters every row and every outcome himself, through the admin form
//     or CSV import below. No AI, automation, cron or code path reads outreach
//     replies or writes to this table. Nothing here is called from check.ts,
//     recheck.ts, the cron dispatcher or the outreach code.
//   * Separate from the outreach database: only env.DB (policypeek-db) is used.
//   * Private: no public route reads it, and it is never written to tools.json,
//     the open dataset or llms.txt.
//   * Contacts are role addresses only (privacy@, legal@ ...), never a named person.
//
// Routes (all admin-only; wired in index.ts):
//   GET  /v1/admin/challenge-log               X-Admin-Token. JSON list; ?format=csv for a CSV export.
//   POST /v1/admin/challenge-log               X-Admin-Token. JSON body: one new row.
//   POST /v1/admin/challenge-log/:id/outcome   X-Admin-Token. JSON {outcome, outcome_date, change_made?, notes?}.
//   POST /v1/admin/challenge-log/import        X-Admin-Token. text/csv body. All rows or none.
//   GET  /v1/admin/challenge-log/form          Basic auth (password = admin token). HTML form, no JavaScript.
//   POST /v1/admin/challenge-log/form          Basic auth + same-origin. Form actions: add | outcome | import.
import type { Env } from "./index";

export const CHALLENGE_FORM_PATH = "/v1/admin/challenge-log/form";
export const OUTCOMES = ["confirmed", "corrected", "disputed", "no_reply"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const CSV_COLUMNS = ["tool_key", "date_raised", "question", "contacted_role_address", "outcome", "outcome_date", "change_made", "notes"] as const;
export const MAX_IMPORT_ROWS = 500;

/** Local parts accepted as role addresses. Anything else (e.g. jane.smith@) is refused. */
export const ROLE_LOCAL_PARTS = [
  "privacy", "legal", "support", "dpo", "dataprotection", "data-protection", "gdpr", "compliance",
  "security", "trust", "help", "hello", "info", "contact", "feedback",
] as const;

export interface ChallengeInput {
  tool_key: string;
  date_raised: string;
  question: string;
  contacted_role_address: string | null;
  outcome: Outcome | null;
  outcome_date: string | null;
  change_made: string | null;
  notes: string | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DOMAIN = /^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

function realDay(s: string): boolean {
  if (!DAY.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const opt = (v: unknown): string | null => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
};

/** A role address on an allowlisted local part, or the reason it isn't one. */
export function checkRoleAddress(addr: string): string | null {
  const m = /^([^@\s]+)@([^@\s]+\.[^@\s]+)$/.exec(addr);
  if (!m) return "contacted_role_address is not an email address";
  if (!(ROLE_LOCAL_PARTS as readonly string[]).includes(m[1].toLowerCase())) {
    return `contacted_role_address must be a role address (${ROLE_LOCAL_PARTS.join("@, ")}@), not a person`;
  }
  return null;
}

/** Validate one row. Returns the cleaned row or a list of problems (never throws). */
export function validateChallenge(raw: Record<string, unknown>, today = new Date().toISOString().slice(0, 10)): { row: ChallengeInput } | { errors: string[] } {
  const errors: string[] = [];
  const tool_key = (opt(raw.tool_key) ?? "").toLowerCase();
  const date_raised = opt(raw.date_raised) ?? "";
  const question = opt(raw.question) ?? "";
  const contacted_role_address = opt(raw.contacted_role_address)?.toLowerCase() ?? null;
  const outcomeRaw = opt(raw.outcome);
  const outcome_date = opt(raw.outcome_date);
  const change_made = opt(raw.change_made);
  const notes = opt(raw.notes);

  if (!DOMAIN.test(tool_key)) errors.push("tool_key must be the card's domain, e.g. jasper.ai");
  if (!realDay(date_raised)) errors.push("date_raised must be a real date, YYYY-MM-DD");
  else if (date_raised > today) errors.push("date_raised is in the future");
  if (!question) errors.push("question is required");
  else if (question.length > 2000) errors.push("question is over 2000 characters");
  if (contacted_role_address) {
    const e = checkRoleAddress(contacted_role_address);
    if (e) errors.push(e);
  }
  let outcome: Outcome | null = null;
  if (outcomeRaw !== null) {
    if (!(OUTCOMES as readonly string[]).includes(outcomeRaw)) errors.push(`outcome must be one of ${OUTCOMES.join(", ")}`);
    else outcome = outcomeRaw as Outcome;
  }
  if ((outcomeRaw === null) !== (outcome_date === null)) errors.push("outcome and outcome_date go together: give both or neither");
  if (outcome_date !== null) {
    if (!realDay(outcome_date)) errors.push("outcome_date must be a real date, YYYY-MM-DD");
    else if (outcome_date > today) errors.push("outcome_date is in the future");
    else if (realDay(date_raised) && outcome_date < date_raised) errors.push("outcome_date is before date_raised");
  }
  if (change_made && change_made.length > 2000) errors.push("change_made is over 2000 characters");
  if (notes && notes.length > 4000) errors.push("notes is over 4000 characters");
  if (errors.length) return { errors };
  return { row: { tool_key, date_raised, question, contacted_role_address, outcome, outcome_date, change_made, notes } };
}

/** Minimal RFC 4180 CSV parser: quoted fields, "" escapes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let i = 0;
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  while (i < s.length) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i += 2; continue; }
      if (c === '"') { quoted = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"' && field === "") { quoted = true; i++; continue; }
    if (c === ",") { row.push(field); field = ""; i++; continue; }
    if (c === "\r" && s[i + 1] === "\n") { i++; continue; }
    if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; i++; continue; }
    field += c; i++;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Leading =,+,-,@ would run as a formula in a spreadsheet: prefix with a quote.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Validate a whole CSV. All rows or nothing: any error rejects the import. */
export function validateCsv(text: string, today?: string): { rows: ChallengeInput[] } | { errors: string[] } {
  const table = parseCsv(text);
  if (!table.length) return { errors: ["the CSV is empty"] };
  const header = table[0].map((h) => h.trim().toLowerCase());
  if (header.join(",") !== CSV_COLUMNS.join(",")) return { errors: [`the header must be exactly: ${CSV_COLUMNS.join(",")}`] };
  const body = table.slice(1);
  if (!body.length) return { errors: ["the CSV has a header but no rows"] };
  if (body.length > MAX_IMPORT_ROWS) return { errors: [`at most ${MAX_IMPORT_ROWS} rows per import`] };
  const rows: ChallengeInput[] = [];
  const errors: string[] = [];
  body.forEach((cells, i) => {
    if (cells.length !== CSV_COLUMNS.length) { errors.push(`row ${i + 2}: expected ${CSV_COLUMNS.length} columns, got ${cells.length}`); return; }
    const r = validateChallenge(Object.fromEntries(CSV_COLUMNS.map((c, j) => [c, cells[j]])), today);
    if ("errors" in r) errors.push(...r.errors.map((e) => `row ${i + 2}: ${e}`));
    else rows.push(r.row);
  });
  return errors.length ? { errors } : { rows };
}

// ---------------------------------------------------------------- database

// The INSERT only lands if the card exists in the catalogue right now.
const INSERT_SQL = `INSERT INTO challenge_log (tool_key, date_raised, question, contacted_role_address, outcome, outcome_date, change_made, notes)
  SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE EXISTS (SELECT 1 FROM tools WHERE domain = ?1)`;
const bindRow = (r: ChallengeInput) => [r.tool_key, r.date_raised, r.question, r.contacted_role_address, r.outcome, r.outcome_date, r.change_made, r.notes];

async function unknownTools(env: Env, keys: string[]): Promise<string[]> {
  const uniq = [...new Set(keys)];
  const missing: string[] = [];
  for (const k of uniq) {
    const hit = await env.DB.prepare("SELECT 1 AS ok FROM tools WHERE domain = ?").bind(k).first();
    if (!hit) missing.push(k);
  }
  return missing;
}

export async function addChallenge(env: Env, raw: Record<string, unknown>): Promise<{ status: number; body: Record<string, unknown> }> {
  const v = validateChallenge(raw);
  if ("errors" in v) return { status: 400, body: { error: "invalid", details: v.errors } };
  const res = await env.DB.prepare(INSERT_SQL).bind(...bindRow(v.row)).run();
  if (!res.meta?.changes) return { status: 400, body: { error: "invalid", details: [`no card with tool_key ${v.row.tool_key}`] } };
  return { status: 201, body: { added: 1 } };
}

export async function recordOutcome(env: Env, id: number, raw: Record<string, unknown>): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!Number.isInteger(id) || id < 1) return { status: 400, body: { error: "invalid", details: ["id must be a positive whole number"] } };
  const cur = await env.DB.prepare("SELECT id, tool_key, date_raised, question, contacted_role_address FROM challenge_log WHERE id = ?").bind(id).first<Record<string, unknown>>();
  if (!cur) return { status: 404, body: { error: "not_found" } };
  if (opt(raw.outcome) === null) return { status: 400, body: { error: "invalid", details: ["outcome is required"] } };
  const v = validateChallenge({ ...cur, outcome: raw.outcome, outcome_date: raw.outcome_date, change_made: raw.change_made, notes: raw.notes });
  if ("errors" in v) return { status: 400, body: { error: "invalid", details: v.errors } };
  await env.DB.prepare(
    "UPDATE challenge_log SET outcome = ?, outcome_date = ?, change_made = ?, notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?",
  ).bind(v.row.outcome, v.row.outcome_date, v.row.change_made, v.row.notes, id).run();
  return { status: 200, body: { updated: id } };
}

export async function importCsv(env: Env, text: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const v = validateCsv(text);
  if ("errors" in v) return { status: 400, body: { error: "invalid", details: v.errors } };
  const missing = await unknownTools(env, v.rows.map((r) => r.tool_key));
  if (missing.length) return { status: 400, body: { error: "invalid", details: missing.map((k) => `no card with tool_key ${k}`) } };
  // D1 batch is one transaction: every row lands or none do.
  await env.DB.batch(v.rows.map((r) => env.DB.prepare(INSERT_SQL).bind(...bindRow(r))));
  return { status: 201, body: { added: v.rows.length } };
}

export interface ChallengeRow extends ChallengeInput { id: number; created_at: string; updated_at: string }

export async function listChallenges(env: Env): Promise<ChallengeRow[]> {
  const r = await env.DB.prepare("SELECT * FROM challenge_log ORDER BY date_raised DESC, id DESC").all<ChallengeRow>();
  return r.results ?? [];
}

export function toCsv(rows: ChallengeRow[]): string {
  const cols = ["id", ...CSV_COLUMNS, "created_at", "updated_at"] as const;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell((r as unknown as Record<string, unknown>)[c])).join(","))].join("\r\n") + "\r\n";
}

// ---------------------------------------------------------------- JSON handlers

const NO_STORE = { "Cache-Control": "no-store" };
const json = (r: { status: number; body: Record<string, unknown> }) => Response.json(r.body, { status: r.status, headers: NO_STORE });

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await request.json();
    return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function handleChallengeApi(request: Request, env: Env, path: string): Promise<Response> {
  if (path === "/v1/admin/challenge-log" && request.method === "GET") {
    const rows = await listChallenges(env);
    if (new URL(request.url).searchParams.get("format") === "csv") {
      return new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", ...NO_STORE } });
    }
    return Response.json({ rows }, { headers: NO_STORE });
  }
  if (path === "/v1/admin/challenge-log" && request.method === "POST") {
    const body = await readJson(request);
    return json(body ? await addChallenge(env, body) : { status: 400, body: { error: "invalid", details: ["body must be a JSON object"] } });
  }
  if (path === "/v1/admin/challenge-log/import" && request.method === "POST") {
    const text = await request.text();
    if (text.length > 1_000_000) return json({ status: 413, body: { error: "too_large" } });
    return json(await importCsv(env, text));
  }
  const m = path.match(/^\/v1\/admin\/challenge-log\/(\d+)\/outcome$/);
  if (m && request.method === "POST") {
    const body = await readJson(request);
    return json(body ? await recordOutcome(env, Number(m[1]), body) : { status: 400, body: { error: "invalid", details: ["body must be a JSON object"] } });
  }
  return Response.json({ error: "not_found" }, { status: 404 });
}

// ---------------------------------------------------------------- HTML form (no JavaScript)

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Form POSTs must come from this same origin (CSRF guard: Basic auth is sent automatically by the browser). */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("Origin");
  if (!origin) return site === "same-origin";
  return origin === new URL(request.url).origin;
}

export function renderForm(rows: ChallengeRow[], message: { ok: boolean; text: string[] } | null): string {
  const outcomeOpts = (sel: string | null) => [`<option value="">open (no outcome yet)</option>`, ...OUTCOMES.map((o) => `<option value="${o}"${o === sel ? " selected" : ""}>${o}</option>`)].join("");
  const msg = message
    ? `<div role="status"><strong>${message.ok ? "Saved" : "Not saved"}</strong><ul>${message.text.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`
    : "";
  const table = rows.length
    ? `<table><thead><tr><th>id</th><th>tool</th><th>raised</th><th>question</th><th>contacted</th><th>outcome</th><th>outcome date</th><th>change made</th><th>notes</th></tr></thead><tbody>${rows
        .map((r) => `<tr><td>${r.id}</td><td>${esc(r.tool_key)}</td><td>${esc(r.date_raised)}</td><td>${esc(r.question)}</td><td>${esc(r.contacted_role_address)}</td><td>${esc(r.outcome ?? "open")}</td><td>${esc(r.outcome_date)}</td><td>${esc(r.change_made)}</td><td>${esc(r.notes)}</td></tr>`)
        .join("")}</tbody></table>`
    : "<p>No challenges logged yet.</p>";
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Challenge log (admin)</title></head>
<body>
<h1>Challenge log</h1>
<p>Private. You enter every row and outcome yourself. Contacts must be role addresses (${ROLE_LOCAL_PARTS.map((p) => `${p}@`).join(", ")}).</p>
${msg}
<h2>Log a new challenge</h2>
<form method="post" action="${CHALLENGE_FORM_PATH}">
<input type="hidden" name="action" value="add">
<p><label>Tool key (card domain) <input name="tool_key" required placeholder="jasper.ai"></label></p>
<p><label>Date raised <input name="date_raised" type="date" required></label></p>
<p><label>Question <textarea name="question" required maxlength="2000" rows="3" cols="60"></textarea></label></p>
<p><label>Contacted role address <input name="contacted_role_address" type="email" placeholder="privacy@vendor.com"></label></p>
<p><label>Outcome <select name="outcome">${outcomeOpts(null)}</select></label> <label>Outcome date <input name="outcome_date" type="date"></label></p>
<p><label>Change made <textarea name="change_made" maxlength="2000" rows="2" cols="60"></textarea></label></p>
<p><label>Notes <textarea name="notes" maxlength="4000" rows="2" cols="60"></textarea></label></p>
<p><button type="submit">Save challenge</button></p>
</form>
<h2>Record an outcome</h2>
<form method="post" action="${CHALLENGE_FORM_PATH}">
<input type="hidden" name="action" value="outcome">
<p><label>Challenge id <input name="id" type="number" min="1" required></label>
<label>Outcome <select name="outcome" required>${OUTCOMES.map((o) => `<option value="${o}">${o}</option>`).join("")}</select></label>
<label>Outcome date <input name="outcome_date" type="date" required></label></p>
<p><label>Change made <textarea name="change_made" maxlength="2000" rows="2" cols="60"></textarea></label></p>
<p><label>Notes <textarea name="notes" maxlength="4000" rows="2" cols="60"></textarea></label></p>
<p><button type="submit">Save outcome</button></p>
</form>
<h2>Import CSV</h2>
<p>Header must be exactly: <code>${CSV_COLUMNS.join(",")}</code>. All rows are saved, or none if any row has a problem. At most ${MAX_IMPORT_ROWS} rows.</p>
<form method="post" action="${CHALLENGE_FORM_PATH}">
<input type="hidden" name="action" value="import">
<p><textarea name="csv" rows="8" cols="100" required></textarea></p>
<p><button type="submit">Import</button></p>
</form>
<h2>Logged challenges</h2>
${table}
</body></html>`;
}

const html = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...NO_STORE } });

export async function handleChallengeForm(request: Request, env: Env): Promise<Response> {
  if (request.method === "GET") return html(renderForm(await listChallenges(env), null));
  if (request.method !== "POST") return Response.json({ error: "not_found" }, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ error: "forbidden", detail: "cross-site form post" }, { status: 403 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return html(renderForm(await listChallenges(env), { ok: false, text: ["could not read the form"] }), 400);
  }
  const f = (k: string) => (form.get(k) === null ? null : String(form.get(k)));
  const action = f("action");
  let r: { status: number; body: Record<string, unknown> };
  if (action === "add") r = await addChallenge(env, Object.fromEntries(CSV_COLUMNS.map((c) => [c, f(c)])));
  else if (action === "outcome") r = await recordOutcome(env, Number(f("id")), { outcome: f("outcome"), outcome_date: f("outcome_date"), change_made: f("change_made"), notes: f("notes") });
  else if (action === "import") r = await importCsv(env, f("csv") ?? "");
  else r = { status: 400, body: { error: "invalid", details: ["unknown action"] } };
  const ok = r.status < 300;
  const text = ok
    ? [r.body.added !== undefined ? `${r.body.added} row(s) added` : `outcome saved for #${r.body.updated}`]
    : ((r.body.details as string[] | undefined) ?? [String(r.body.error)]);
  return html(renderForm(await listChallenges(env), { ok, text }), r.status);
}
