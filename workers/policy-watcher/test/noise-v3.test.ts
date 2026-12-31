// Noise fix v3 (1 Dec 2026, after production run run-2026-12-01T08-43-45-160Z).
// That run flagged 4 ok_changed; only Gemini's "past chats" -> "past chats and
// tasks" was real. The other three were page furniture:
//   - GitHub changelog post: "Related posts" sidebar churn (+6/-6)
//   - HubSpot KB article: one related-content link dropped (-1)
//   - Writesonic terms: a promo banner dropped (-1)
// The HTML below is modelled on those page types (we can't fetch the live pages
// from CI); each pattern is tested both by class/id token and without any
// helpful class, so the fix doesn't depend on one site's markup.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDb, makeR2 } from "../../test-utils/d1shim";
import { LINK_MARK, NORMALISER_VERSION, isChromeAttrs, normaliseHtml, normaliseText, onlyLinkLinesChanged, removeRelatedBlocks, sha256Hex } from "../src/normalise";
import { checkTarget, type Deps } from "../src/watch";

const MIG = ["0001_watcher.sql", "0002_gate_and_queue.sql", "0003_exact_hosts_idempotency_verdicts.sql", "0005_snapshot_raw_copy.sql"].map((f) => new URL(`../migrations/${f}`, import.meta.url).pathname);
const h = async (html: string) => sha256Hex(normaliseHtml(html));

// ---------- GitHub changelog post with a "Related posts" sidebar ----------
const GH_BODY = `
<p>We're updating our Privacy Statement and Terms of Service to explain how we use your data. These changes take effect on April 24, 2026.</p>
<p>From that date, interaction data from Copilot Free, Pro and Pro+ users, including inputs, outputs and code snippets, may be used to train and improve our AI models unless you opt out.</p>
<p>You can opt out at any time in your Copilot settings under "Allow GitHub to use my data for AI model training". Copilot Business and Copilot Enterprise customers are not affected by this change.</p>
<p>We do not use private repository content at rest to train models. For more details, see the GitHub Privacy Statement and the updated Terms of Service.</p>`;
const ghCards = (titles: string[]) => titles.map((t, i) => `
        <li class="py-3 border-bottom color-border-muted">
          <a class="Link--primary text-bold f5-mktg" href="/changelog/2026-11-2${i}-${i}/">${t}</a>
          <div class="d-flex flex-items-center mt-1"><span class="f6 color-fg-muted">Nov 2${i}</span>
          <a class="Label Label--secondary ml-2" href="/changelog/label/${i % 2 ? "copilot" : "actions"}/">${i % 2 ? "copilot" : "actions"}</a></div>
        </li>`).join("");
const TITLES_A = ["Copilot code review now supports custom instructions", "Actions: larger runners for public repositories", "Dependabot grouped security updates are generally available", "Secret scanning adds 12 new partner patterns", "Copilot Chat in GitHub Mobile adds image input", "Codespaces prebuild retention policy update"];
const TITLES_B = ["GitHub Models adds new model families", "Copilot coding agent is now available on Pro", "Actions cache service v2 migration complete", "Code scanning default setup for monorepos", "Enterprise audit log streaming to Datadog", "Merge queue supports required deployments"];
const ghPage = (titles: string[], sidebarAttrs = `class="col-12 col-lg-4 pl-lg-5"`, body = GH_BODY) => `<!DOCTYPE html>
<html lang="en-US"><head><title>Updates to our privacy statement - GitHub Changelog</title><script>window.dataLayer=[]</script></head>
<body class="wp-singular changelog-template-default single single-changelog">
<header class="Header-mktg"><a href="/">GitHub Blog</a></header>
<main id="start-of-content">
  <div class="container-xl mx-auto p-responsive-blog">
    <div class="d-flex flex-wrap gutter-spacious">
      <article class="col-12 col-lg-8 post-changelog">
        <h1 class="h3-mktg">Updates to our Privacy Statement and Terms of Service: How we use your data</h1>
        <div class="post-content f4-mktg">${body}</div>
        <a class="Label" href="/changelog/label/account-management/">account management</a>
      </article>
      <div ${sidebarAttrs}>
        <div class="position-sticky top-0">
          <h2 class="h6-mktg text-uppercase color-fg-muted">Related posts</h2>
          <ul class="list-style-none">${ghCards(titles)}
          </ul>
          <a class="Link--secondary f6" href="/changelog/">See all changelog posts</a>
        </div>
      </div>
    </div>
  </div>
</main>
<footer class="footer-mktg">© 2026 GitHub, Inc.</footer>
</body></html>`;

// ---------- HubSpot knowledge base article with "Related content" ----------
const HS_BODY = `
<h1>Manage how HubSpot AI uses your data for training</h1>
<p>HubSpot AI features may use customer data to improve the models that power them. Super admins can control this setting for the whole account.</p>
<h2>Turn off AI model training</h2>
<p>In your HubSpot account, click the settings icon in the top navigation bar. In the left sidebar menu, navigate to Account Management &gt; AI. Click the Data tab, then clear the Allow HubSpot to use your data to train AI models checkbox.</p>
<p>When this setting is turned off, HubSpot will stop using new data from your account to train AI models. Data already used for training is not removed from existing models.</p>`;
const HS_LINKS = ["Understand HubSpot AI features and data usage", "Set up HubSpot AI tools and settings", "Use Breeze Assistant in HubSpot", "Manage your account's data privacy settings"];
const hsPage = (links: string[], wrapperAttrs = `class="kb-article__related"`) => `<html><head><title>HubSpot Knowledge Base</title></head><body>
<div class="kb-header">Knowledge Base</div>
<main class="kb-main"><article class="kb-article">
  <div class="kb-article__body">${HS_BODY}</div>
  <div ${wrapperAttrs}>
    <h3 class="kb-article__related-title">Related content</h3>
    <ul>${links.map((l) => `<li><a href="https://knowledge.hubspot.com/x/${l.length}">${l}</a></li>`).join("")}</ul>
  </div>
</article></main></body></html>`;

// ---------- Writesonic terms page with a promo banner ----------
const WS_BODY = `
<h1>Terms of Service</h1>
<p>These Terms of Service govern your access to and use of the Writesonic platform, including our website, APIs and related services.</p>
<h2>4. Your Content</h2>
<p>You retain ownership of the content you submit to the Services. You grant us a limited licence to process your content solely to provide and improve the Services.</p>
<h2>5. Acceptable Use</h2>
<p>You must not use the Services to generate unlawful, harmful or infringing material, or to attempt to reverse engineer the models we use.</p>`;
const wsPage = (banner: string) => `<html><body>
${banner}
<div class="navbar w-nav"><a href="/">Writesonic</a></div>
<div class="legal-section"><div class="container">${WS_BODY}</div></div>
</body></html>`;
const PROMO_CLASSED = `<div class="announcement-banner"><div class="container"><a href="/pricing?utm_source=banner">🎉 Cyber Monday: 50% off all annual plans - ends tonight →</a></div></div>`;
const PROMO_UNCLASSED = `<div class="bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-center py-2 text-sm"><a href="/pricing">🎉 Cyber Monday: 50% off all annual plans - ends tonight →</a></div>`;

// ---------- Gemini support page (the one real change) ----------
const geminiPage = (wording: string, related: string[] = ["Manage your Gemini Apps Activity", "Delete your Gemini Apps activity"]) => `<html><body>
<div class="hcfe-header">Gemini Apps Help</div>
<article class="article"><section class="article-container">
<h1>Use Gemini Apps with your past chats</h1>
<p>Gemini Apps can use information from your ${wording} to give you more helpful and personalised responses. This feature is on by default for eligible users.</p>
<p>When Keep Activity is on, Google uses your Gemini Apps Activity, including your conversations, to provide, improve and develop Google products and services and machine-learning technologies.</p>
<p>You can turn this off at any time in Settings &amp; help &gt; Personal context. Turning it off does not delete past activity; to do that, delete your Gemini Apps Activity.</p>
<p>Human reviewers read, annotate and process some conversations. Please don't enter confidential information that you wouldn't want a reviewer to see.</p>
</section>
<div class="related-articles"><h2>Related resources</h2><ul>${related.map((r) => `<li><a href="/gemini/answer/1">${r}</a></li>`).join("")}</ul></div>
</article></body></html>`;

describe("v3: related-posts / related-content blocks are stripped before diffing", () => {
  it("GitHub changelog: swapping all 6 'Related posts' titles does not change the hash (heading match, utility classes only)", async () => {
    expect(await h(ghPage(TITLES_B))).toBe(await h(ghPage(TITLES_A)));
    const t = normaliseHtml(ghPage(TITLES_A));
    expect(t).toContain("may be used to train and improve our AI models unless you opt out");
    expect(t).not.toMatch(/Related posts|Copilot code review now supports|See all changelog posts/);
  });
  it("GitHub changelog: the same sidebar matched by whole class token (related-posts) or id", async () => {
    for (const attrs of [`class="col-lg-4 related-posts"`, `id="related-posts"`, `class="yarpp-related"`, `class="jp-relatedposts"`]) {
      const plain = (titles: string[]) => ghPage(titles, attrs).replace(/<h2[^>]*>Related posts<\/h2>/, "");
      expect(await h(plain(TITLES_B)), attrs).toBe(await h(plain(TITLES_A)));
    }
  });
  it("HubSpot KB: a dropped 'Related content' link does not change the hash (by heading, and by class token)", async () => {
    expect(await h(hsPage(HS_LINKS.slice(0, 3)))).toBe(await h(hsPage(HS_LINKS)));
    const byClass = (l: string[]) => hsPage(l, `class="related-content"`).replace(/<h3[^>]*>Related content<\/h3>/, "");
    expect(await h(byClass(HS_LINKS.slice(1)))).toBe(await h(byClass(HS_LINKS)));
    expect(normaliseHtml(hsPage(HS_LINKS))).toContain("clear the Allow HubSpot to use your data to train AI models checkbox.");
  });
  it("other common headings: 'More from …', 'You may also like', 'Read next', 'Related articles'", async () => {
    for (const heading of ["More from the GitHub Blog", "You may also like", "Read next", "Related articles", "Recommended for you"]) {
      const p = (n: number) => `<main><h1>Privacy</h1>${GH_BODY}<section class="mt-6"><h3>${heading}</h3><div>${TITLES_A.slice(0, n).map((t) => `<div class="card"><a href="/x">${t}</a></div>`).join("")}</div></section></main>`;
      expect(await h(p(5)), heading).toBe(await h(p(6)));
    }
  });
  it("matches whole tokens only: policy sections that merely mention 'related' or 'promotion' are kept", () => {
    expect(isChromeAttrs(`class="related-parties"`)).toBe(false);
    expect(isChromeAttrs(`id="promotional-communications"`)).toBe(false);
    expect(isChromeAttrs(`class="relatedness"`)).toBe(false);
    expect(isChromeAttrs(`class="related-posts"`)).toBe(true);
    expect(isChromeAttrs(`class="promo-banner"`)).toBe(true);
    const html = `<main><h1>Privacy</h1>${GH_BODY}<section id="related-parties"><h2>Related parties and affiliates</h2><p>We may share data with our corporate affiliates for the purposes described in this policy.</p></section><section id="promotional-communications"><h2>Promotional communications</h2><p>You can unsubscribe from marketing email at any time.</p></section></main>`;
    const t = normaliseHtml(html);
    expect(t).toContain("We may share data with our corporate affiliates");
    expect(t).toContain("You can unsubscribe from marketing email at any time.");
  });
  it("a 'Related …' heading inside the policy itself never takes the policy with it", () => {
    const html = `<main><div class="policy"><h1>Privacy</h1>${GH_BODY}<h2>Related</h2><p>See also our Cookie Policy, which explains how we use cookies on this site.</p></div></main>`;
    const t = normaliseHtml(html);
    expect(t).toContain("We do not use private repository content at rest to train models.");
    expect(t).toContain("See also our Cookie Policy, which explains how we use cookies on this site.");
    expect(removeRelatedBlocks(`<body class="related"><p>x</p></body>`)).toContain("<p>x</p>");
  });
});

describe("v3: promo / announcement banners are stripped", () => {
  it("Writesonic: a dropped announcement-banner does not change the hash", async () => {
    expect(await h(wsPage(PROMO_CLASSED))).toBe(await h(wsPage("")));
    for (const attrs of [`class="promo"`, `id="announcement-bar"`, `class="site-banner"`, `class="hello-bar"`, `class="top-banner sticky"`]) {
      expect(await h(wsPage(`<div ${attrs}><p>Black Friday: save 40% on Business plans.</p></div>`)), attrs).toBe(await h(wsPage("")));
    }
  });
  it("a <body> or <main> carrying a promo class is never removed", () => {
    expect(normaliseHtml(`<html><body class="promo"><main class="announcement">${WS_BODY}</main></body></html>`)).toContain("You retain ownership of the content you submit");
  });
});

describe("v3: link-only lines", () => {
  it("a line that is only a link title is marked; a sentence inside or around a link is not", () => {
    const t = normaliseHtml(`<main>${WS_BODY}<p><a href="/a">Data Processing Addendum</a></p><p><a href="/b">Terms</a> · <a href="/c">Privacy</a></p><p>Read our <a href="/d">Privacy Policy</a> for details on retention.</p><p><a href="/e">We delete inactive accounts after 24 months.</a></p></main>`);
    const lines = t.split("\n");
    expect(lines).toContain(`${LINK_MARK}Data Processing Addendum`);
    expect(lines.some((l) => l.startsWith(LINK_MARK) && l.includes("Terms") && l.includes("Privacy"))).toBe(true);
    expect(lines).toContain("Read our Privacy Policy for details on retention.");
    expect(lines).toContain("We delete inactive accounts after 24 months.");
    expect(lines.filter((l) => l.startsWith(LINK_MARK) && /Terms of Service|You retain/.test(l))).toEqual([]);
  });
  it("markdown / plain-text pages: a line that is only [title](url) is link-only", () => {
    expect(normaliseText("[Related: AI settings](https://x.example/ai)\nWe do not train on your data.")).toBe(`${LINK_MARK}[Related: AI settings](https://x.example/ai)\nWe do not train on your data.`);
  });
  it("onlyLinkLinesChanged is true only when every added/removed line is link-only", () => {
    const base = `Policy sentence one.\n${LINK_MARK}Old related post\nPolicy sentence two.`;
    expect(onlyLinkLinesChanged(base, base.replace("Old related post", "New related post"))).toBe(true);
    expect(onlyLinkLinesChanged(base, base.replace(`${LINK_MARK}Old related post\n`, ""))).toBe(true);
    expect(onlyLinkLinesChanged(base, base.replace("sentence two", "sentence 2"))).toBe(false);
    expect(onlyLinkLinesChanged(base, base.replace("Old related post", "New related post").replace("one.", "one, updated."))).toBe(false);
    expect(onlyLinkLinesChanged(base, base)).toBe(false);
  });
  it("chrome lines are still dropped when they are links ('Share', 'Edit this page')", () => {
    expect(normaliseHtml(`<main>${WS_BODY}<p><a href="#">Share</a></p><p><a href="/edit">Edit this page</a></p></main>`)).not.toMatch(/Share|Edit this page/);
  });
});

function res(body: string) {
  return { status: 200, bytes: new TextEncoder().encode(body), finalUrl: "https://example.com/privacy", contentType: "text/html", truncated: false };
}
let env: any, deps: Deps & { fetch: any };
const target = { id: 1, tool_slug: "example.com", policy_url: "https://example.com/privacy", pinned_host: "example.com" };
const serve = (html: string) => deps.fetch.mockImplementation(async (u: string) => (u.endsWith("robots.txt") ? { ...res(""), status: 404 } : res(html)));
const changes = () => env.raw.prepare("SELECT COUNT(*) n FROM changes").get().n;
const snapshots = () => env.raw.prepare("SELECT COUNT(*) n FROM snapshots").get().n;
let run = 0;
const check = async (html: string) => { serve(html); return checkTarget(env, `r${++run}`, target, deps); };
beforeEach(() => {
  const db = makeDb(...MIG);
  env = { DB: db.d1, SNAPSHOTS: makeR2(), raw: db.raw };
  deps = { fetch: vi.fn(), sleep: vi.fn(async () => {}), now: () => new Date(`2026-12-01T0${run % 10}:00:00Z`) };
});

describe("watch: the 1 Dec 08:43 run replayed", () => {
  it("GitHub related-posts churn -> ok_unchanged, no change row", async () => {
    expect((await check(ghPage(TITLES_A))).status).toBe("ok_first");
    expect((await check(ghPage(TITLES_B))).status).toBe("ok_unchanged");
    expect(changes()).toBe(0);
  });
  it("HubSpot related link dropped -> ok_unchanged, no change row", async () => {
    await check(hsPage(HS_LINKS));
    expect((await check(hsPage(HS_LINKS.slice(0, 3)))).status).toBe("ok_unchanged");
    expect(changes()).toBe(0);
  });
  it("Writesonic promo banner dropped (announcement-banner class) -> ok_unchanged, no change row", async () => {
    await check(wsPage(PROMO_CLASSED));
    expect((await check(wsPage(""))).status).toBe("ok_unchanged");
    expect(changes()).toBe(0);
  });
  it("Writesonic promo banner dropped (Tailwind classes only, banner is one link line) -> ok_unchanged link_only_lines, baseline kept", async () => {
    await check(wsPage(PROMO_UNCLASSED));
    expect(await check(wsPage(""))).toMatchObject({ status: "ok_unchanged", reason: "link_only_lines" });
    expect(changes()).toBe(0);
    expect(snapshots()).toBe(1);
  });
  it("an unlabelled link list losing an item (no heading, no class) -> ok_unchanged link_only_lines, baseline kept", async () => {
    const p = (n: number) => `<main>${WS_BODY}<ul>${HS_LINKS.slice(0, n).map((l) => `<li><a href="/k">${l}</a></li>`).join("")}</ul></main>`;
    await check(p(4));
    expect(await check(p(3))).toMatchObject({ status: "ok_unchanged", reason: "link_only_lines" });
    expect(changes()).toBe(0);
    expect(snapshots()).toBe(1);
  });
  it("Gemini: 'past chats' -> 'past chats and tasks' is still ok_changed, and the diff shows it", async () => {
    await check(geminiPage("past chats"));
    const r = await check(geminiPage("past chats and tasks"));
    expect(r.status).toBe("ok_changed");
    expect(changes()).toBe(1);
    const diff = [...env.SNAPSHOTS.store.entries()].find(([k]: [string]) => k.startsWith("diffs/"))![1].body as string;
    expect(diff).toMatch(/^-Gemini Apps can use information from your past chats to give/m);
    expect(diff).toMatch(/^\+Gemini Apps can use information from your past chats and tasks to give/m);
  });
  it("a one-word wording change in policy text is ok_changed, even alongside related-link churn", async () => {
    await check(ghPage(TITLES_A));
    const r = await check(ghPage(TITLES_B, undefined, GH_BODY.replace("We do not use private repository", "We may use private repository")));
    expect(r.status).toBe("ok_changed");
    expect(changes()).toBe(1);
    const diff = [...env.SNAPSHOTS.store.entries()].find(([k]: [string]) => k.startsWith("diffs/"))![1].body as string;
    expect(diff).toContain("+We may use private repository content at rest to train models.");
    expect(diff).not.toMatch(/GitHub Models adds new model families/);
  });
  it("a one-word change next to a dropped related link on Gemini is ok_changed", async () => {
    await check(geminiPage("past chats"));
    expect((await check(geminiPage("past chats", ["Manage your Gemini Apps Activity"]).replace("on by default", "off by default"))).status).toBe("ok_changed");
    expect(changes()).toBe(1);
  });
});

describe(`watch: normaliser bump to v${NORMALISER_VERSION}`, () => {
  const ageSnapshot = (version: string | undefined, prefixText = "") => {
    const [key, v] = [...env.SNAPSHOTS.store.entries()].find(([k]: [string]) => k.startsWith("snapshots/") && !k.includes("/raw/"))!;
    env.SNAPSHOTS.store.set(key, { body: prefixText + v.body, meta: { ...v.meta, normaliser: version } });
    if (prefixText) env.raw.prepare("UPDATE snapshots SET sha256 = 'v2hash'").run();
  };
  it("is v4", () => expect(NORMALISER_VERSION).toBe("4"));
  it("a v2 snapshot whose text differs (old related-posts lines) re-baselines once: ok_first, no change row", async () => {
    await check(ghPage(TITLES_A));
    ageSnapshot("2", "Related posts\nCopilot code review now supports custom instructions\nNov 20\n");
    const r = await check(ghPage(TITLES_B));
    expect(r.status).toBe("ok_first");
    expect(r.reason).toBe(`rebaselined (previous snapshot: normaliser v2; now v${NORMALISER_VERSION}); no change recorded`);
    expect(changes()).toBe(0);
    expect((await check(ghPage(TITLES_A))).status).toBe("ok_unchanged");
    expect(changes()).toBe(0);
  });
  it("a v2 snapshot with identical text is stamped with the current version (no change row), so the next real change is NOT swallowed", async () => {
    await check(wsPage(""));
    ageSnapshot("2");
    const r = await check(wsPage(""));
    expect(r).toMatchObject({ status: "ok_unchanged", reason: `normaliser_stamped (v2 -> v${NORMALISER_VERSION}, text identical)` });
    expect([...env.SNAPSHOTS.store.values()].filter((x: any) => x.meta?.normaliser === NORMALISER_VERSION)).toHaveLength(1);
    expect((await check(wsPage("").replace("limited licence", "perpetual licence"))).status).toBe("ok_changed");
    expect(changes()).toBe(1);
  });
});
