// "See what you get" on /pricing/ and the lookup, repo, monitoring path on the homepage.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { alertEmail, alertSlack, COPILOT_CHANGE, sampleChange } from "../src/lib/alertSample.ts";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const copilot = tools.find((t) => t.domain === "github.com");
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

let dist, home, preview;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-preview-"));
  runAstroBuild(dist);
  home = readFileSync(join(dist, "index.html"), "utf8");
  preview = readFileSync(join(dist, "pricing/index.html"), "utf8").match(/<section class="preview"[\s\S]*?<\/section>/)[0];
});
after(() => rmSync(dist, { recursive: true, force: true }));

test("the sample alert is word for word what the backend sends", async () => {
  // The backend's imports have no file extension.
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.startsWith(".") && context.parentURL) {
        const url = new URL(`${specifier}.ts`, context.parentURL);
        if (existsSync(url)) return next(url.href, context);
      }
      return next(specifier, context);
    },
  });
  const load = (f) => import(toFileUrl(join(FRONTEND, "../backend/src", f)));
  const { formatChangeAlertText } = await load("watchlistAlerts.ts");
  const { sendWebhook } = await load("webhooks.ts");
  hooks.deregister();
  assert.equal(typeof sendWebhook, "function");

  const c = sampleChange(copilot);
  const row = { tool_name: c.name, domain: c.domain, old_status: c.from, new_status: c.to, changed_at: c.changedAt, tool_summary: c.summary, note: null, watchlist_name: c.watchlist };
  const real = formatChangeAlertText(row, "https://getpolicypeek.com", COPILOT_CHANGE.optOutUrl);
  // The catalog really has this link for the free plan, so a real email would carry it.
  const free = JSON.parse(readFileSync(join(dist, "stack/evaluations.json"), "utf8")).contexts.consumer_free.find((t) => t.domain === c.domain);
  assert.equal(copilot.policy_facts.opt_out_url ?? free.opt_out_url, COPILOT_CHANGE.optOutUrl);
  assert.deepEqual(alertEmail(c), real);
  // Slack: *subject*, the watchlist, then the tool's page.
  const slack = readFileSync(join(FRONTEND, "../backend/src/webhooks.ts"), "utf8");
  assert.ok(slack.includes('case "verdict_changed": return { text: `*${m.subject}*\\nWatchlist: ${m.watchlist.name}\\n${toolUrl(m, m.change.domain)}` };'));
  assert.deepEqual(alertSlack(c), { title: real.subject, lines: ["Watchlist: Primary AI Stack", "https://getpolicypeek.com/tools/github.com/"] });
  assert.ok(decode(preview).includes(real.subject));
  assert.ok(decode(preview).includes(real.body));
});

test("the sample shows a sourced change, and says what is not in a real alert", () => {
  // Today's card still has the "after" quote and verdict.
  assert.equal(copilot.compliance_status, "compliant_with_caveats");
  assert.ok(copilot.summary.includes(COPILOT_CHANGE.after.quote));
  assert.ok(copilot.source_urls.includes(COPILOT_CHANGE.after.source));
  for (const s of [COPILOT_CHANGE.before.quote, COPILOT_CHANGE.after.quote]) assert.ok(decode(preview).includes(s));
  for (const u of [COPILOT_CHANGE.before.source, COPILOT_CHANGE.after.source, COPILOT_CHANGE.optOutUrl]) assert.ok(preview.includes(`href="${u}"`), u);
  assert.match(preview, /We weren't sending alerts then/);
  assert.match(preview, /The before and after quotes aren't part of the message/);
});

test("the board and AI-PBOM samples are labelled, and name the plan they come with", () => {
  assert.match(preview, /The company isn't real/);
  assert.match(preview, /One-page board summary · <strong[^>]*>Free/);
  assert.match(preview, /Signed AI-PBOM · <strong[^>]*>Pro/);
  assert.match(preview, /illustrative-sample-key/);
  const code = JSON.parse(decode(preview.match(/<code[^>]*>([\s\S]*?)<\/code>/)[1]));
  assert.equal(code.payload.vendors[0].domain, "github.com");
});

test("homepage: free lookup, free repo check, paid monitoring, in that order", () => {
  const path = home.match(/<section class="path"[\s\S]*?<\/section>/)[0];
  assert.deepEqual([...path.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ["/tools/", "/stack/#scan", "/pricing/#preview"]);
  const pricing = readFileSync(join(dist, "pricing/index.html"), "utf8");
  for (const [plan, price] of path.matchAll(/(?:Starter|Pro) \$(\d+)\/mo/g)) assert.ok(pricing.includes(`data-price-monthly="$${price}"`), plan);
  // Only Pro signs an AI-PBOM.
  assert.match(path, /Starter watches up to 25 tools\. Pro watches up to 75 and adds signed AI-PBOM exports/);
  assert.ok(home.indexOf('class="hero"') < home.indexOf('class="path"') && home.indexOf('class="path"') < home.indexOf('class="code-tools"'));
});

test("homepage title, description, H1 and search bar are unchanged", () => {
  assert.match(home, /<title>Does it train on your data\? · PolicyPeek<\/title>/);
  assert.ok(decode(home).includes(`<meta name="description" content="PolicyPeek reads AI tools' privacy policies plan by plan and tells you whether they train on your data, quoted from the policy itself, not a guess."`));
  assert.match(home, /<h1[^>]*>Does it train on your data\?<\/h1>/);
  assert.match(home, /<form class="find" action="\/tools\/" method="get" role="search"/);
});

test("no page says that checkout isn't enabled", () => {
  for (const f of ["src/pages/pricing.astro", "src/pages/watchlist.astro", "src/components/MonitorCta.astro"]) {
    assert.doesNotMatch(readFileSync(join(FRONTEND, f), "utf8"), /not yet enabled|on this environment/i, f);
  }
});
