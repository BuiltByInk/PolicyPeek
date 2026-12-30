// /privacy notice (2026-11-10, Security review blocker 1).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
let dist;
const read = (p) => readFileSync(join(dist, p), "utf8");
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");

before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-privacy-test-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("/privacy/ is built, indexable and in the sitemap", () => {
  const h = read("privacy/index.html");
  assert.match(h, /<title>Privacy notice · PolicyPeek<\/title>/);
  assert.doesNotMatch(h, /noindex/);
  const sm = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f)).map(read).join("");
  assert.match(sm, /https:\/\/getpolicypeek\.com\/privacy\//);
});

test("/privacy/ covers blocker 1: who, purpose, lawful basis, retention, recipients, rights, ICO, objection, outreach and watcher data, IPs", () => {
  const t = text(read("privacy/index.html"));
  for (const needle of [
    "Elliot Inkley", "controller", "hello@getpolicypeek.com", "privacy@example.com",
    "legitimate interests", "Article 6(1)(f)",
    "12 months after", "24 months after our first email", "whichever comes first",
    "deleted automatically early the next day (UTC)", "Our own application logs don't record IP addresses",
    "add your address and your company's domain", "Only Elliot reads replies. No AI service reads reply content.",
    "Cloudflare (hosting, email sending and routing; US)", "Proton (Elliot's mailbox; Switzerland)",
    "doesn't store the message text or attachments",
    "name, job title and signature", "compliance", "UK Extension to the EU-US Data Privacy Framework",
    "UK International Data Transfer Addendum", "Switzerland (UK adequacy)", "When we start",
    "Cloudflare", "Proton", "Anthropic",
    "SPF, DKIM and DMARC",
    "PolicyPeek-PolicyWatch/1.0", "robots.txt", "latest 10 versions",
    "IP address",
    // Domain counts: backend/src/v2/unknownDemand.ts.
    "We don't record who asked", "about 14 days after", "about 90 days after the last request", "The extension's lookups aren't counted",
    // Extension 0.3.0: the button on listed tools, and the team policy (extension/popup.js, policy.js).
    'press "Get DPA and latest facts", which sends that tool\'s domain name', "it is stored on your device only and never sent to us",
    // GitHub repo scan on /stack/ (src/lib/githubRepo.ts).
    "If you scan a GitHub repo on our stack page, or open a link that does, your browser fetches its project files directly from GitHub, which sees your IP address and the repo name. The files aren't sent to us.",
    // Slack command: backend/src/v2/slackCommand.ts.
    "each time someone uses it, Slack will send us what they typed", "We won't store or log any of it",
    // Badge and listing emails to vendors.
    "a role address that the company publishes (such as privacy@, security@, hello@ or partnerships@)",
    "to tell a company about its PolicyPeek page and the free badge it can use, with the same limits, records and right to object as below",
    "Information Commissioner's Office", "ico.org.uk/make-a-complaint",
    "Reply \"stop\"", "object",
    "The use of information received from Chrome APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.",
  ]) assert.ok(t.includes(needle), `missing: ${needle}`);
});

// backend/src/customerAuth.ts, billing.ts, apiKeys.ts, watchlist.ts, webhooks.ts.
test("/privacy/ covers optional customer accounts, and no longer says there are none", () => {
  const h = read("privacy/index.html");
  const t = text(h);
  assert.match(h, /<h2 id="accounts"/);
  for (const needle of [
    "we set no cookies unless you sign in to an optional account", "pp_session", "up to 30 days",
    "Your email address", "Stripe customer ID and subscription ID", "we never receive your full card number",
    "Watchlists:", "a hash of each key", "Slack, Microsoft Teams, Discord or other webhook address",
    "We store the address and the secret themselves, not a hash", "Article 6(1)(b)",
    "Stripe (payments; US)", "Resend (sign-in and alert emails; US)", "The webhook service you choose",
    "we don't delete these automatically yet", "We keep them until you ask us to delete them",
  ]) assert.ok(t.includes(needle), `missing: ${needle}`);
  for (const bad of ["There are no accounts", "the site sets no cookies", "don't use accounts"])
    assert.ok(!t.includes(bad), `must not contain: ${bad}`);
});

test("/privacy/ makes no ICO-registration, InkLLM, sales or paid claims, and no 'already live' claims for unshipped parts", () => {
  const t = text(read("privacy/index.html")).toLowerCase();
  for (const bad of ["this is done automatically", "if you ask, your company", "we may use ai tools", "company.com", "fee"])
    assert.ok(!t.includes(bad), `must not contain: ${bad}`);
  // The only ICO mentions allowed are the complaint route.
  const icoMentions = t.match(/\bico\b/g) ?? [];
  assert.ok(icoMentions.length <= 2, `unexpected ICO mentions: ${icoMentions.length}`);
  assert.ok(!t.includes("regist"));
  // 11:28 UK: only Elliot reads replies; no Grok Bot / AI assistant anywhere.
  for (const bad of ["grok", "research assistant", "ai assistant", "replies are read by elliot and"])
    assert.ok(!t.includes(bad), `must not contain: ${bad}`);
  assert.match(t, /cloudflare is a us company; transfers rely on the uk extension/);
  assert.ok(!/\[[^\]]*(confirm|tbc|todo)[^\]]*\]/.test(t), "no visible placeholders");
  // The site menus link to /pricing/ on every page, so this checks everything except <nav>.
  const notice = text(read("privacy/index.html").replace(/<nav[\s\S]*?<\/nav>/g, " ")).toLowerCase();
  assert.ok(notice.includes("legitimate interests"));
  for (const bad of ["registered with the ico", "ico registration", "registration number", "inkllm", "gumroad", "pricing", "buy ", "paid plan", "premium", "subscribe"])
    assert.ok(!notice.includes(bad), `must not contain: ${bad}`);
});

test("every page's footer links the privacy notice", () => {
  for (const p of ["index.html", "about/index.html", "methodology/index.html", "privacy/index.html"]) {
    assert.match(read(p), /<footer class="site">[\s\S]*href="\/privacy\/"[\s\S]*<\/footer>/, p);
  }
});
