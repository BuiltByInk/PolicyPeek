// Task 3 wiring: after a host's targets are checked, evaluate every change
// detected in this run that has not been evaluated yet. Driven from D1 (the
// `changes` table), not from in-memory results, so a retried queue message
// picks up exactly what is left and never evaluates a change twice.
//
// Writes ONLY to the watcher's own DB (verdict_evals, proposed_publishes,
// change_log, elliot_queue via evaluateChange.ts). Never policypeek-db, never
// a live badge. The card's current status comes from watch_targets.card_status,
// seeded from a read-only export.
import { directionFromStatus } from "./gate";
import { enqueue, evaluateChanged, type CardSnapshot, type ChangeEvalResult } from "./evaluateChange";
import { sha256Hex } from "./normalise";
import type { ModelClient } from "./verdict";
import type { Target, WatchEnv } from "./watch";

/** At most this many changes per run get model calls (2 calls each). The rest
 *  go to Elliot's queue with a reason, never silently dropped. */
export const MAX_VERDICT_EVALS_PER_RUN = 10;

export interface VerdictModels {
  first: ModelClient;
  second: ModelClient;
}

interface PendingChange {
  id: number;
  tool_slug: string;
  policy_url: string;
  new_sha256: string;
  diff_r2_key: string | null;
}

type Outcome = "proposed" | "queued" | "skipped";

async function setOutcome(env: WatchEnv, changeId: number, outcome: Outcome): Promise<void> {
  await env.DB.prepare("UPDATE verdict_evals SET outcome = ? WHERE change_id = ?").bind(outcome, changeId).run();
}

export async function evaluatePendingChanges(
  env: WatchEnv,
  runId: string,
  targets: Target[],
  models: VerdictModels | null,
  now: Date
): Promise<ChangeEvalResult[]> {
  const out: ChangeEvalResult[] = [];
  for (const t of targets) {
    const pending = (
      await env.DB.prepare(
        "SELECT c.id, c.tool_slug, c.policy_url, c.new_sha256, c.diff_r2_key FROM changes c LEFT JOIN verdict_evals v ON v.change_id = c.id WHERE c.run_id = ? AND c.tool_slug = ? AND c.policy_url = ? AND v.change_id IS NULL ORDER BY c.id"
      )
        .bind(runId, t.tool_slug, t.policy_url)
        .all<PendingChange>()
    ).results;

    for (const c of pending) {
      // Claim first: if another delivery already claimed it, leave it alone.
      const claim = await env.DB.prepare("INSERT INTO verdict_evals (change_id, run_id, created_at) VALUES (?, ?, ?) ON CONFLICT (change_id) DO NOTHING")
        .bind(c.id, runId, now.toISOString())
        .run();
      if (!claim.meta?.changes) continue;

      const row = await env.DB.prepare("SELECT card_status, tool_name FROM watch_targets WHERE tool_slug = ? AND policy_url = ?")
        .bind(c.tool_slug, c.policy_url)
        .first<{ card_status: string | null; tool_name: string | null }>();
      const card: CardSnapshot = {
        toolSlug: c.tool_slug,
        toolName: row?.tool_name ?? undefined,
        policyUrl: c.policy_url,
        oldDirection: directionFromStatus(row?.card_status ?? ""),
        oldQuote: null,
        changeId: c.id,
      };
      const skip = async (reason: string) => {
        await enqueue(env, card, null, null, null, reason, now);
        await setOutcome(env, c.id, "skipped");
        out.push({ toolSlug: c.tool_slug, modelCalled: false, publish: false, reasons: [reason], suggestedVerdict: null, queued: true, oldQuote: null, newQuote: null });
      };

      // Without the card's current status there is nothing to compare against.
      if (!row?.card_status) { await skip("no_card_snapshot"); continue; }

      const urlHash = (await sha256Hex(c.policy_url)).slice(0, 16);
      const snap = await env.DB.prepare("SELECT r2_key, content_kind FROM snapshots WHERE url_hash = ? AND tool_slug = ? AND sha256 = ? ORDER BY id DESC LIMIT 1")
        .bind(urlHash, c.tool_slug, c.new_sha256)
        .first<{ r2_key: string; content_kind: string }>();
      if (!snap || snap.content_kind === "pdf") { await skip(snap ? "pdf_changed_no_text" : "snapshot_missing"); continue; }
      if (!models) { await skip("no_model_configured"); continue; }

      const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM verdict_evals WHERE run_id = ? AND outcome IN ('pending', 'proposed', 'queued') AND change_id <> ?")
        .bind(runId, c.id)
        .first<{ n: number }>();
      if ((used?.n ?? 0) >= MAX_VERDICT_EVALS_PER_RUN) { await skip("verdict_budget_exceeded"); continue; }

      const text = await (await env.SNAPSHOTS.get(snap.r2_key))?.text();
      if (text === undefined) { await skip("snapshot_missing"); continue; }
      const diff = c.diff_r2_key ? await (await env.SNAPSHOTS.get(c.diff_r2_key))?.text() : undefined;

      const r = await evaluateChanged(env, card, text, diff, models.first, models.second, now);
      await setOutcome(env, c.id, r.publish ? "proposed" : "queued");
      // Log outcome only: never page text or quotes.
      console.log(JSON.stringify({ event: "verdict_eval", tool_slug: c.tool_slug, change_id: c.id, publish: r.publish, reasons: r.reasons }));
      out.push(r);
    }
  }
  return out;
}
