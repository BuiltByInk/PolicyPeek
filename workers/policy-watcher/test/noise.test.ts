// Noise fix (30 Nov 2026, after manual run 15:38): page chrome, cookie banners,
// dynamic dates, tracking params and reordered boilerplate must not count as a
// policy change, and pages over the old 500 KB cap (DeepL, Anthropic,
// docs.devin.ai) must be read whole or refused, never diffed half-read.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDb, makeR2 } from "../../test-utils/d1shim";
import { NORMALISER_VERSION, mainContent, normaliseHtml, normaliseText, removeChrome, sameLinesReordered, sha256Hex, stripTrackingParams } from "../src/normalise";
import { checkTarget, MAX_BODY_BYTES, type Deps } from "../src/watch";

const MIG = ["0001_watcher.sql", "0002_gate_and_queue.sql", "0003_exact_hosts_idempotency_verdicts.sql", "0005_snapshot_raw_copy.sql"].map((f) => new URL(`../migrations/${f}`, import.meta.url).pathname);
const SECTIONS = ["We collect account data. We do not sell it.", "We do not use your content to train our models.", "You can opt out in Settings at any time.", "Contact privacy@example.com with questions."]
  .map((t, i) => `<h2>Section ${i + 1}</h2><p>${t} This sentence pads the section so it is long enough to count as real content.</p>`).join("");
const page = (o: { banner?: string; nav?: string; extra?: string; body?: string; foot?: string } = {}) =>
  `<html><head><script>window.__NEXT_DATA__={}</script></head><body>${o.banner ?? ""}<div class="site-header"><a href="/">Home</a>${o.nav ?? "Pricing"}</div>` +
  `<main><h1>Privacy Policy</h1>${o.extra ?? ""}${o.body ?? SECTIONS}</main><div role="contentinfo">${o.foot ?? "© 2026 Example Inc."}</div></body></html>`;
const h = async (html: string) => sha256Hex(normaliseHtml(html));

describe("normaliser v2: chrome and volatile text don't change the hash", () => {
  it("cookie/consent banners (OneTrust, Cookiebot, generic) with nested elements", async () => {
    const base = await h(page());
    const banners = [
      `<div id="onetrust-consent-sdk"><div class="ot-sdk-container"><p>We use cookies to improve your experience.</p><button>Accept All Cookies</button><div>Cookie Settings</div></div></div>`,
      `<div id="CybotCookiebotDialog" role="dialog"><h2>This website uses cookies</h2><a>Allow all</a></div>`,
      `<section class="cookie-banner"><p>We use cookies.</p><span>Reject all</span></section>`,
    ];
    for (const b of banners) expect(await h(page({ banner: b })), b.slice(0, 40)).toBe(base);
  });
  it("nav, header, footer, breadcrumbs, TOC and docs widgets", async () => {
    const base = await h(page());
    const noisy = page({
      nav: `<nav><ul><li>Blog</li><li>Careers (12 open)</li></ul></nav><ol class="breadcrumbs"><li>Legal</li></ol>`,
      extra: `<div class="table-of-contents"><a>Section 4</a><a>Section 1</a></div><p>Was this page helpful?</p><p>Edit this page</p>`,
      foot: `<p>© 2027 Example Inc. All rights reserved.</p><a>Status: all systems normal</a>`,
    });
    expect(await h(noisy)).toBe(base);
  });
  it("dynamic dates and relative times", async () => {
    const a = await h(page({ extra: "<p>Last updated: November 16, 2026</p><p>Page generated 30 November 2026, 3 hours ago</p>" }));
    const b = await h(page({ extra: "<p>Last updated: Nov 30, 2026</p><p>Page generated 1st December 2026, just now</p>" }));
    expect(a).toBe(b);
    expect(normaliseText("Updated 12 minutes ago on 30/11/2026")).toBe("Updated on");
  });
  it("tracking and cache-busting params in visible URLs", () => {
    expect(stripTrackingParams("see https://x.example/p?utm_source=a&utm_medium=b&id=7&gclid=Z#s2 and [x](https://y.example/?fbclid=q)"))
      .toBe("see https://x.example/p?id=7#s2 and [x](https://y.example/)");
    expect(normaliseText("Read [terms](https://x.example/terms?_hsenc=abc&mc_cid=1)")).toBe(normaliseText("Read [terms](https://x.example/terms)"));
  });
  it("a real wording change still changes the hash", async () => {
    expect(await h(page({ banner: `<div id="onetrust-banner-sdk">x</div>` }))).not.toBe(await h(page({ body: SECTIONS.replace("do not use", "may use") })));
  });
});

describe("normaliser v2: never drops policy text", () => {
  it("a cookie POLICY section and cookie wording in the text are kept", () => {
    const t = normaliseHtml(page({ extra: `<section class="cookie-policy" id="cookies"><h2>Cookies</h2><p>We use cookies to keep you signed in. You can accept or reject non-essential cookies.</p></section>` }));
    expect(t).toContain("We use cookies to keep you signed in. You can accept or reject non-essential cookies.");
  });
  it("an unclosed chrome element or a void element with a chrome class can't swallow the page", () => {
    expect(removeChrome(`<div class="cookie-banner">Accept<p>Policy text stays.</p>`)).toContain("Policy text stays.");
    expect(removeChrome(`<img class="toc" src="x"><p>Policy text stays.</p>`)).toContain("Policy text stays.");
  });
  it("main content is used only when it holds the page's text", () => {
    const withSidebar = `<body><div>Sidebar: Products, Docs, Changelog</div><main>${SECTIONS}</main></body>`;
    expect(normaliseHtml(withSidebar)).not.toContain("Sidebar");
    const heroOnly = `<body><main><h1>Welcome</h1></main><div>${SECTIONS}</div></body>`;
    expect(mainContent(heroOnly)).toBe(heroOnly); // tiny <main>: whole page used
    expect(normaliseHtml(heroOnly)).toContain("We do not use your content to train our models.");
  });
  it("reordered lines are detected only when every line is the same", () => {
    expect(sameLinesReordered("a\nb\nc", "c\na\nb")).toBe(true);
    expect(sameLinesReordered("a\nb\nc", "c\na\nB")).toBe(false);
    expect(sameLinesReordered("a\nb", "a\nb")).toBe(false);
  });
});

function res(body: string | Uint8Array, o: { truncated?: boolean; ct?: string } = {}) {
  return { status: 200, bytes: typeof body === "string" ? new TextEncoder().encode(body) : body, finalUrl: "https://example.com/privacy", contentType: o.ct ?? "text/html", truncated: o.truncated ?? false };
}
let env: any, deps: Deps & { fetch: any };
const target = { id: 1, tool_slug: "example.com", policy_url: "https://example.com/privacy", pinned_host: "example.com" };
const serve = (html: string, o: { truncated?: boolean } = {}) => deps.fetch.mockImplementation(async (u: string) => (u.endsWith("robots.txt") ? { ...res(""), status: 404 } : res(html, o)));
beforeEach(() => {
  const db = makeDb(...MIG);
  env = { DB: db.d1, SNAPSHOTS: makeR2(), raw: db.raw };
  deps = { fetch: vi.fn(), sleep: vi.fn(async () => {}), now: () => new Date("2026-12-01T02:00:00Z") };
});
const changes = () => env.raw.prepare("SELECT COUNT(*) n FROM changes").get().n;

describe("watch: noise never becomes a change row", () => {
  it("reordered boilerplate lines -> ok_unchanged (reordered_lines_only), no change, no new snapshot", async () => {
    serve(page({ extra: "<ul><li>Alpha partner list item</li><li>Beta partner list item</li></ul>" }));
    expect((await checkTarget(env, "r1", target, deps)).status).toBe("ok_first");
    serve(page({ extra: "<ul><li>Beta partner list item</li><li>Alpha partner list item</li></ul>" }));
    const r = await checkTarget(env, "r2", target, deps);
    expect(r).toMatchObject({ status: "ok_unchanged", reason: "reordered_lines_only" });
    expect(changes()).toBe(0);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM snapshots").get().n).toBe(1);
  });
  it("a v1 snapshot (or one cut at 500 KB) is re-baselined once: ok_first, no change; the next real change is reported", async () => {
    serve(page());
    await checkTarget(env, "r1", target, deps);
    // Make the stored snapshot look like the old normaliser's, with different text.
    const [key, v] = [...env.SNAPSHOTS.store.entries()].find(([k]: [string]) => k.startsWith("snapshots/") && !k.includes("/raw/"))!;
    env.SNAPSHOTS.store.set(key, { body: "old v1 text\nwith nav lines\n" + v.body, meta: { ...v.meta, normaliser: undefined, truncated: "true" } });
    env.raw.prepare("UPDATE snapshots SET sha256 = 'v1hash'").run();
    const r = await checkTarget(env, "r2", target, deps);
    expect(r.status).toBe("ok_first");
    expect(r.reason).toBe(`rebaselined (previous snapshot: normaliser v1, body cut at 500 KB; now v${NORMALISER_VERSION}); no change recorded`);
    expect(changes()).toBe(0);
    serve(page({ body: SECTIONS.replace("do not sell", "may sell") }));
    expect((await checkTarget(env, "r3", target, deps)).status).toBe("ok_changed");
    expect(changes()).toBe(1);
    const snap = [...env.SNAPSHOTS.store.values()].filter((x: any) => x.meta?.normaliser === NORMALISER_VERSION);
    expect(snap.length).toBe(2);
  });
});

describe("watch: large pages (DeepL, Anthropic, docs.devin.ai) are read whole or refused", () => {
  it("a 1.5 MB page (mostly inline script) keeps the policy text that sits after the 500 KB mark", async () => {
    const big = `<html><head><script>${"x".repeat(1_500_000)}</script></head><body><main><h1>Privacy</h1>${SECTIONS}<p>Final clause past the old cap: we delete data after 30 days.</p></main></body></html>`;
    expect(big.length).toBeGreaterThan(1_000_000);
    serve(big);
    const r = await checkTarget(env, "r1", target, deps);
    expect(r.status).toBe("ok_first");
    expect(deps.fetch.mock.calls[1][1].maxBodyBytes).toBe(MAX_BODY_BYTES);
    const txt = [...env.SNAPSHOTS.store.values()].find((x: any) => x.meta?.normaliser)!.body as string;
    expect(txt).toContain("Final clause past the old cap: we delete data after 30 days.");
  });
  it("a body that still hits the cap is failed (body_over_cap): no snapshot, no diff, no change", async () => {
    serve(page());
    await checkTarget(env, "r1", target, deps);
    serve(page({ body: SECTIONS.slice(0, 200) }), { truncated: true });
    const r = await checkTarget(env, "r2", target, deps);
    expect(r).toMatchObject({ status: "failed" });
    expect(r.reason).toMatch(/^body_over_cap/);
    expect(changes()).toBe(0);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM snapshots").get().n).toBe(1);
  });
  it("normalised text over 500 KB is refused too", async () => {
    serve(`<main>${"<p>Long policy paragraph that keeps going and going.</p>".repeat(12_000)}</main>`);
    const r = await checkTarget(env, "r1", target, deps);
    expect(r.status).toBe("failed");
    expect(r.reason).toMatch(/^text_over_cap/);
  });
});

describe("wrangler config", () => {
  const cfg = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  // Strip // comments (full-line and trailing) outside strings, then parse.
  const stripComments = (src: string) => {
    let out = "", inStr = false;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (inStr) { out += c; if (c === "\\") out += src[++i] ?? ""; else if (c === '"') inStr = false; continue; }
      if (c === '"') { inStr = true; out += c; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; out += "\n"; continue; }
      out += c;
    }
    return out;
  };
  const live = stripComments(cfg);
  const parsed = JSON.parse(live) as { workers_dev?: boolean; triggers?: unknown; env: Record<string, { workers_dev?: boolean; triggers?: { crons?: string[] } }> };
  it("workers_dev is on for dev and production; the nightly cron is on in production only", () => {
    expect(live.match(/"workers_dev": true/g)).toHaveLength(2);
    expect(live).not.toMatch(/"workers_dev": false/);
    expect(parsed.workers_dev).toBe(true);
    expect(parsed.env.production.workers_dev).toBe(true);
    expect(parsed.env.production.triggers).toEqual({ crons: ["0 2 * * *"] });
    expect(parsed.triggers).toBeUndefined();
    expect(parsed.env.dev?.triggers).toBeUndefined();
    expect(Object.keys(parsed.env)).toEqual(["production"]);
    expect(live.match(/triggers|crons/g)).toHaveLength(2); // the one production entry: "triggers" + "crons"
  });
});

describe("rollback files never sit in a migrations folder", () => {
  // `wrangler d1 migrations apply` runs every .sql in migrations_dir (backend has
  // no migrations_dir, so it uses backend/migrations). A rollback there would be
  // applied as a migration. Rollbacks live in sibling rollbacks/ folders.
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const dirs = ["../migrations", "../../../backend/migrations"].map((d) => new URL(d, import.meta.url).pathname);
  it("no *rollback*.sql under any migrations folder (including subfolders)", () => {
    const bad = dirs.flatMap(walk).filter((f) => /rollback/i.test(f) && f.endsWith(".sql"));
    expect(bad).toEqual([]);
  });
  it("the moved rollbacks exist in rollbacks/", () => {
    expect(readdirSync(new URL("../rollbacks", import.meta.url).pathname)).toContain("0004_public_change_history.rollback.sql");
  });
  it("every backend migration has its rollback, and no rollback is orphaned", () => {
    const list = (d: string, ext: string) => readdirSync(new URL(`../../../backend/${d}`, import.meta.url).pathname).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort();
    const migrations = list("migrations", ".sql");
    expect(migrations.length).toBeGreaterThan(0);
    expect(list("rollbacks", ".rollback.sql")).toEqual(migrations);
  });
});
