import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDb, makeR2 } from "../../test-utils/d1shim";
import { normaliseHtml, sha256Hex, unifiedDiff } from "../src/normalise";
import { isAllowed } from "../src/robots";
import { checkTarget, contentKind, onPinnedHost, parseExtraHosts, processHost, runAll, USER_AGENT, type Deps } from "../src/watch";
import { evaluatePendingChanges, MAX_VERDICT_EVALS_PER_RUN } from "../src/evaluatePending";
import { anthropicClient, VERDICT_MODEL } from "../src/model";

const MIG = new URL("../migrations/0001_watcher.sql", import.meta.url).pathname;
const MIG2 = new URL("../migrations/0002_gate_and_queue.sql", import.meta.url).pathname;
const MIG3 = new URL("../migrations/0003_exact_hosts_idempotency_verdicts.sql", import.meta.url).pathname;
const MIG5 = new URL("../migrations/0005_snapshot_raw_copy.sql", import.meta.url).pathname;
const POLICY = "<html><head><title>x</title><script>var t=Date.now()</script></head><body><nav>Home | Pricing</nav><main><h1>Privacy Policy</h1><p>Last updated 2026-11-10 10:31</p><p>We collect account data.&nbsp; We do not sell it.</p>" + "<p>Section text that is long enough to count as real content for the thin-content check.</p>".repeat(4) + "</main><footer>© 2026 Example</footer></body></html>";

function res(body: string, o: { status?: number; ct?: string; finalUrl?: string } = {}) {
  return { status: o.status ?? 200, bytes: new TextEncoder().encode(body), finalUrl: o.finalUrl ?? "https://example.com/privacy", contentType: o.ct ?? "text/html; charset=utf-8", truncated: false };
}

let env: any, deps: Deps & { fetch: any; sleep: any };
beforeEach(() => {
  const db = makeDb(MIG, MIG2, MIG3, MIG5);
  env = { DB: db.d1, SNAPSHOTS: makeR2(), raw: db.raw };
  deps = { fetch: vi.fn(), sleep: vi.fn(async () => {}), now: () => new Date("2026-11-11T02:00:00Z") };
});
const target = { id: 1, tool_slug: "example.com", policy_url: "https://example.com/privacy", pinned_host: "example.com" };

describe("normalise / hash / diff (F7)", () => {
  it("strips scripts, nav, footer, volatile dates and collapses whitespace", () => {
    const t = normaliseHtml(POLICY);
    expect(t).toContain("Privacy Policy\nLast updated\nWe collect account data. We do not sell it.");
    expect(t).not.toMatch(/Date\.now|Pricing|© 2026|2026-11-10/);
  });
  it("same policy with a new timestamp/nonce hashes the same; a wording change doesn't", async () => {
    const a = await sha256Hex(normaliseHtml(POLICY));
    const b = await sha256Hex(normaliseHtml(POLICY.replace("2026-11-10 10:31", "2026-12-01 09:00").replace("© 2026", "© 2027")));
    const c = await sha256Hex(normaliseHtml(POLICY.replace("do not sell", "may sell")));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
  it("unified diff with context; capped at 20 KB", () => {
    const d = unifiedDiff("a\nb\nc\nd", "a\nb\nX\nd");
    expect(d.diff).toContain("-c\n+X");
    expect(d.diff).toMatch(/^--- previous\n\+\+\+ current\n@@ -1,4 \+1,4 @@/);
    expect([d.added, d.removed]).toEqual([1, 1]);
    const big = unifiedDiff(Array.from({ length: 3000 }, (_, i) => `line ${i}`).join("\n"), Array.from({ length: 3000 }, (_, i) => `changed ${i}`).join("\n"));
    expect(big.truncated).toBe(true);
    expect(new TextEncoder().encode(big.diff).byteLength).toBeLessThan(21 * 1024);
  });
});

describe("robots.txt (F5)", () => {
  const txt = "User-agent: *\nDisallow: /private\nAllow: /private/policy$\n\nUser-agent: BadBot\nDisallow: /\n";
  it("group matching, longest match, $ and *", () => {
    expect(isAllowed(txt, "/privacy")).toBe(true);
    expect(isAllowed(txt, "/private/x")).toBe(false);
    expect(isAllowed(txt, "/private/policy")).toBe(true);
    expect(isAllowed("User-agent: PolicyPeek-PolicyWatch\nDisallow: /\nUser-agent: *\nAllow: /", "/privacy")).toBe(false);
    expect(isAllowed("User-agent: *\nDisallow: /*.pdf$", "/terms.pdf")).toBe(false);
    expect(isAllowed("User-agent: *\nDisallow:", "/anything")).toBe(true);
  });
  it("disallowed => blocked_robots, page never fetched; robots cached 24 h", async () => {
    deps.fetch.mockResolvedValueOnce(res("User-agent: *\nDisallow: /privacy", { ct: "text/plain" }));
    const r = await checkTarget(env, "r1", target, deps);
    expect(r).toMatchObject({ status: "blocked_robots", reason: "disallowed_for_our_ua" });
    expect(deps.fetch).toHaveBeenCalledTimes(1);
    await checkTarget(env, "r2", target, deps);
    expect(deps.fetch).toHaveBeenCalledTimes(1); // cached
  });
  it("robots 404 => allow; robots 5xx => treated as disallow for this run", async () => {
    deps.fetch.mockResolvedValueOnce(res("", { status: 404 })).mockResolvedValueOnce(res(POLICY));
    expect((await checkTarget(env, "r", target, deps)).status).toBe("ok_first");
    const t2 = { ...target, tool_slug: "b.example", policy_url: "https://b.example/p", pinned_host: "b.example" };
    deps.fetch.mockResolvedValueOnce(res("", { status: 503 }));
    expect((await checkTarget(env, "r", t2, deps)).status).toBe("blocked_robots");
  });
});

describe("fetch rules (F1, F3, F4, F6, F7)", () => {
  it("https only, our UA, 10 s timeout, 5 MB raw cap on every page fetch", async () => {
    deps.fetch.mockResolvedValueOnce(res("", { status: 404 })).mockResolvedValueOnce(res(POLICY));
    await checkTarget(env, "r", target, deps);
    for (const call of deps.fetch.mock.calls) expect(call[1]).toMatchObject({ httpsOnly: true, userAgent: USER_AGENT, timeoutMs: 10_000, maxBodyBytes: expect.any(Number) });
    expect(deps.fetch.mock.calls[1][1].maxBodyBytes).toBe(5_000_000);
    expect(USER_AGENT).toBe("PolicyPeek-PolicyWatch/1.0 (+https://getpolicypeek.com/about; privacy@getpolicypeek.com)");
    expect((await checkTarget(env, "r", { ...target, policy_url: "http://example.com/privacy" }, deps)).reason).toBe("not_https");
  });
  it("host pin: a redirect off the pinned host is flagged, not hashed or snapshotted", async () => {
    deps.fetch.mockResolvedValueOnce(res("", { status: 404 })).mockResolvedValueOnce(res(POLICY, { finalUrl: "https://other.example.net/privacy" }));
    const r = await checkTarget(env, "r", target, deps);
    expect(r).toMatchObject({ status: "flagged_redirect", final_host: "other.example.net" });
    expect(r.sha256).toBeUndefined();
    expect(env.SNAPSHOTS.store.size).toBe(0);
    expect(onPinnedHost("example.com.evil.example", "example.com")).toBe(false);
  });
  it("a target URL not on its own pinned host is skipped (no fetch)", async () => {
    expect((await checkTarget(env, "r", { ...target, pinned_host: "other.example" }, deps)).reason).toBe("url_not_on_pinned_host");
    expect(deps.fetch).not.toHaveBeenCalled();
  });
  it("content types: html, xhtml, plain and pdf only", () => {
    expect(["text/html; charset=utf-8", "application/xhtml+xml", "text/plain", "application/pdf"].map(contentKind)).toEqual(["html", "html", "text", "pdf"]);
    expect(contentKind("application/json")).toBeNull();
    expect(contentKind("image/png")).toBeNull();
  });
  it("text/markdown is accepted as text: normalised with normaliseText, not parsed as HTML", async () => {
    expect(contentKind("text/markdown; charset=utf-8")).toBe("text");
    expect(contentKind("text/x-markdown")).toBeNull();
    const md = "# Privacy\n\nTabnine has a *no-train-no-retain* policy.\n\n" + "- Tabnine does not train on your code. Long enough line to pass the thin check.\n".repeat(4);
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(md, { ct: "text/markdown; charset=utf-8" })));
    const r = await checkTarget(env, "md1", target, deps);
    expect(r.status).toBe("ok_first");
    expect(r.content_kind).toBe("text");
  });
  it("text/markdown keeps every other guard: off-host redirect still refused", async () => {
    deps.fetch.mockImplementation(async (url: string, o: any) => {
      if (url.endsWith("robots.txt")) return res("", { status: 404 });
      await o.beforeRedirect(new URL("https://evil.example/p.md"));
      return res("x".repeat(500), { ct: "text/markdown" });
    });
    expect((await checkTarget(env, "md2", target, deps)).status).toBe("flagged_redirect");
  });
  it("first snapshot, unchanged, then changed with a stored diff; no snapshot is ever deleted", async () => {
    let n = 0;
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(n++ < 2 ? POLICY : POLICY.replace("do not sell", "may sell"))));
    expect((await checkTarget(env, "r1", target, deps)).status).toBe("ok_first");
    const first = env.raw.prepare("SELECT r2_key, raw_r2_key FROM snapshots ORDER BY id LIMIT 1").get();
    expect((await checkTarget(env, "r2", target, deps)).status).toBe("ok_unchanged");
    const r3 = await checkTarget(env, "r3", target, deps);
    expect(r3.status).toBe("ok_changed");
    const ch = env.raw.prepare("SELECT * FROM changes").get();
    expect(ch).toMatchObject({ tool_slug: "example.com", lines_added: 1, lines_removed: 1 });
    expect(await (await env.SNAPSHOTS.get(ch.diff_r2_key)).text()).toContain("+We collect account data. We may sell it.");
    const del = vi.spyOn(env.SNAPSHOTS, "delete");
    for (let i = 0; i < 12; i++) {
      deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(POLICY.replace("account data", `account data v${i}`))));
      deps.now = () => new Date(Date.UTC(2026, 10, 12 + i, 2));
      expect((await checkTarget(env, `r${i + 4}`, target, deps)).status).toBe("ok_changed");
    }
    // 1 first + 1 change + 12 changes = 14 versions, all kept (was capped at 10).
    expect(env.raw.prepare("SELECT COUNT(*) n FROM snapshots").get().n).toBe(14);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM changes").get().n).toBe(13);
    const keys = [...env.SNAPSHOTS.store.keys()].filter((k: string) => k.startsWith("snapshots/"));
    expect(keys.filter((k: string) => !k.includes("/raw/")).length).toBe(14);
    expect(keys.filter((k: string) => k.includes("/raw/")).length).toBe(14);
    expect(del).not.toHaveBeenCalled();
    // The very first version (cleaned text and raw page) is still there.
    expect(env.raw.prepare("SELECT COUNT(*) n FROM snapshots WHERE r2_key = ?").get(first.r2_key).n).toBe(1);
    expect(await env.SNAPSHOTS.get(first.r2_key)).not.toBeNull();
    expect(await env.SNAPSHOTS.get(first.raw_r2_key)).not.toBeNull();
    // Every row points at real cleaned and raw objects.
    for (const row of env.raw.prepare("SELECT r2_key, raw_r2_key FROM snapshots").all()) {
      expect(env.SNAPSHOTS.store.has(row.r2_key)).toBe(true);
      expect(env.SNAPSHOTS.store.has(row.raw_r2_key)).toBe(true);
    }
  });
  it("on a change, the raw fetched page is saved unmodified next to the cleaned text and linked from the snapshots row", async () => {
    const changed = POLICY.replace("do not sell", "may sell");
    let n = 0;
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(n++ < 1 ? POLICY : changed)));
    await checkTarget(env, "r1", target, deps);
    deps.now = () => new Date("2026-11-12T02:00:00.123Z");
    expect((await checkTarget(env, "r2", target, deps)).status).toBe("ok_changed");
    const row = env.raw.prepare("SELECT * FROM snapshots ORDER BY id DESC LIMIT 1").get();
    const urlHash = (await sha256Hex(target.policy_url)).slice(0, 16);
    const rawSha = await sha256Hex(new TextEncoder().encode(changed));
    // target id + ISO timestamp + content hash, in the same folder as the cleaned text.
    expect(row.raw_r2_key).toBe(`snapshots/example.com/${urlHash}/raw/1-2026-11-12T02-00-00-123Z-${rawSha}.html`);
    expect(row.r2_key.startsWith(`snapshots/example.com/${urlHash}/2026-11-12T02-00-00-123Z-`)).toBe(true);
    const obj = env.SNAPSHOTS.store.get(row.raw_r2_key);
    // Byte-for-byte the fetched page: script, nav, footer and the volatile date all still there.
    expect(Buffer.from(obj.body as Uint8Array).equals(Buffer.from(new TextEncoder().encode(changed)))).toBe(true);
    expect(await (await env.SNAPSHOTS.get(row.raw_r2_key)).text()).toContain("<script>var t=Date.now()</script>");
    expect(obj.meta).toMatchObject({ tool_slug: "example.com", target_id: "1", raw_sha256: rawSha, normalised_sha256: row.sha256, policy_url: target.policy_url });
    // The cleaned text is still what gets diffed.
    expect(await (await env.SNAPSHOTS.get(row.r2_key)).text()).not.toContain("<script>");
  });
  it("no raw copy when the cleaned text is unchanged or only reordered (change detection unchanged)", async () => {
    const A = "<p>Alpha line that is long enough to keep the page above the thin threshold.</p>";
    const B = "<p>Beta line that is long enough to keep the page above the thin threshold too.</p>";
    const page = (x: string, y: string) => `<html><body><main><h1>Privacy</h1>${x}${y}${"<p>Filler sentence so the normalised text is comfortably over two hundred characters.</p>".repeat(3)}</main></body></html>`;
    const bodies = [page(A, B), page(A, B).replace("<html>", "<html lang=en>"), page(B, A)];
    let n = 0;
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(bodies[n++])));
    expect((await checkTarget(env, "r1", target, deps)).status).toBe("ok_first");
    expect(await checkTarget(env, "r2", target, deps)).toMatchObject({ status: "ok_unchanged" });
    expect(await checkTarget(env, "r3", target, deps)).toMatchObject({ status: "ok_unchanged", reason: "reordered_lines_only" });
    expect(env.raw.prepare("SELECT COUNT(*) n FROM snapshots").get().n).toBe(1);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM changes").get().n).toBe(0);
    expect([...env.SNAPSHOTS.store.keys()].filter((k: string) => k.includes("/raw/")).length).toBe(1); // the first snapshot's only
  });
  it("a changed PDF keeps its raw bytes too", async () => {
    const pdf = (s: string) => res(`%PDF-1.4 ${s} %%EOF`, { ct: "application/pdf", finalUrl: "https://example.com/privacy" });
    let n = 0;
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : pdf(n++ < 1 ? "v1" : "v2")));
    await checkTarget(env, "r1", target, deps);
    expect((await checkTarget(env, "r2", target, deps)).status).toBe("ok_changed");
    const row = env.raw.prepare("SELECT * FROM snapshots ORDER BY id DESC LIMIT 1").get();
    expect(row.raw_r2_key).toMatch(/\/raw\/1-.*\.pdf$/);
    expect(await (await env.SNAPSHOTS.get(row.raw_r2_key)).text()).toBe("%PDF-1.4 v2 %%EOF");
  });
  it("runAll: <= 6 hosts in flight, sequential within a host with a 3 s gap", async () => {
    for (let i = 0; i < 9; i++) env.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host) VALUES (?, ?, ?)").run(`h${i}.example`, `https://h${i}.example/p`, `h${i}.example`);
    env.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host) VALUES ('h0.example', 'https://h0.example/terms', 'h0.example')").run();
    let inFlight = 0, maxInFlight = 0;
    const perHost = new Map<string, number>();
    deps.fetch.mockImplementation(async (url: string) => {
      const h = new URL(url).hostname;
      perHost.set(h, (perHost.get(h) ?? 0) + 1);
      expect(perHost.get(h)).toBe(1);
      inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 2));
      inFlight--; perHost.set(h, perHost.get(h)! - 1);
      return url.endsWith("robots.txt") ? res("", { status: 404 }) : res(POLICY, { finalUrl: url });
    });
    const results = await runAll(env, "run-x", deps);
    expect(results).toHaveLength(10);
    expect(maxInFlight).toBeLessThanOrEqual(6);
    expect(deps.sleep).toHaveBeenCalledWith(3000);
    expect(await env.SNAPSHOTS.get(`reports/2026-11-11/changed-tools.md`)).not.toBeNull();
  });
});

describe("host pin is exact (follow-up item 1)", () => {
  it("no wildcard subdomains or implicit www; extra hosts only when listed", () => {
    expect(onPinnedHost("example.com", "example.com")).toBe(true);
    expect(onPinnedHost("EXAMPLE.com.", "example.com")).toBe(true);
    expect(onPinnedHost("www.example.com", "example.com")).toBe(false);
    expect(onPinnedHost("legal.example.com", "example.com")).toBe(false);
    expect(onPinnedHost("www.example.com", "example.com", parseExtraHosts('["www.example.com"]'))).toBe(true);
    expect(onPinnedHost("legal.example.com", "example.com", parseExtraHosts('["www.example.com"]'))).toBe(false);
    expect(parseExtraHosts("not json")).toEqual([]);
    expect(parseExtraHosts(null)).toEqual([]);
  });
  it("shared host: x.notion.site never matches y.notion.site (or notion.site)", () => {
    expect(onPinnedHost("y.notion.site", "x.notion.site")).toBe(false);
    expect(onPinnedHost("notion.site", "x.notion.site")).toBe(false);
    expect(onPinnedHost("evil.x.notion.site", "x.notion.site")).toBe(false);
    expect(onPinnedHost("x.notion.site", "x.notion.site")).toBe(true);
  });
});

// Simulates safeFetch following redirects: calls the beforeRedirect hook for each
// hop BEFORE "requesting" it, like the real wrapper.
function redirectingFetch(chain: Record<string, string>, pages: Record<string, () => ReturnType<typeof res>>, log: string[]) {
  return vi.fn(async (url: string, opts: any) => {
    let cur = url;
    log.push(cur);
    while (chain[cur]) {
      const next = chain[cur];
      if (opts.beforeRedirect) await opts.beforeRedirect(new URL(next), new URL(cur));
      cur = next;
      log.push(cur);
    }
    const p = pages[cur];
    return p ? { ...p(), finalUrl: cur } : res("", { status: 404, finalUrl: cur });
  });
}

describe("per-hop redirect checks (follow-up item 2)", () => {
  it("an off-host redirect is refused before the next hop is requested", async () => {
    const log: string[] = [];
    deps.fetch = redirectingFetch(
      { "https://x.notion.site/privacy": "https://y.notion.site/privacy" },
      { "https://x.notion.site/robots.txt": () => res("", { status: 404 }), "https://y.notion.site/privacy": () => res(POLICY) },
      log
    );
    const t = { id: 1, tool_slug: "x-tool", policy_url: "https://x.notion.site/privacy", pinned_host: "x.notion.site" };
    const r = await checkTarget(env, "r", t, deps);
    expect(r).toMatchObject({ status: "flagged_redirect", final_host: "y.notion.site" });
    expect(log).not.toContain("https://y.notion.site/robots.txt");
    // y.notion.site/privacy appears only as the refused hop, never as a fetched page
    expect(env.SNAPSHOTS.store.size).toBe(0);
    expect(r.sha256).toBeUndefined();
  });
  it("robots.txt is checked for an allowed extra host on a redirect hop, and its Disallow is honoured", async () => {
    const log: string[] = [];
    deps.fetch = redirectingFetch(
      { "https://example.com/privacy": "https://www.example.com/legal/privacy" },
      {
        "https://example.com/robots.txt": () => res("", { status: 404 }),
        "https://www.example.com/robots.txt": () => res("User-agent: *\nDisallow: /legal/", { ct: "text/plain" }),
        "https://www.example.com/legal/privacy": () => res(POLICY),
      },
      log
    );
    const t = { ...target, extra_hosts: '["www.example.com"]' };
    const r = await checkTarget(env, "r", t, deps);
    expect(r).toMatchObject({ status: "blocked_robots", final_host: "www.example.com" });
    expect(r.reason).toContain("disallowed_for_our_ua");
    expect(log).toContain("https://www.example.com/robots.txt");
    expect(env.SNAPSHOTS.store.size).toBe(0);
  });
  it("a same-host redirect to a robots-disallowed path is refused too", async () => {
    const log: string[] = [];
    deps.fetch = redirectingFetch(
      { "https://example.com/privacy": "https://example.com/private/p" },
      { "https://example.com/robots.txt": () => res("User-agent: *\nDisallow: /private", { ct: "text/plain" }), "https://example.com/private/p": () => res(POLICY) },
      log
    );
    expect((await checkTarget(env, "r", target, deps)).status).toBe("blocked_robots");
  });
  it("an allowed redirect on a listed extra host is snapshotted normally", async () => {
    const log: string[] = [];
    deps.fetch = redirectingFetch(
      { "https://example.com/privacy": "https://www.example.com/privacy" },
      { "https://example.com/robots.txt": () => res("", { status: 404 }), "https://www.example.com/robots.txt": () => res("", { status: 404 }), "https://www.example.com/privacy": () => res(POLICY) },
      log
    );
    const r = await checkTarget(env, "r", { ...target, extra_hosts: '["www.example.com"]' }, deps);
    expect(r).toMatchObject({ status: "ok_first", final_host: "www.example.com" });
  });
});

describe("idempotent results on queue retry (follow-up item 3)", () => {
  it("re-processing the same host in the same run writes no second row, fetch or failure count", async () => {
    deps.fetch.mockResolvedValue(res("", { status: 500 }));
    env.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host) VALUES (?, ?, ?)").run(target.tool_slug, target.policy_url, target.pinned_host);
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res("", { status: 500 })));
    await processHost(env, "run-1", [target], deps);
    const calls = deps.fetch.mock.calls.length;
    const again = await processHost(env, "run-1", [target], deps); // retry of the same message
    expect(again[0]).toMatchObject({ status: "failed", replayed: true });
    expect(deps.fetch.mock.calls.length).toBe(calls);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM results WHERE run_id = 'run-1'").get().n).toBe(1);
    expect(env.raw.prepare("SELECT consecutive_failures c FROM watch_targets").get().c).toBe(1);
  });
  it("the DB itself refuses a duplicate (run_id, target) row", () => {
    const ins = "INSERT INTO results (run_id, tool_slug, policy_url, status, checked_at) VALUES ('r', 'a', 'https://a/p', 'failed', 'now')";
    env.raw.prepare(ins).run();
    expect(() => env.raw.prepare(ins).run()).toThrow(/UNIQUE/);
  });
});

describe("verdict step wired after a detected change (follow-up item 4)", () => {
  const CHANGED = POLICY.replace("do not sell", "may sell");
  const quote = "We collect account data. We may sell it.";
  async function seedChange(status: string | null = "compliant") {
    env.raw.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host, card_status, tool_name) VALUES (?, ?, ?, ?, ?)").run("granola.ai", "https://granola.ai/privacy", "granola.ai", status, "Granola");
    const t = { id: 1, tool_slug: "granola.ai", policy_url: "https://granola.ai/privacy", pinned_host: "granola.ai" };
    let n = 0;
    deps.fetch.mockImplementation(async (url: string) => (url.endsWith("robots.txt") ? res("", { status: 404 }) : res(n++ === 0 ? POLICY : CHANGED, { finalUrl: t.policy_url })));
    await checkTarget(env, "run-a", t, deps);
    expect((await checkTarget(env, "run-b", t, deps)).status).toBe("ok_changed");
    return t;
  }
  const models = (dir1: string, dir2 = dir1) => ({
    first: vi.fn(async () => JSON.stringify({ direction: dir1, quotes: [quote] })),
    second: vi.fn(async () => JSON.stringify({ direction: dir2, quotes: [quote] })),
  });

  it("wording-only change -> two separate calls -> proposed_publishes + publishable change_log, linked to the change", async () => {
    const t = await seedChange();
    const m = models("doesnt_train");
    const [r] = await evaluatePendingChanges(env, "run-b", [t], m, deps.now());
    expect(r.publish).toBe(true);
    expect(m.first).toHaveBeenCalledTimes(1);
    expect(m.second).toHaveBeenCalledTimes(1);
    const change = env.raw.prepare("SELECT id FROM changes").get();
    expect(env.raw.prepare("SELECT tool_slug, change_id, new_direction FROM proposed_publishes").get()).toEqual({ tool_slug: "granola.ai", change_id: change.id, new_direction: "doesnt_train" });
    expect(env.raw.prepare("SELECT publishable, verdict_direction_changed FROM change_log").get()).toEqual({ publishable: 1, verdict_direction_changed: 0 });
    expect(env.raw.prepare("SELECT outcome FROM verdict_evals").get().outcome).toBe("proposed");
  });
  it("a retry never re-evaluates (no second model call, no duplicate rows)", async () => {
    const t = await seedChange();
    const m = models("doesnt_train");
    await evaluatePendingChanges(env, "run-b", [t], m, deps.now());
    expect(await evaluatePendingChanges(env, "run-b", [t], m, deps.now())).toHaveLength(0);
    expect(m.first).toHaveBeenCalledTimes(1);
    expect(env.raw.prepare("SELECT COUNT(*) n FROM proposed_publishes").get().n).toBe(1);
  });
  it("direction change -> elliot_queue + non-publishable change_log, no proposal", async () => {
    const t = await seedChange();
    await evaluatePendingChanges(env, "run-b", [t], models("trains_no_opt_out"), deps.now());
    expect(env.raw.prepare("SELECT COUNT(*) n FROM proposed_publishes").get().n).toBe(0);
    expect(env.raw.prepare("SELECT failed_reason FROM elliot_queue").get().failed_reason).toContain("direction_changed");
    expect(env.raw.prepare("SELECT publishable, elliot_approved FROM change_log").get()).toEqual({ publishable: 0, elliot_approved: 0 });
  });
  it("no API key, no card snapshot, or over budget -> queued for Elliot with no model call", async () => {
    let t = await seedChange();
    await evaluatePendingChanges(env, "run-b", [t], null, deps.now());
    expect(env.raw.prepare("SELECT failed_reason FROM elliot_queue").get().failed_reason).toBe("no_model_configured");

    const db = makeDb(MIG, MIG2, MIG3, MIG5);
    env = { DB: db.d1, SNAPSHOTS: makeR2(), raw: db.raw };
    t = await seedChange(null);
    const m = models("doesnt_train");
    await evaluatePendingChanges(env, "run-b", [t], m, deps.now());
    expect(env.raw.prepare("SELECT failed_reason FROM elliot_queue").get().failed_reason).toBe("no_card_snapshot");
    expect(m.first).not.toHaveBeenCalled();

    const db2 = makeDb(MIG, MIG2, MIG3, MIG5);
    env = { DB: db2.d1, SNAPSHOTS: makeR2(), raw: db2.raw };
    t = await seedChange();
    for (let i = 0; i < MAX_VERDICT_EVALS_PER_RUN; i++) env.raw.prepare("INSERT INTO verdict_evals (change_id, run_id, created_at, outcome) VALUES (?, 'run-b', 'x', 'proposed')").run(1000 + i);
    await evaluatePendingChanges(env, "run-b", [t], m, deps.now());
    expect(env.raw.prepare("SELECT failed_reason FROM elliot_queue").get().failed_reason).toBe("verdict_budget_exceeded");
    expect(m.first).not.toHaveBeenCalled();
  });
  it("anthropicClient: fixed endpoint + model, system/user split, no body echoed on error", async () => {
    const f = vi.fn(async (_u: string, init: any) => {
      const b = JSON.parse(init.body);
      expect(b.model).toBe(VERDICT_MODEL);
      expect(b.system).toBe("SYS");
      expect(b.messages).toEqual([{ role: "user", content: "SRC" }]);
      return new Response(JSON.stringify({ content: [{ type: "text", text: "{}" }] }));
    });
    const c = anthropicClient("k", f as any);
    expect(await c([{ role: "system", content: "SYS" }, { role: "user", content: "SRC" }])).toBe("{}");
    expect(f.mock.calls[0][0]).toBe("https://api.anthropic.com/v1/messages");
    const bad = anthropicClient("k", (async () => new Response("secret policy echo", { status: 500 })) as any);
    await expect(bad([{ role: "user", content: "x" }])).rejects.toThrow(/^model_http_500$/);
  });
});

describe("F2 and isolation", () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  it("fetch/normalise/robots code makes no model calls; model calls live only in model.ts", () => {
    const core = ["watch.ts", "normalise.ts", "robots.ts", "health.ts", "urlHealth.ts"].map(read).join("\n");
    expect(core).not.toMatch(/anthropic|openai|gemini|generativelanguage|ModelClient|extractFacts|extraction/i);
    const urls = (read("model.ts").match(/https:\/\/[^\s"'`]+/g) ?? []);
    // Two fixed hosts: Gemini when GEMINI_API_KEY is set, otherwise Anthropic (index.ts modelsFromEnv).
    expect(urls).toEqual(["https://api.anthropic.com/v1/messages", "https://generativelanguage.googleapis.com/v1beta/models"]);
  });
  it("email only from alert.ts via ALERT_EMAIL (production only, no address in code/config, no Telegram); no AI binding, no other DB; only watcher tables are ever written", () => {
    const files = ["watch.ts", "index.ts", "normalise.ts", "robots.ts", "health.ts", "urlHealth.ts", "urlHealthSummary.ts", "evaluateChange.ts", "evaluatePending.ts", "gate.ts", "verdict.ts", "model.ts", "heldLists.ts"];
    const code = files.map(read).join("\n");
    expect(code).not.toMatch(/\.send\(|env\.EMAIL|env\.ALERT_EMAIL|env\.AI\b|\.forward\(|send_email/);
    const alert = read("alert.ts");
    expect(alert.match(/\.send\(/g)).toHaveLength(1);
    expect(alert).toMatch(/env\.ALERT_EMAIL\.send\(\{[^}]*\}[^}]*\bto,/); // destination = ALERT_EMAIL_TO secret
    const all = [...files, "alert.ts"].map(read).join("\n");
    expect(all).not.toMatch(/telegram|api\.telegram/i);
    expect(all).not.toMatch(/elliotink@|@pm\.me|proton/i);
    const written = new Set([...all.matchAll(/\b(?:INSERT(?: OR \w+)? INTO|(?<!DO )UPDATE|DELETE FROM)\s+([a-z_]+)/gi)].map((m) => m[1].toLowerCase()));
    const watcherTables = new Set(["watch_targets", "robots_cache", "runs", "results", "snapshots", "changes", "elliot_queue", "proposed_publishes", "change_log", "verdict_evals", "url_health", "url_health_alert"]);
    for (const t of written) expect(watcherTables.has(t), `writes unexpected table ${t}`).toBe(true);
    expect(written.has("tools")).toBe(false);
    const cfg = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    expect(cfg).not.toMatch(/"ai"|policypeek-db|telegram|@pm\.me|elliotink@/i); // cron placement is asserted in noise.test.ts
    expect(cfg.match(/send_email/g)).toHaveLength(1); // production block only, not dev
    expect(cfg.slice(cfg.indexOf('"production"'))).toContain('"send_email": [{ "name": "ALERT_EMAIL"');
    expect(cfg.match(/"binding": "DB"/g)).toHaveLength(2); // dev + production, both the watcher DB
    expect(cfg.match(/"d1_databases"/g)).toHaveLength(2);
  });
});
