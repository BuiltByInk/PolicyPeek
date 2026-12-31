// F7: normalise before hashing/diffing, so only real wording changes count.
// v2 (30 Nov 2026, noise fix after run 15:38): main-content first, depth-aware
// removal of nav/header/footer/cookie/consent chrome, tracking params, relative
// times and human-readable dates, and site-chrome lines.
// v3 (1 Dec 2026, noise fix after run 08:43): related-posts / related-content /
// "you may also like" blocks (by whole class/id token or by heading text) and
// promo/announcement banners are removed; lines that are only link text are
// marked with LINK_MARK so watch.ts can ignore a diff made only of them.
// v4 (31 Dec 2026): Adobe Experience Manager "cmp-" content classes are kept.
// Bump NORMALISER_VERSION whenever the output can change: watch.ts then
// re-baselines each target once instead of reporting a "change" that is only
// our own normaliser moving.
export const NORMALISER_VERSION = "4";

// Raw-text elements: their bodies are not HTML, so a non-greedy match is right.
const RAW_BLOCKS = ["script", "style", "noscript", "svg", "template", "iframe", "head", "object", "canvas"];
// Structural chrome: may nest (a <nav> inside a <header>), so removed depth-aware.
const CHROME_TAGS = ["nav", "header", "footer", "aside", "form", "dialog", "button", "select"];
const BLOCK_TAGS = /<\/?(p|div|section|article|main|li|ul|ol|h[1-6]|tr|td|th|table|br|hr|blockquote|pre|dd|dt|dl|details|summary|figcaption)\b[^>]*>/gi;

// role= values and id/class tokens that mark site chrome, cookie/consent
// banners and in-page navigation. Matched as whole tokens (split on space,
// "-" and "_"), never as substrings, so "cookie-policy-section" is NOT dropped
// (token list needs "cookie" + a chrome word, see CHROME_CLASS).
const CHROME_ROLES = new Set(["navigation", "banner", "contentinfo", "complementary", "dialog", "alertdialog", "search", "menu", "menubar", "toolbar"]);
const CHROME_CLASS = [
  /^(onetrust|ot-sdk|optanon|cookiebot|cybot|didomi|usercentrics|osano|truste|trustarc|termly|iubenda|cookieyes|cky|qc-cmp2|sp_message|fc-consent)/i,
  /^(cookie|cookies|consent|gdpr|ccpa)[-_]?(banner|bar|notice|popup|modal|consent|dialog|wrapper|container|overlay|manager|preferences|settings)$/i,
  // v4: consent-manager ids only. A bare "cmp" prefix also matched Adobe Experience
  // Manager's content classes (cmp-text, cmp-container) and deleted whole policies.
  /^cmp$|^cmp(box|wrapper|[-_]?(banner|consent|cookie|modal|overlay|popup))/i,
  /^(cc|cky|cmplz)[-_](window|banner|consent|revoke)/i,
  // v3: related-content / recommendation blocks (whole tokens only).
  /^(related|related[-_]?(posts?|articles?|content|links?|resources?|reading|stories|items|entries|topics|products|docs|guides|news)|more[-_]?(from|posts|articles|stories|like[-_]?this|to[-_]?read)|(you[-_]?)?may[-_]?also[-_]?like|also[-_]?like|recommended[-_]?(posts|articles|content|reading|for[-_]?you)|read[-_]?next|yarpp([-_][a-z0-9]+)*|jp[-_]relatedposts|crp[-_]related)$/i,
  // v3: promo / announcement banners (whole tokens only; a bare "banner" is not enough).
  /^(promo|promos|promotion|promotional|promo[-_]?(bar|strip|ribbon|banner)|announcement|announcements|announcement[-_]?(banner|bar|strip|ribbon)|site[-_]?(banner|announcement|notice)|top[-_]?(banner|bar)|sticky[-_]?banner|notification[-_]?(banner|bar)|alert[-_]?banner|(offer|sale|deal|marketing|campaign)[-_]?banner|hello[-_]?bar|banner[-_]?(promo|announcement))$/i,
  /^(skip[-_]?link|skip[-_]?to[-_]?(main[-_]?)?content|breadcrumbs?|navbar|nav[-_]?bar|site[-_]?(header|footer|nav)|global[-_]?(header|footer|nav)|page[-_]?footer|footer[-_]?nav|mega[-_]?menu|table[-_]?of[-_]?contents|toc|on[-_]?this[-_]?page|newsletter[-_]?(signup|form)?|announcement[-_]?bar|promo[-_]?banner|feedback[-_]?widget|pagination|edit[-_]?this[-_]?page)$/i,
];

function attr(attrs: string, name: string): string | null {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"));
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
}
export function isChromeAttrs(attrs: string): boolean {
  const role = attr(attrs, "role");
  if (role && role.trim().toLowerCase().split(/\s+/).some((r) => CHROME_ROLES.has(r))) return true;
  if (attr(attrs, "aria-modal") === "true") return true;
  const tokens = [attr(attrs, "id"), attr(attrs, "class")].filter((v): v is string => !!v).flatMap((v) => v.split(/\s+/)).filter(Boolean);
  return tokens.some((t) => CHROME_CLASS.some((r) => r.test(t)));
}

// Index just past the element that opens at `openEnd` (end of its start tag),
// counting nested tags of the same name. Unclosed => -1 (caller decides).
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "param"]);
function elementEnd(html: string, tag: string, openEnd: number): number {
  if (VOID.has(tag)) return openEnd;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*?(/?)>`, "gi");
  re.lastIndex = openEnd;
  let depth = 1;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[2] === "/") continue; // <tag ... />
    depth += m[1] ? -1 : 1;
    if (depth === 0) return re.lastIndex;
  }
  return -1;
}

// One pass: drop every element whose tag is in `tags`, or (any tag) whose
// attributes mark it as chrome. Nested matches go with their parent.
const NEVER_REMOVE = new Set(["html", "body", "main"]);
export function removeChrome(html: string): string {
  const open = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
  const tags = new Set(CHROME_TAGS);
  const out: string[] = [];
  let cursor = 0;
  for (let m = open.exec(html); m; m = open.exec(html)) {
    const tag = m[1].toLowerCase();
    if (m[2].endsWith("/")) continue;
    if (NEVER_REMOVE.has(tag) || (!tags.has(tag) && !isChromeAttrs(m[2]))) continue;
    const end = elementEnd(html, tag, open.lastIndex);
    // Unclosed chrome element: drop only its start tag, never the rest of the page.
    out.push(html.slice(cursor, m.index), "\n");
    cursor = end < 0 ? open.lastIndex : end;
    open.lastIndex = cursor;
  }
  out.push(html.slice(cursor));
  return out.join("");
}

const tagsToText = (h: string) => decodeEntities(h.replace(BLOCK_TAGS, "\n").replace(/<[^>]+>/g, " "));
const textLen = (h: string) => tagsToText(h).replace(/\s+/g, "").length;

// The page's main content, when it clearly holds the page's text: <main>,
// then role="main", then <article>. Used only if it keeps at least 30% of the
// page's text (and 300 chars), so a <main> that wraps only a hero never hides
// the policy. Otherwise the whole (chrome-stripped) page is used.
export function mainContent(html: string): string {
  const full = textLen(html);
  const candidates: string[] = [];
  const pick = (re: RegExp, tag: (m: RegExpExecArray) => string) => {
    re.lastIndex = 0;
    const m = re.exec(html);
    if (!m) return;
    const end = elementEnd(html, tag(m).toLowerCase(), m.index + m[0].length);
    candidates.push(html.slice(m.index, end < 0 ? html.length : end));
  };
  pick(/<main\b[^>]*>/gi, () => "main");
  pick(/<([a-z][a-z0-9-]*)\b[^>]*\brole\s*=\s*["']?main\b[^>]*>/gi, (m) => m[1]);
  pick(/<article\b[^>]*>/gi, () => "article");
  for (const c of candidates) {
    const n = textLen(c);
    if (n >= 300 && n >= 0.3 * full) return c;
  }
  return html;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", copy: "©", reg: "®", trade: "™" };
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

// v3: a related-content block announced only by its heading ("Related posts",
// "More from GitHub", "You may also like"), whatever its classes are.
const RELATED_HEADING = /^(?:related(?: posts?| articles?| content| reading| resources?| stories| links?| topics| guides| news)?|more (?:from|on|in) [^.!?]{1,60}|more (?:posts|articles|stories|news|to read)|you (?:may|might) also (?:like|enjoy)|recommended(?: for you| reading| articles| posts)?|read next|keep reading|popular (?:posts|articles))[:.]?$/i;
const HEADING_OPEN = /<(h[1-6]|p|div|span|strong|b)\b[^>]*>/gi;
const CONTAINERS = new Set(["section", "div", "aside", "ul", "ol", "nav"]);
const linkTextLen = (h: string) => {
  let n = 0;
  for (const m of h.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi)) n += textLen(m[1]);
  return n;
};

// Ancestors (outermost first) open at `pos`, as [tag, start] pairs.
function ancestorsAt(html: string, pos: number): Array<[string, number]> {
  const stack: Array<[string, number]> = [];
  const re = /<(\/?)([a-z][a-z0-9-]*)\b[^>]*?(\/?)>/gi;
  for (let m = re.exec(html); m && m.index < pos; m = re.exec(html)) {
    const tag = m[2].toLowerCase();
    if (VOID.has(tag) || m[3] === "/") continue;
    if (!m[1]) stack.push([tag, m.index]);
    else {
      const i = stack.map((x) => x[0]).lastIndexOf(tag);
      if (i >= 0) stack.length = i;
    }
  }
  return stack;
}

// Drops each block headed by RELATED_HEADING: the smallest enclosing container
// that holds more than the heading, at most 4000 chars and at most half the
// page's text, widened outwards only while a wider ancestor adds nothing but
// link text (<= 300 chars of non-link text). Failing that, the heading plus its
// next sibling element when that element is mostly link text, else the heading
// alone. Never drops a container holding most of the page (the policy).
export function removeRelatedBlocks(html: string): string {
  const full = textLen(html);
  for (let guard = 0; guard < 20; guard++) {
    let cut: [number, number] | null = null;
    HEADING_OPEN.lastIndex = 0;
    for (let m = HEADING_OPEN.exec(html); m && !cut; m = HEADING_OPEN.exec(html)) {
      const tag = m[1].toLowerCase();
      const end = elementEnd(html, tag, m.index + m[0].length);
      if (end < 0) continue;
      const text = tagsToText(html.slice(m.index, end)).replace(/\s+/g, " ").trim();
      if (!RELATED_HEADING.test(text)) continue;
      const own = textLen(html.slice(m.index, end));
      // Smallest enclosing container with more than the heading, then widened
      // while each wider ancestor only adds link text (cards, "See all").
      const limit = (n: number) => n <= 4000 && n <= 0.5 * full;
      let cur: { s: number; e: number; n: number; links: number } | null = null;
      for (const [atag, start] of ancestorsAt(html, m.index).reverse()) {
        if (!CONTAINERS.has(atag)) continue;
        const aend = elementEnd(html, atag, html.indexOf(">", start) + 1);
        if (aend < 0) break;
        const blk = html.slice(start, aend);
        const n = textLen(blk);
        if (!cur) {
          if (n <= own) continue;
          if (!limit(n)) break;
          cur = { s: start, e: aend, n, links: linkTextLen(blk) };
          continue;
        }
        const links = linkTextLen(blk);
        if (!limit(n) || (n - cur.n) - (links - cur.links) > 300) break;
        cur = { s: start, e: aend, n, links };
      }
      if (cur) cut = [cur.s, cur.e];
      if (!cut) {
        const next = /^\s*<([a-z][a-z0-9-]*)\b[^>]*>/i.exec(html.slice(end));
        const ntag = next?.[1].toLowerCase();
        if (next && ntag && CONTAINERS.has(ntag)) {
          const nend = elementEnd(html, ntag, end + next[0].length);
          const blk = nend < 0 ? "" : html.slice(end, nend);
          const n = textLen(blk);
          cut = n > 0 && linkTextLen(blk) >= 0.8 * n && n <= 0.5 * full ? [m.index, nend] : [m.index, end];
        } else cut = [m.index, end];
      }
    }
    if (!cut) break;
    html = html.slice(0, cut[0]) + "\n" + html.slice(cut[1]);
  }
  return html;
}

// Marker for a line that is only link text (a link title, not a sentence).
// Stored in snapshots, so the diff can tell link-list churn from wording.
export const LINK_MARK = "[link] ";
const L_OPEN = "\u0001", L_CLOSE = "\u0002";
function markLinks(html: string): string {
  return html.replace(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi, (_m, inner: string) =>
    L_OPEN + inner.replace(BLOCK_TAGS, `${L_CLOSE}\n${L_OPEN}`) + L_CLOSE);
}
// Whole line is link text (allowing separators between links), no sentence end,
// at most 20 words.
const LINK_ONLY_LINE = /^(?:\s*\u0001[^\u0001\u0002]*\u0002[\s|·•,/–—-]*)+$/;
function classifyLinkLines(text: string): string {
  return text.split("\n").map((l) => {
    const plain = l.replace(/[\u0001\u0002]/g, "");
    const t = plain.replace(/\s+/g, " ").trim();
    if (!t) return "";
    const words = t.split(" ").length;
    return LINK_ONLY_LINE.test(l) && !/[.!?]["')\]]?$/.test(t) && words <= 20 ? LINK_MARK + plain : plain;
  }).join("\n");
}

export function htmlToText(html: string): string {
  let s = html.replace(/[\u0001\u0002]/g, "").replace(/<!--[\s\S]*?-->/g, " ");
  for (const t of RAW_BLOCKS) s = s.replace(new RegExp(`<${t}\\b[\\s\\S]*?<\\/${t}\\s*>`, "gi"), "\n");
  s = removeChrome(s);
  s = removeRelatedBlocks(s);
  s = mainContent(s);
  return classifyLinkLines(tagsToText(markLinks(s)));
}

// Volatile tokens that change without the policy changing.
const MONTHS = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const VOLATILE: RegExp[] = [
  /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g,
  /\b\d{1,2}:\d{2}(?::\d{2})?\s?(?:am|pm|AM|PM)?\b/g,
  /©\s*(?:\d{4}\s*[-–]\s*)?\d{4}/g,
  /\bcopyright\s+(?:\d{4}\s*[-–]\s*)?\d{4}\b/gi,
  // Human-readable dates: "30 November 2026", "November 30, 2026", "Nov 30 2026", "30/11/2026".
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTHS}\\.?,?\\s+\\d{4}\\b`, "gi"),
  new RegExp(`\\b${MONTHS}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b`, "gi"),
  /\b\d{1,2}[/.]\d{1,2}[/.]\d{4}\b/g,
  // Relative times: "3 hours ago", "a few seconds ago", "just now".
  /\b(?:\d+|an?|a few)\s+(?:seconds?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?)\s+ago\b/gi,
  /\bjust now\b/gi,
  /\b[a-f0-9]{24,}\b/gi,
  /\b[A-Za-z0-9+/_-]{40,}={0,2}/g,
];

// Tracking and cache-busting query parameters in visible URLs (markdown links,
// plain-text pages, URLs printed in the policy).
const TRACKING_PARAM = /^(utm_[a-z_]+|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|yclid|twclid|ttclid|li_fat_id|mc_cid|mc_eid|_ga|_gl|_hsenc|_hsmi|hsctatracking|__hstc|__hssc|__hsfp|mkt_tok|ref_src|igshid|_ke|cachebust)$/i;
export function stripTrackingParams(text: string): string {
  return text.replace(/\bhttps?:\/\/[^\s)<>"'\]]+/g, (u) => {
    const q = u.indexOf("?");
    if (q < 0) return u;
    const hashAt = u.indexOf("#", q);
    const query = u.slice(q + 1, hashAt < 0 ? undefined : hashAt);
    const frag = hashAt < 0 ? "" : u.slice(hashAt);
    const kept = query.split("&").filter((kv) => kv && !TRACKING_PARAM.test(decodeURIComponent(kv.split("=")[0] ?? "").trim()));
    return u.slice(0, q) + (kept.length ? `?${kept.join("&")}` : "") + frag;
  });
}

// Whole lines that are site chrome, not policy wording (case-insensitive, exact
// after trimming). Cookie-banner buttons, docs-site widgets, skip links.
const CHROME_LINES = new RegExp(
  "^(?:" + [
    "(?:accept|reject|allow|deny|decline|refuse)(?: all)?(?: cookies)?",
    "(?:accept|allow) (?:necessary|essential|selected)(?: cookies)?(?: only)?",
    "only (?:necessary|essential)(?: cookies)?",
    "(?:cookie|privacy|consent) (?:settings|preferences|choices)",
    "(?:manage|customi[sz]e|customise) (?:cookies|preferences|consent|settings|cookie settings)",
    "do not sell or share my personal information",
    "your privacy choices",
    "got it", "close", "dismiss", "ok", "×", "✕",
    "skip to (?:main )?content", "back to top", "on this page", "table of contents",
    "was this (?:page|article) helpful\\??", "did this answer your question\\??",
    "edit (?:this page|on github)", "copy page", "copy link", "share", "print", "menu", "search",
    "powered by (?:mintlify|gitbook|zendesk|intercom|notion)",
    "(?:previous|next)(?: page)?", "loading\\.*",
  ].join("|") + ")[.!]?$",
  "i",
);

export function normaliseText(text: string): string {
  let s = stripTrackingParams(text.replace(/\r\n?/g, "\n"));
  for (const r of VOLATILE) s = s.replace(r, " ");
  return s
    .split("\n")
    .map((l) => l.replace(/[ \t  -​ ⁠﻿]+/g, " ").trim())
    .map(markMarkdownLink)
    .filter((l) => {
      if (l === LINK_MARK.trim()) return false;
      const bare = l.startsWith(LINK_MARK) ? l.slice(LINK_MARK.length).trim() : l;
      return bare && !CHROME_LINES.test(bare);
    })
    .join("\n");
}

// Plain-text / markdown pages: a line that is only "[title](url)" is link-only too.
const MD_LINK_ONLY = /^(?:\[[^\]\n]+\]\([^)\s]+\)[\s|·•,/–—-]*)+$/;
function markMarkdownLink(l: string): string {
  return !l.startsWith(LINK_MARK) && MD_LINK_ONLY.test(l) && !/[.!?]\]\(/.test(l) ? LINK_MARK + l : l;
}

export const isLinkOnlyLine = (l: string) => l.startsWith(LINK_MARK);

// True when the two texts differ only in link-only lines (added, removed or
// swapped "Related posts" titles, a dropped related link, a dropped promo
// link). Any changed sentence or non-link line makes this false.
export function onlyLinkLinesChanged(a: string, b: string): boolean {
  if (a === b) return false;
  const count = new Map<string, number>();
  for (const l of a.split("\n")) count.set(l, (count.get(l) ?? 0) + 1);
  for (const l of b.split("\n")) count.set(l, (count.get(l) ?? 0) - 1);
  let changed = 0;
  for (const [l, n] of count) {
    if (n === 0) continue;
    if (!isLinkOnlyLine(l)) return false;
    changed++;
  }
  return changed > 0;
}

export function normaliseHtml(html: string): string {
  return normaliseText(htmlToText(html));
}

// True when two normalised texts hold exactly the same lines, only in a
// different order (reordered boilerplate, shuffled link lists). Not a wording
// change, so not reported.
export function sameLinesReordered(a: string, b: string): boolean {
  if (a === b) return false;
  const A = a.split("\n").sort(), B = b.split("\n").sort();
  return A.length === B.length && A.every((l, i) => l === B[i]);
}

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const DIFF_MAX_BYTES = 20 * 1024;
const LCS_MAX_CELLS = 4_000_000;

// Line-based unified diff (3 lines context), capped at 20 KB.
export function unifiedDiff(a: string, b: string, labelA = "previous", labelB = "current"): { diff: string; truncated: boolean; added: number; removed: number } {
  const A = a.split("\n"), B = b.split("\n");
  // Trim common prefix/suffix to keep the LCS table small.
  let pre = 0;
  while (pre < A.length && pre < B.length && A[pre] === B[pre]) pre++;
  let suf = 0;
  while (suf < A.length - pre && suf < B.length - pre && A[A.length - 1 - suf] === B[B.length - 1 - suf]) suf++;
  const a2 = A.slice(pre, A.length - suf), b2 = B.slice(pre, B.length - suf);
  type Op = { t: " " | "-" | "+"; l: string; ai: number; bi: number };
  const ops: Op[] = [];
  for (let i = 0; i < pre; i++) ops.push({ t: " ", l: A[i], ai: i, bi: i });
  if (a2.length * b2.length <= LCS_MAX_CELLS) {
    const n = a2.length, m = b2.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a2[i] === b2[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a2[i] === b2[j]) { ops.push({ t: " ", l: a2[i], ai: pre + i, bi: pre + j }); i++; j++; }
      else if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) { ops.push({ t: "-", l: a2[i], ai: pre + i, bi: pre + j }); i++; }
      else { ops.push({ t: "+", l: b2[j], ai: pre + i, bi: pre + j }); j++; }
    }
  } else {
    for (let i = 0; i < a2.length; i++) ops.push({ t: "-", l: a2[i], ai: pre + i, bi: pre });
    for (let j = 0; j < b2.length; j++) ops.push({ t: "+", l: b2[j], ai: A.length - suf, bi: pre + j });
  }
  for (let k = 0; k < suf; k++) ops.push({ t: " ", l: A[A.length - suf + k], ai: A.length - suf + k, bi: B.length - suf + k });
  const added = ops.filter((o) => o.t === "+").length, removed = ops.filter((o) => o.t === "-").length;
  const out: string[] = [`--- ${labelA}`, `+++ ${labelB}`];
  const C = 3;
  let k = 0;
  while (k < ops.length) {
    if (ops[k].t === " ") { k++; continue; }
    let start = Math.max(0, k - C), end = k;
    while (end < ops.length) {
      if (ops[end].t !== " ") { end++; continue; }
      let run = 0;
      while (end + run < ops.length && ops[end + run].t === " ") run++;
      if (end + run >= ops.length || run > 2 * C) { end = Math.min(ops.length, end + C); break; }
      end += run;
    }
    const hunk = ops.slice(start, end);
    const aStart = hunk[0].ai + 1, bStart = hunk[0].bi + 1;
    out.push(`@@ -${aStart},${hunk.filter((o) => o.t !== "+").length} +${bStart},${hunk.filter((o) => o.t !== "-").length} @@`);
    for (const o of hunk) out.push(`${o.t}${o.l}`);
    k = end;
  }
  let diff = out.join("\n") + "\n";
  let truncated = false;
  const enc = new TextEncoder().encode(diff);
  if (enc.byteLength > DIFF_MAX_BYTES) {
    diff = new TextDecoder().decode(enc.slice(0, DIFF_MAX_BYTES)).replace(/\uFFFD+$/, "") + "\n[diff truncated at 20 KB]\n";
    truncated = true;
  }
  return { diff, truncated, added, removed };
}
