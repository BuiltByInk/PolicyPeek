// Shared cleaning for short free-text values that come from outside (the
// model's extraction of an attacker-influenceable page, an anonymous caller's
// form fields). Everything here ends up stored and shown to other people, so:
// control characters, C1 controls, zero-width characters, bidirectional
// overrides, soft hyphens, variation selectors, tag characters, line/paragraph
// separators and BOMs are turned into spaces (they
// can spoof or hide text without being an injection risk), and truncation
// counts code points so it can't cut a surrogate pair in half.
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff\u{e0000}-\u{e007f}]/gu;

export function cleanText(value: unknown, max: number, { ellipsis = false } = {}): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(UNSAFE_CHARS, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length === 0) return null;
  const points = [...cleaned];
  if (points.length <= max) return cleaned;
  return ellipsis ? `${points.slice(0, max - 1).join("")}…` : points.slice(0, max).join("");
}

/** cleanText(), but a text that is too long ends after a whole word, with an ellipsis. Never longer than `max` code points. */
export function cutAtWord(value: unknown, max: number): string | null {
  const text = cleanText(value, Number.MAX_SAFE_INTEGER);
  if (text === null) return null;
  const points = [...text];
  if (points.length <= max) return text;
  const head = points.slice(0, max - 1).join("");
  const space = head.lastIndexOf(" ");
  // One "word" longer than the limit has no space to cut at.
  const whole = points[max - 1] === " " || space <= 0 ? head : head.slice(0, space);
  return `${whole.replace(/[\s.,;:—–-]+$/, "")}…`;
}
