// Word-level diff of two short policy excerpts, for the redline on /changes/.
// Pure and deterministic. It returns plain-text segments, never HTML: vendor
// wording is untrusted, so RedlineDiff.astro renders each segment as an
// escaped text node. Nothing here may be passed to set:html.

export type DiffType = "equal" | "removed" | "added";
export interface DiffSegment { type: DiffType; text: string }

/** Above this many tokens on either side the texts are shown as one full replacement. */
export const MAX_TOKENS = 1000;

const WORD = /[\p{L}\p{N}]/u;
const TOKEN = /\s+|[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’.-][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*|[^\s]/gu;

/** Words ("don't", "opt-out", "claude.com"), whitespace runs and single symbols. Joining them gives the input back. */
export function tokenize(text: string): string[] {
  return text.match(TOKEN) ?? [];
}

// A matching word always outweighs any number of matching spaces and symbols.
const weight = (token: string) => (WORD.test(token) ? 2 * MAX_TOKENS : 1);

/**
 * equal + removed segments join to `before`; equal + added join to `after`.
 * Within one edit the removed text comes first.
 */
export function wordDiff(before: string, after: string): DiffSegment[] {
  const a = tokenize(before);
  const b = tokenize(after);
  const raw: DiffSegment[] = [];
  if (a.length > MAX_TOKENS || b.length > MAX_TOKENS) {
    return before === after
      ? [{ type: "equal", text: before }]
      : [{ type: "removed", text: before }, { type: "added", text: after }];
  }

  // best[i][j] = weight of the best common subsequence of a[i..] and b[j..].
  const best = Array.from({ length: a.length + 1 }, () => new Float64Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + weight(a[i]) : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { raw.push({ type: "equal", text: a[i] }); i++; j++; }
    else if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) raw.push({ type: "removed", text: a[i++] });
    else raw.push({ type: "added", text: b[j++] });
  }
  return tidy(raw);
}

/** Joins neighbours, and folds a lone space or symbol between two edits into them so a rewritten phrase reads as one edit. */
function tidy(raw: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  let removed = "";
  let added = "";
  let equal = "";
  const flushEdit = () => {
    if (removed) out.push({ type: "removed", text: removed });
    if (added) out.push({ type: "added", text: added });
    removed = added = "";
  };
  const flushEqual = () => {
    if (equal) out.push({ type: "equal", text: equal });
    equal = "";
  };
  for (const s of raw) {
    if (s.type === "equal") { equal += s.text; continue; }
    if (equal) {
      if (removed && added && !WORD.test(equal)) { removed += equal; added += equal; equal = ""; }
      else { flushEdit(); flushEqual(); }
    }
    if (s.type === "removed") removed += s.text;
    else added += s.text;
  }
  flushEdit();
  flushEqual();
  return slide(out);
}

/** An insertion (or deletion) split by a space it also ends with is one phrase: "+, = +more, " becomes "+, more, = ". */
function slide(segments: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  for (const s of segments) {
    const gap = out.at(-1);
    const first = out.at(-2);
    if (gap && first && s.type !== "equal" && gap.type === "equal" && first.type === s.type && !WORD.test(gap.text) && s.text.endsWith(gap.text)) {
      first.text += gap.text + s.text.slice(0, -gap.text.length);
    } else if (gap?.type === "equal" && s.type === "equal") {
      gap.text += s.text;
    } else {
      out.push({ ...s });
    }
  }
  return out;
}
