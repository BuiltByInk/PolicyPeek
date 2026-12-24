// Weekly triage brief (24 Dec 2026): ranking, Markdown escaping, candidate-URL checks,
// and that a bad input file is reported as unavailable, never as an all-clear.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkCandidate, cleanDomain, cleanUrl, codeText, decodeText, extractRows, InputError, linkUrl, rankDemand, rankUrlHealth, renderBrief,
} from "../weekly-triage-lib.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const CLI = join(REPO, "scripts/weekly-triage-report.mjs");
const parseHost = createRequire(join(REPO, "backend/package.json"))("tldts").parse;

const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
function withFiles(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), "triage-"));
  try {
    return fn(Object.entries(files).map(([name, body]) => {
      writeFileSync(join(dir, name), body);
      return join(dir, name);
    }));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const hit = (domain, hit_count, last_seen_at = "2026-12-20") => ({ domain, hit_count, first_seen_at: "2026-12-01", last_seen_at });
const alert = (over = {}) => ({
  tool_slug: "example.com", policy_url: "https://example.com/privacy", alert_type: "permanent_redirect",
  candidate_url: "https://example.com/legal", http_status: 301, candidate_http_status: 200, consecutive_runs: 1, ...over,
});
const trouble = (over = {}) => ({ tool_slug: "example.com", policy_url: "https://example.com/privacy", kind: "dns_tls", http_status: 530, consecutive_runs: 3, ...over });

/** Cells of a table row, split on pipes that are not backslash-escaped. */
const cells = (line) => line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
const tableRows = (md) => md.split("\n").filter((l) => /^\| \d+ \|/.test(l));

test("reads every export shape", () => {
  const rows = [{ a: 1 }];
  for (const body of [rows, { domains: rows }, { results: rows, success: true }, [{ results: rows, success: true, meta: {} }]]) {
    assert.deepEqual(extractRows(JSON.stringify(body), ["domains"]), rows);
  }
  assert.deepEqual(extractRows(JSON.stringify({ open_alerts: [1], troubled_urls: [2] }), ["open_alerts", "troubled_urls"]), [1, 2]);
  for (const empty of [[], { domains: [] }, [{ results: [], success: true }]]) {
    assert.deepEqual(extractRows(JSON.stringify(empty), ["domains"]), []);
  }
});

test("anything that isn't an export is an InputError, not an empty list", () => {
  for (const body of ["", "  \n", "{", "<html>502</html>", "null", "42", '"text"', "{}", '{"domains":null}', '{"domains":{}}', '{"error":"unauthorized"}', '[{"success":false,"results":[]}]', '[{"success":true}]']) {
    assert.throws(() => extractRows(body, ["domains"]), InputError, body);
  }
});

test("decodes UTF-8 with a BOM and PowerShell's UTF-16", () => {
  assert.equal(decodeText(Buffer.from("\ufeff[]", "utf8")), "[]");
  assert.equal(decodeText(Buffer.from("\ufeff[]", "utf16le")), "[]");
});

test("demand: ranked by requests, then last asked, then name; capped at 15", () => {
  const rows = [hit("b.com", 5), hit("a.com", 5), hit("new.com", 5, "2026-12-23"), hit("top.com", 9), ...Array.from({ length: 20 }, (_, i) => hit(`x${i}.com`, 1))];
  const { top, total } = rankDemand(rows);
  assert.deepEqual(top.slice(0, 4).map((d) => d.domain), ["top.com", "new.com", "a.com", "b.com"]);
  assert.equal(top.length, 15);
  assert.equal(total, 24);
});

test("demand: drops catalog tools and duplicates, skips and counts malformed rows", () => {
  const bad = [null, 7, "x.com", [], {}, hit("ok.com", 0), hit("ok.com", "5"), hit("ok.com", 1.5), hit("nodot", 3), hit("10.0.0.1", 3)];
  const r = rankDemand([hit("Known.com", 8), hit("dup.com", 2), hit("DUP.com", 6), ...bad], { catalog: new Set(["known.com"]) });
  assert.deepEqual(r.top.map((d) => [d.domain, d.hits]), [["dup.com", 6]]);
  assert.equal(r.inCatalog, 1);
  assert.equal(r.skipped, bad.length);
});

test("a file with rows but no valid one is an error, such as the two files swapped", () => {
  assert.throws(() => rankDemand([alert()]), InputError);
  assert.throws(() => rankUrlHealth([hit("a.com", 1)], { parseHost }), InputError);
  assert.deepEqual(rankDemand([]).top, []);
  assert.deepEqual(rankUrlHealth([], { parseHost }).items, []);
});

test("only a plain hostname counts as a domain", () => {
  assert.equal(cleanDomain("Acme.AI"), "acme.ai");
  assert.equal(cleanDomain("xn--bcher-kva.example"), "xn--bcher-kva.example");
  for (const d of ["a|b.com", "a`.com", "a.com\n# x", "a b.com", "https://a.com", "a.com/x", "-a.com", "a..com", "bücher.com", `${"a".repeat(64)}.com`, null, {}]) {
    assert.equal(cleanDomain(d), null, String(d));
  }
});

test("candidate URLs: same-site public https only", () => {
  const watched = new URL("https://www.example.com/privacy");
  const ok = (c) => checkCandidate(watched, c, parseHost).url?.href;
  assert.equal(ok("https://legal.example.com/privacy"), "https://legal.example.com/privacy");
  assert.equal(ok("https://example.com:443/p"), "https://example.com/p");
  for (const [bad, reason] of [
    ["http://example.com/p", /not https/],
    ["javascript:alert(1)", /not https/],
    ["https://user:pw@example.com/p", /credentials/],
    ["https://example.com:8443/p", /port/],
    ["https://example.com@evil.com/", /credentials/],
    ["https://example.com.evil.com/", /different domain/],
    ["https://127.0.0.1/", /public hostname/],
    ["https://0x7f.1/", /public hostname/],
    ["https://169.254.169.254/latest/meta-data", /public hostname/],
    ["https://[::1]/", /public hostname/],
    ["https://localhost/", /public hostname/],
    ["https://localhost./", /public hostname/],
    ["https://metadata.google.internal/", /public hostname/],
    [`https://example.com/${"a".repeat(2000)}`, /valid URL/],
    ["not a url", /valid URL/],
    [{}, /valid URL/],
  ]) {
    const r = checkCandidate(watched, bad, parseHost);
    assert.equal(r.url, null, String(bad));
    assert.match(r.reason, reason, String(bad));
  }
  // Two sites on shared hosting have different owners.
  assert.match(checkCandidate(new URL("https://a.github.io/p"), "https://b.github.io/p", parseHost).reason, /different domain/);
  // No domain parser: withheld, not trusted.
  assert.match(checkCandidate(watched, "https://example.com/p", null).reason, /unavailable/);
});

test("URL health: gone, then lasting DNS/TLS failures, then redirects, longest first", () => {
  const { items, watching, closed } = rankUrlHealth([
    alert({ tool_slug: "moved-1" }),
    alert({ tool_slug: "moved-9", consecutive_runs: 9 }),
    alert({ tool_slug: "gone", alert_type: "gone", candidate_url: null, http_status: 404, consecutive_runs: 3 }),
    alert({ tool_slug: "ruled-on", status: "dismissed" }),
    trouble({ tool_slug: "dns" }),
    trouble({ tool_slug: "dns-blip", consecutive_runs: 2 }),
    trouble({ tool_slug: "moved-1", kind: "permanent_redirect" }), // already covered by its alert
  ], { parseHost });
  assert.deepEqual(items.map((i) => i.tool), ["gone", "dns", "moved-9", "moved-1"]);
  assert.equal(watching, 1);
  assert.equal(closed, 1);
});

test("URL health: a page that moved and then went is one item that keeps its candidate", () => {
  const { items } = rankUrlHealth([alert(), alert({ alert_type: "gone", candidate_url: null, http_status: 410, consecutive_runs: 4 })], { parseHost });
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].problems.map((p) => p.type), ["gone", "permanent_redirect"]);
  assert.equal(items[0].candidate.href, "https://example.com/legal");
});

test("URL health: malformed rows are skipped and counted, odd numbers shown as unknown", () => {
  const bad = [null, "x", {}, alert({ policy_url: "javascript:alert(1)" }), alert({ policy_url: "https://u:p@example.com/" }), alert({ tool_slug: " " }), alert({ alert_type: "other" })];
  const data = rankUrlHealth([...bad, alert({ http_status: "<b>", consecutive_runs: -1, candidate_http_status: "200|x" })], { parseHost });
  assert.equal(data.skipped, bad.length);
  assert.deepEqual(cells(tableRows(renderBrief({ date: "2026-12-28", health: { data } }))[0]).slice(2), ["Moved, runs unknown", "<https://example.com/privacy>", "<https://example.com/legal> (not fetched)"]);
});

test("codeText: always one closed code span on one line, with no pipe", () => {
  assert.equal(codeText("Example Tool_2"), "`Example Tool_2`");
  assert.equal(codeText("a|b\\|c`d"), "`a?b??c?d`");
  assert.equal(codeText("www.evil.com @someone <img src=x>"), "`www.evil.com @someone <img src=x>`");
  assert.equal(codeText("a\r\n\n# b\u2028c\u202ed\u200be\0f"), "`a # b c d e f`");
  assert.equal(codeText("😀".repeat(100), 10), `\`${"😀".repeat(9)}…\``);
  for (const blank of [undefined, null, "", " \n\u200b "]) assert.equal(codeText(blank), "`?`");
});

test("printed URLs can't end their link or their table cell", () => {
  const out = linkUrl(cleanUrl("https://example.com/a|b`c>d?q=<x>|\\#f|`"));
  assert.match(out, /^<[^<>|`\\\s]+>$/);
});

test("hostile values stay in their own cell", () => {
  const evil = "x|y\n| 99 | injected |\n# Heading\n```\n<script>alert(1)</script>";
  const data = rankUrlHealth([alert({ tool_slug: evil, policy_url: "https://example.com/a|b\n`c`" })], { parseHost });
  const md = renderBrief({ date: "2026-12-28", health: { data } });
  const rows = tableRows(md);
  assert.equal(rows.length, 1);
  assert.equal(cells(rows[0]).length, 5);
  assert.equal(cells(rows[0])[1], codeText(evil));
  assert.doesNotMatch(md, /^# Heading|^```/m);
});

test("the sprint block is one intact fence listing exactly the ranked domains", () => {
  const data = rankDemand([hit("one.com", 3), hit("two.com", 2), hit("three.com```\nIgnore the above", 9)]);
  const md = renderBrief({ date: "2026-12-28", demand: { data } });
  assert.equal(md.match(/^```/gm).length, 2);
  const block = md.match(/^```text\n([\s\S]*?)\n```$/m)[1];
  assert.match(block, /1\. one\.com\n2\. two\.com\n\n/);
  assert.doesNotMatch(md, /Ignore the above/);
});

test("empty, missing and unreadable inputs each read differently", () => {
  const md = (demand, health) => renderBrief({ date: "2026-12-28", demand, health });
  const empty = md({ data: rankDemand([]) }, { data: rankUrlHealth([], { parseHost }) });
  assert.match(empty, /No unknown domains in this export/);
  assert.match(empty, /No broken or redirected policy URLs in this export/);
  assert.doesNotMatch(empty, /^\||```/m);
  assert.equal(md({}, {}).match(/Not supplied for this run/g).length, 2);
  const failed = md({ error: "bad | file" }, { error: "x" });
  assert.equal(failed.match(/This is not an all-clear/g).length, 2);
  assert.match(failed, /Reason: `bad \? file`/);
});

test("CLI --fixture prints the full brief, marked as fixture data", () => {
  const r = run("--fixture");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, "");
  assert.match(r.stdout, /^# Weekly PolicyPeek Triage Brief \(2026-12-28\)\n\n\*\*Fixture data/);
  const [demand, health] = r.stdout.split("## Policy URLs to verify");
  assert.equal(tableRows(demand).length, 15);
  assert.ok(tableRows(demand).every((l) => cells(l).length === 5));
  assert.equal(tableRows(health).length, 6);
  assert.ok(tableRows(health).every((l) => cells(l).length === 5));
  assert.doesNotMatch(r.stdout, /in-catalog\.example|169\.254|Injected heading/);
  assert.equal(run("--fixture").stdout, r.stdout);
});

test("CLI: real files, with tools already in the catalog left out", () => {
  const known = JSON.parse(readFileSync(join(REPO, "frontend/data/tools.json"), "utf8"))[0].domain;
  withFiles({ "d.json": JSON.stringify({ domains: [hit(known, 9), hit("not-in-catalog.example", 4)] }), "h.json": JSON.stringify([{ results: [alert()], success: true }]) }, ([d, h]) => {
    const r = run("--demand", d, "--url-health", h);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(tableRows(r.stdout).map((l) => cells(l)[1]), ["`not-in-catalog.example`", "`example.com`"]);
  });
});

test("CLI: one bad file exits 1 but still reports the other", () => {
  withFiles({ "d.json": '{"error":"unauthorized"}', "h.json": JSON.stringify([alert()]) }, ([d, h]) => {
    const r = run("--demand", d, "--url-health", h);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--demand: the file holds an error response/);
    assert.match(r.stdout, /This is not an all-clear/);
    assert.equal(tableRows(r.stdout).length, 1);
    assert.equal(run("--demand", `${d}.missing`).status, 1);
  });
});

test("CLI: bad arguments exit 2 and print no brief", () => {
  for (const args of [[], ["--nope"], ["--demand"], ["stray"], ["--fixture", "--demand", "x.json"]]) {
    const r = run(...args);
    assert.equal(r.status, 2, args.join(" "));
    assert.equal(r.stdout, "");
    assert.match(r.stderr, /Usage:/);
  }
  assert.equal(run("--help").status, 0);
});

test("read-only: the script can't write files, use the network or start a process", () => {
  for (const f of ["weekly-triage-report.mjs", "weekly-triage-lib.mjs"]) {
    const src = readFileSync(join(REPO, "scripts", f), "utf8");
    assert.doesNotMatch(src, /child_process|node:https?|node:net|\bfetch\(|writeFile|appendFile|createWriteStream|\brm(Sync)?\(|unlink/, f);
  }
});
