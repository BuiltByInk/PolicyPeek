// Watched-URL health (migration 0007). Redirect tests run through the real
// safeFetch with only the network stubbed, so its SSRF checks are exercised too.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeDb, makeR2 } from "../../test-utils/d1shim";
import { checkTarget, defaultDeps, type Deps, type Target } from "../src/watch";
import { isDnsOrTlsError, redirectCandidate, sameRegistrableDomain } from "../src/urlHealth";
import { formatUrlHealth, urlHealthSummary } from "../src/urlHealthSummary";

const dir = (d: string) => new URL(`../${d}/`, import.meta.url).pathname;
const MIGS = readdirSync(dir("migrations")).sort().map((f) => dir("migrations") + f);
const BEFORE = MIGS.filter((f) => !f.includes("0007"));
const UP = readFileSync(`${dir("migrations")}0007_url_health.sql`, "utf8");
const DOWN = readFileSync(`${dir("rollbacks")}0007_url_health.rollback.sql`, "utf8");

const PAGE = `<html><body><main><h1>Privacy Policy</h1>${"<p>Section text that is long enough to count as real content for the check.</p>".repeat(5)}</main></body></html>`;
const URL0 = "https://example.com/privacy";
const target: Target = { id: 1, tool_slug: "example.com", policy_url: URL0, pinned_host: "example.com" };

type Reply = (() => Response) | Error;
const ok: Reply = () => new Response(PAGE, { headers: { "content-type": "text/html" } });
const status = (n: number): Reply => () => new Response(null, { status: n });
const redirect = (n: number, location: string): Reply => () => new Response(null, { status: n, headers: { location } });

let env: { DB: D1Database; SNAPSHOTS: R2Bucket; raw: any };
let deps: Deps;
let pages: Record<string, Reply>;
let requested: string[];
let dns: Record<string, string>;
let day: number;

function setup(migs = MIGS) {
  const db = makeDb(...migs);
  env = { DB: db.d1, SNAPSHOTS: makeR2(), raw: db.raw };
  db.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host) VALUES (?, ?, ?)").run(target.tool_slug, URL0, target.pinned_host);
}
beforeEach(() => {
  setup();
  [pages, requested, dns, day] = [{}, [], {}, 0];
  deps = { ...defaultDeps, sleep: vi.fn(async () => {}), now: () => new Date(Date.UTC(2026, 11, 1 + day, 2)) };
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = input.toString();
    if (url.startsWith("https://cloudflare-dns.com/")) {
      const q = new URL(url).searchParams;
      return Response.json({ Answer: q.get("type") === "A" ? [{ type: 1, data: dns[q.get("name")!] ?? "93.184.216.34" }] : [] });
    }
    requested.push(url);
    const p = pages[url] ?? status(404);
    if (p instanceof Error) throw p;
    return (p as () => Response)();
  }));
});
afterEach(() => vi.unstubAllGlobals());

const run = (t: Target = target) => { day++; return checkTarget(env, `run-${day}`, t, deps); };
const alerts = (where = "1 = 1") => env.raw.prepare(`SELECT * FROM url_health_alert WHERE ${where} ORDER BY id`).all().map((r: object) => ({ ...r }));
const health = () => { const r = env.raw.prepare("SELECT * FROM url_health").get(); return r ? { ...r } : null; };
const targets = () => env.raw.prepare("SELECT policy_url, pinned_host, extra_hosts, active FROM watch_targets").all().map((r: object) => ({ ...r }));

describe("permanent redirects on the same registrable domain", () => {
  it.each([301, 308])("%i to a new path raises one alert with the candidate, and never edits the watched URL", async (code) => {
    const before = targets();
    pages = { [URL0]: redirect(code, "/legal/privacy#top"), "https://example.com/legal/privacy": ok, "https://example.com/legal/privacy#top": ok };
    expect((await run()).status).toBe("ok_first");
    expect(alerts()).toMatchObject([{ alert_type: "permanent_redirect", candidate_url: "https://example.com/legal/privacy", http_status: code, candidate_http_status: 200, consecutive_runs: 1, status: "open", run_id: "run-1" }]);
    await run();
    await run();
    expect(alerts()).toMatchObject([{ consecutive_runs: 3, run_id: "run-3" }]);
    expect(health()).toMatchObject({ kind: "permanent_redirect", consecutive_runs: 3 });
    expect(targets()).toEqual(before);
  });
  it("to an unpinned subdomain: suggested, but that host is never contacted", async () => {
    pages = { [URL0]: redirect(301, "https://www.example.com/privacy"), "https://www.example.com/privacy": ok };
    expect((await run()).status).toBe("flagged_redirect");
    expect(alerts()).toMatchObject([{ candidate_url: "https://www.example.com/privacy", candidate_http_status: null }]);
    expect(requested.some((u) => u.includes("www."))).toBe(false);
  });
  it.each([302, 303, 307])("%i is temporary: no alert", async (code) => {
    pages = { [URL0]: redirect(code, "/en/privacy"), "https://example.com/en/privacy": ok };
    expect((await run()).status).toBe("ok_first");
    expect(alerts()).toEqual([]);
    expect(health()).toBeNull();
  });
  it("a chain suggests the end of its permanent part", async () => {
    pages = { [URL0]: redirect(301, "/a"), "https://example.com/a": redirect(308, "/b"), "https://example.com/b": redirect(302, "/en/b"), "https://example.com/en/b": ok };
    await run();
    expect(alerts()).toMatchObject([{ candidate_url: "https://example.com/b", http_status: 308 }]);
  });
  it("a redirect that ends in a 404 is not a candidate", async () => {
    pages = { [URL0]: redirect(301, "/dead") };
    expect(await run()).toMatchObject({ status: "failed", http_status: 404 });
    expect(alerts()).toEqual([]);
    expect(health()).toMatchObject({ kind: "not_found", candidate_url: null });
  });
  it("nothing is recorded when the permanence check fails or names another destination", async () => {
    for (const second of [new Error("reset"), redirect(301, "/other")]) {
      let n = 0;
      pages = { "https://example.com/new": ok };
      Object.defineProperty(pages, URL0, { get: () => (n++ === 0 ? redirect(301, "/new") : second) });
      expect((await run()).http_status).toBe(200);
    }
    expect(alerts()).toEqual([]);
    expect(health()).toBeNull();
  });
  it("a new candidate replaces the old alert, and a dismissed candidate stays dismissed", async () => {
    pages = { [URL0]: redirect(301, "/a"), "https://example.com/a": ok, "https://example.com/b": ok };
    await run();
    pages[URL0] = redirect(301, "/b");
    await run();
    expect(alerts().map((a: any) => [a.candidate_url, a.status, a.consecutive_runs])).toEqual([["https://example.com/a", "resolved", 1], ["https://example.com/b", "open", 1]]);
    env.raw.exec("UPDATE url_health_alert SET status = 'dismissed' WHERE status = 'open'");
    await run();
    expect(alerts("status = 'open'")).toEqual([]);
    expect(alerts()).toHaveLength(2);
  });
});

describe("unsafe redirects never become a candidate", () => {
  it.each([
    ["another domain", "https://evil.example.net/privacy", "flagged_redirect"],
    ["a lookalike suffix", "https://example.com.evil.net/privacy", "flagged_redirect"],
    ["plain http", "http://example.com/new", "failed"],
    ["an internal address", "https://169.254.169.254/latest", "failed"],
    ["credentials", "https://user:pw@example.com/new", "failed"],
    ["a custom port", "https://example.com:8443/new", "failed"],
  ])("%s", async (_name, location, expected) => {
    pages = { [URL0]: redirect(301, location) };
    expect((await run()).status).toBe(expected);
    expect(alerts()).toEqual([]);
    expect(health()).toBeNull();
    expect(new Set(requested)).toEqual(new Set(["https://example.com/robots.txt", URL0]));
  });
  it("a same-domain host that resolves to a private address", async () => {
    dns["internal.example.com"] = "10.0.0.5";
    pages = { [URL0]: redirect(301, "https://internal.example.com/privacy") };
    expect(await run()).toMatchObject({ status: "failed", reason: "ssrf_blocked_target_resolved_ip" });
    expect(alerts()).toEqual([]);
  });
  it("a same-domain hop that then leaves the domain", async () => {
    pages = { [URL0]: redirect(301, "/moved"), "https://example.com/moved": redirect(301, "https://other.net/privacy") };
    expect((await run()).status).toBe("flagged_redirect");
    expect(alerts()).toEqual([]);
  });
  it("an approved extra host on another domain is followed but not suggested", async () => {
    pages = { [URL0]: redirect(301, "https://other.net/privacy"), "https://other.net/privacy": ok };
    expect((await run({ ...target, extra_hosts: '["other.net"]' })).status).toBe("ok_first");
    expect(alerts()).toEqual([]);
  });
  it("redirectCandidate and sameRegistrableDomain", () => {
    expect(sameRegistrableDomain("a.acme.co.uk", "acme.co.uk")).toBe(true);
    expect(sameRegistrableDomain("acme.co.uk", "other.co.uk")).toBe(false);
    expect(sameRegistrableDomain("x.github.io", "y.github.io")).toBe(false);
    expect(sameRegistrableDomain("10.0.0.1", "10.0.0.1")).toBe(false);
    const from = new URL(URL0);
    for (const bad of ["http://example.com/x", "https://example.com:8443/x", "https://u@example.com/x", "https://evil.net/x", `${URL0}#section`, `https://example.com/${"a".repeat(2_001)}`]) expect(redirectCandidate(from, new URL(bad))).toBeNull();
  });
});

describe("missing pages: 3 runs in a row", () => {
  it("404/410 alert on the third run, once, with no candidate", async () => {
    pages = { [URL0]: status(404) };
    await run();
    pages[URL0] = status(410);
    await run();
    expect(alerts()).toEqual([]);
    expect(health()).toMatchObject({ kind: "not_found", consecutive_runs: 2, http_status: 410 });
    await run();
    await run();
    expect(alerts()).toMatchObject([{ alert_type: "gone", candidate_url: null, http_status: 410, consecutive_runs: 4, status: "open" }]);
    expect(targets()).toMatchObject([{ policy_url: URL0, active: 1 }]);
  });
  it.each([["a working page", ok], ["another kind of failure", status(500)]])("%s breaks the streak", async (_n, reply) => {
    pages = { [URL0]: status(404) };
    await run(); await run();
    pages[URL0] = reply;
    await run();
    expect(health()).toBeNull();
    pages[URL0] = status(404);
    await run(); await run();
    expect(alerts()).toEqual([]);
  });
  it("a retried queue message does not count twice", async () => {
    pages = { [URL0]: status(404) };
    for (let i = 0; i < 4; i++) await checkTarget(env, "same-run", target, deps);
    expect(health()).toMatchObject({ consecutive_runs: 1 });
  });
  it("recovery resolves the alert; a later streak raises a new one", async () => {
    pages = { [URL0]: status(404) };
    await run(); await run(); await run();
    pages[URL0] = ok;
    await run();
    expect(alerts()).toMatchObject([{ status: "resolved" }]);
    pages[URL0] = status(404);
    await run(); await run(); await run();
    expect(alerts().map((a: any) => a.status)).toEqual(["resolved", "open"]);
  });
  it("a dismissed alert is not raised again during the same streak", async () => {
    pages = { [URL0]: status(404) };
    await run(); await run(); await run();
    env.raw.exec("UPDATE url_health_alert SET status = 'dismissed'");
    await run();
    expect(alerts()).toHaveLength(1);
  });
});

describe("DNS and TLS errors", () => {
  const dnsError = Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
  it("are counted even though the robots.txt fetch fails first, and raise no alert", async () => {
    pages = { "https://example.com/robots.txt": dnsError, [URL0]: dnsError };
    for (let i = 0; i < 4; i++) expect((await run()).status).toBe("blocked_robots");
    expect(health()).toMatchObject({ kind: "dns_tls", consecutive_runs: 4 });
    expect(alerts()).toEqual([]);
  });
  it("are counted on the page fetch, thrown or as a Cloudflare 526", async () => {
    pages = { [URL0]: dnsError };
    expect(await run()).toMatchObject({ status: "failed", reason: "network_error" });
    pages[URL0] = status(526);
    await run();
    expect(health()).toMatchObject({ kind: "dns_tls", consecutive_runs: 2, http_status: 526 });
  });
  it("other network errors are not mistaken for them", () => {
    expect(isDnsOrTlsError(new Error("Network connection lost."))).toBe(false);
    expect(isDnsOrTlsError(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } }))).toBe(false);
    expect(isDnsOrTlsError(Object.assign(new TypeError("fetch failed"), { cause: { code: "CERT_HAS_EXPIRED" } }))).toBe(true);
  });
});

describe("migration 0007 and its rollback", () => {
  const schema = () => env.raw.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name").all().map((r: object) => ({ ...r }));
  it("rolls back to exactly the previous schema, keeps existing rows, and can be re-applied", async () => {
    setup(BEFORE);
    const [before, rows] = [schema(), targets()];
    env.raw.exec(UP);
    expect(schema().filter((s: any) => !before.some((b: any) => b.name === s.name)).map((s: any) => s.tbl_name)).toEqual(expect.arrayContaining(["url_health", "url_health_alert"]));
    pages = { [URL0]: redirect(301, "/new"), "https://example.com/new": ok };
    await run();
    expect(alerts()).toHaveLength(1);
    env.raw.exec(DOWN);
    expect(schema()).toEqual(before);
    expect(targets()).toEqual(rows);
    env.raw.exec(UP);
    expect(alerts()).toEqual([]);
  });
  it("the watcher keeps working without the tables (rolled back, or not applied yet)", async () => {
    setup(BEFORE);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    pages = { [URL0]: ok };
    expect((await run()).status).toBe("ok_first");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("url_health_failed"));
    warn.mockRestore();
  });
});

describe("read-only summary", () => {
  it("lists open alerts and failing URLs for active targets, and changes nothing", async () => {
    pages = { [URL0]: status(404) };
    await run(); await run(); await run();
    const changes = () => env.raw.prepare("SELECT total_changes() n").get().n;
    const n = changes();
    const s = await urlHealthSummary(env);
    expect(changes()).toBe(n);
    expect(s).toMatchObject({ open_alerts: [{ alert_type: "gone", consecutive_runs: 3 }], troubled_urls: [{ kind: "not_found", consecutive_runs: 3 }] });
    expect(formatUrlHealth(s)).toContain(`gone (404) for 3 runs, no suggested URL`);
    env.raw.exec("UPDATE watch_targets SET active = 0");
    expect(await urlHealthSummary(env)).toEqual({ open_alerts: [], troubled_urls: [] });
  });
  it("the CLI reads a database file without modifying it", () => {
    const tmp = mkdtempSync(join(tmpdir(), "url-health-"));
    try {
      const file = join(tmp, "w.sqlite");
      const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
      const db = new DatabaseSync(file);
      for (const f of MIGS) db.exec(readFileSync(f, "utf8"));
      db.exec(`INSERT INTO watch_targets (tool_slug, policy_url, pinned_host) VALUES ('example.com', '${URL0}', 'example.com');
        INSERT INTO url_health_alert (created_at, updated_at, run_id, tool_slug, policy_url, alert_type, candidate_url, http_status, consecutive_runs) VALUES ('t', 't', 'r', 'example.com', '${URL0}', 'permanent_redirect', 'https://www.example.com/privacy', 301, 2);`);
      db.close();
      const bytes = readFileSync(file);
      const cli = (...a: string[]) => execFileSync(process.execPath, ["--experimental-strip-types", `${dir("scripts")}url-health.ts`, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      expect(cli(file)).toContain("moved (301) to https://www.example.com/privacy [not fetched: host is not pinned], seen on 2 runs");
      expect(JSON.parse(cli(file, "--json")).open_alerts).toHaveLength(1);
      expect(cli("--sql")).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER)\b/i);
      expect(readFileSync(file).equals(bytes)).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
