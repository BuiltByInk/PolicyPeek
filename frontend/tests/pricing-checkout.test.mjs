import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DEV_TOOLS_RELEASED } from "../src/devtools.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST_PRICING = resolve(HERE, "../dist/pricing/index.html");
const SRC_PRICING = resolve(HERE, "../src/pages/pricing.astro");

test("pricing page renders Free, Starter, and Pro tiers with Stripe checkout and magic-link controls", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  assert.match(html, /Starter/);
  assert.match(html, /Pro \/ Agency/);
  assert.match(html, /\$29/);
  assert.match(html, /\$89/);
  assert.match(html, /data-select-plan="starter"/);
  assert.match(html, /data-select-plan="pro"/);
  assert.match(html, /data-magic-form/);
  assert.match(html, /data-portal-btn/);
});

test("pricing page source wires /v1/billing/checkout without unsafe innerHTML sinks", () => {
  const src = readFileSync(SRC_PRICING, "utf8");
  assert.match(src, /\/v1\/billing\/checkout/);
  assert.match(src, /\/v1\/billing\/portal/);
  assert.match(src, /\/v1\/auth\/magic-link/);
  assert.match(src, /\/v1\/auth\/verify/);
  assert.match(src, /checkout\.stripe\.com/);
  assert.match(src, /billing\.stripe\.com/);
  assert.doesNotMatch(src, /checkout_url\.startsWith\("https:\/\/"\)/);
  assert.doesNotMatch(src, /portal_url\.startsWith\("https:\/\/"\)/);
  assert.doesNotMatch(src, /\.innerHTML\s*=/);
});

test("pricing lists the Privacy-as-Code features and tags the unreleased ones", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  for (const s of ["For Security &amp; Legal Teams", "Compare plans", "Signed AI-PBOM certificates", "Verified Trust Report", "Self-serve API keys", "Verdict-change alerts", "Save private DPA links", "not monitored", "published verdict changes", "Up to 5 active", "Up to 25"]) assert.ok(html.includes(s), s);
  const rows = [...html.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  for (const feature of ["Self-serve API keys", "Signed AI-PBOM", "Verified Trust Report"]) {
    assert.equal(rows.find((r) => r.includes(feature)).includes("At launch"), !DEV_TOOLS_RELEASED, feature);
  }
  assert.equal(html.includes("At launch"), !DEV_TOOLS_RELEASED);
  // A signature shows that a file was changed. It can't prevent the change.
  assert.doesNotMatch(html, /tamper-?proof/i);
});

// watchlistAlerts.ts sends the old and new verdict only, and watchlist.ts just stores the DPA link.
test("pricing doesn't promise clause diffs, nightly checks or DPA monitoring", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  assert.doesNotMatch(html, /clause diff|exact (?:clause|words)|nightly|time machine alert|instant (?:<strong>)?(?:change |email|alert)/i);
  assert.doesNotMatch(html, /DPA (?:URL|link)s?(?:<\/strong>)? monitoring/i);
});

// Rechecks run oldest first for everyone, the export (lib/auditPack.ts) holds no policy text,
// and the monthly email only says that no verdict change was recorded.
test("pricing doesn't promise priority rechecks, archived snapshots, attestations or audit-ready packs", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  // "attestation" is a field name in the AI-PBOM file, so the sample's JSON is left out. The rest of the page is checked.
  const copy = html.replace(/<pre[^>]*aria-label="AI-PBOM excerpt"[\s\S]*?<\/pre>/, "");
  assert.notEqual(copy, html);
  assert.doesNotMatch(copy, /priority re-?check|fresh review|snapshot|archived|all-?clear|attestation|audit[- ](?:ready|pack|trail|export)|evidence pack|(?:dated|audit-ready) evidence/i);
  for (const s of ["of recorded verdict changes, sent even when there are none", "CSV export</strong> and printable watchlist"]) assert.ok(html.includes(s), s);
  // The CSV really has the two fields the bullet names.
  const csv = readFileSync(resolve(HERE, "../src/lib/auditPack.ts"), "utf8");
  for (const column of ["compliance_status", "last_checked_at", "generated_at_utc"]) assert.ok(csv.includes(`"${column}"`), column);
});

test("the recheck rate on pricing matches the backend cron", () => {
  const per = readFileSync(resolve(HERE, "../../backend/src/cron.ts"), "utf8").match(/MAX_RECHECKS_PER_RUN = (\d+)/)[1];
  assert.ok(readFileSync(DIST_PRICING, "utf8").includes(`up to ${per} catalog tools a day`));
});

test("the plan limits shown match the backend", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  const backend = (f) => readFileSync(resolve(HERE, "../../backend/src", f), "utf8");
  const [pro, starter] = [...backend("customerAuth.ts").matchAll(/maxTools: (\d+),\s+maxWatchlists: (\d+)/g)].map((m) => m.slice(1));
  const keys = backend("apiKeys.ts").match(/MAX_ACTIVE_API_KEYS = (\d+)/)[1];
  const cells = (feature) => [...html.slice(html.indexOf(`>${feature}`, html.indexOf("compare-h"))).split("</tr>")[0].matchAll(/<td[^>]*>([^<]*)/g)].map((m) => m[1].trim());
  assert.deepEqual(cells("Monitored tools"), ["None", `Up to ${starter[0]}`, `Up to ${pro[0]}`]);
  assert.deepEqual(cells("Watchlists"), ["None", starter[1], `Up to ${pro[1]}`]);
  assert.deepEqual(cells("Self-serve API keys"), ["No", "No", `Up to ${keys} active`]);
  // The same limits in the plan cards, the saved-stack banner and the watchlist upgrade notice.
  assert.ok(html.includes(`Up to ${starter[0]} monitored tools`));
  assert.ok(html.includes(`Up to ${pro[0]} monitored tools`));
  assert.ok(readFileSync(SRC_PRICING, "utf8").includes(`stack.length <= ${starter[0]} ? "Starter (up to ${starter[0]} tools)" : "Pro / Agency (up to ${pro[0]} tools)"`));
  assert.ok(readFileSync(resolve(HERE, "../dist/watchlist/index.html"), "utf8").includes(`Starter (up to ${starter[0]} tools) or Pro / Agency (up to ${pro[0]} tools`));
});

test("the alert channels on pricing and the watchlist page are the ones the backend sends to", () => {
  const types = readFileSync(resolve(HERE, "../../backend/src/webhooks.ts"), "utf8").match(/WEBHOOK_TYPES = \[([^\]]*)\]/)[1].match(/\w+/g);
  assert.deepEqual(types, ["slack", "teams", "discord", "generic"]);
  const pricing = readFileSync(DIST_PRICING, "utf8");
  assert.equal(pricing.split("Email, Slack, Microsoft Teams, Discord &amp; webhook alerts").length - 1 >= 2, true);
  assert.doesNotMatch(pricing, /Email (?:&amp;|and) Slack|Email\/Slack/i);
  const select = readFileSync(resolve(HERE, "../dist/watchlist/index.html"), "utf8").match(/<select data-wl-hook-type[\s\S]*?<\/select>/)[0];
  assert.deepEqual([...select.matchAll(/value="(\w+)"/g)].map((m) => m[1]), types);
});
