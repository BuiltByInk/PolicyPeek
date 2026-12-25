// The GitHub repo reader behind /stack/. GitHub is mocked: no test goes online.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchRepoFiles, MAX_REPO_FILE_BYTES, parseRepo, REPO_FILES, repoShareUrl } from "../src/lib/githubRepo.ts";

/** `files`: name -> text, or { type, size, res }. Records each request. */
function github(files, listing) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, init });
    const path = url.split("/contents")[1];
    if (!path) {
      return listing ?? Response.json(Object.entries(files).map(([name, f]) => ({ name, type: f.type ?? "file", size: f.size ?? (typeof f === "string" ? f.length : 1) })));
    }
    const f = files[path.slice(1)];
    return typeof f === "string" ? new Response(f) : f.res;
  };
  return { fetcher, calls };
}

test("only owner/repo and the repo's own address are accepted", () => {
  for (const ok of ["a/b", " a/b ", "https://github.com/a/b", "http://www.github.com/a/b/", "github.com/a/b.git", "https://github.com/a/b.git"]) assert.equal(parseRepo(ok), "a/b", ok);
  assert.equal(parseRepo("My-Org_1/repo.name-2"), "My-Org_1/repo.name-2");
  for (const bad of [
    "", "a", "a/", "/b", "a/b/c", "../b", "a/..", "./.", "a/.git", "a b/c", "a/b?x=1", "a/b#x", "a/b%2f..", "a\\b/c", "a/b\nc/d", "https://github.com/a/b/tree/main",
    "https://evil.example/a/b", "https://github.com.evil.example/a/b", "https://github.com@evil.example/a", "https://user:pw@github.com/a/b", "javascript:alert(1)/b",
    "<img src=x>/b", 'a/"onerror=1', "ä/b", `${"a".repeat(40)}/b`, `a/${"b".repeat(101)}`,
  ]) assert.equal(parseRepo(bad), null, bad);
});

test("a bad repo never causes a request", async () => {
  const { fetcher, calls } = github({});
  assert.equal((await fetchRepoFiles("../../user", { fetcher })).ok, false);
  assert.equal(calls.length, 0);
});

test("reads only the eight known files that exist, without a token, cookies or a referrer", async () => {
  const all = Object.fromEntries(REPO_FILES.map((n) => [n, `text of ${n}`]));
  const { fetcher, calls } = github({ ...all, ".env": "SECRET", ".env.local": "SECRET", "prod.env": "SECRET", "README.md": "x", src: { type: "dir" } });
  const r = await fetchRepoFiles("a/b", { fetcher });
  assert.deepEqual(r.files.map((f) => f.name), [...REPO_FILES]);
  assert.equal(REPO_FILES.length, 8);
  assert.deepEqual(calls.map((c) => c.url).sort(), ["", ...REPO_FILES.map((n) => `/${n}`)].map((p) => `https://api.github.com/repos/a/b/contents${p}`).sort());
  for (const { init } of calls) {
    assert.deepEqual(Object.keys(init.headers), ["Accept"]);
    assert.equal(init.credentials, "omit");
    assert.equal(init.referrerPolicy, "no-referrer");
  }
  const two = github({ "go.mod": "module x" });
  await fetchRepoFiles("a/b", two);
  assert.equal(two.calls.length, 2);
});

test("links and folders with a known name are not followed", async () => {
  const { fetcher, calls } = github({ ".env.example": { type: "symlink" }, Dockerfile: { type: "dir" } });
  assert.deepEqual(await fetchRepoFiles("a/b", { fetcher }), { ok: true, files: [], skipped: [] });
  assert.equal(calls.length, 1);
});

test("256 KB is enforced on the listed size and on what actually arrives", async () => {
  const big = "x".repeat(MAX_REPO_FILE_BYTES + 1);
  const { fetcher, calls } = github({ "package.json": big, "go.mod": { size: 5, res: new Response(big) }, "Cargo.toml": "x".repeat(MAX_REPO_FILE_BYTES) });
  const r = await fetchRepoFiles("a/b", { fetcher });
  assert.deepEqual(r.files.map((f) => f.name), ["Cargo.toml"]);
  assert.deepEqual(r.skipped.map((s) => [s.name, s.reason.slice(0, 9)]), [["package.json", "Too large"], ["go.mod", "Too large"]]);
  assert.ok(!calls.some((c) => c.url.endsWith("package.json")), "not downloaded at all");
});

test("one time limit covers the listing and the downloads", async () => {
  const hang = (_url, { signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
  // AbortSignal.timeout doesn't keep Node running by itself.
  const alive = setInterval(() => {}, 1000);
  try {
    assert.match((await fetchRepoFiles("a/b", { fetcher: hang, timeoutMs: 20 })).error, /too long/);
    const { fetcher } = github({ "go.mod": "module x", "package.json": "{}" });
    const r = await fetchRepoFiles("a/b", { fetcher: (u, i) => (u.endsWith("package.json") ? hang(u, i) : fetcher(u, i)), timeoutMs: 50 });
    assert.deepEqual([r.files.length, r.skipped], [1, [{ name: "package.json", reason: "GitHub took too long to answer." }]]);
  } finally {
    clearInterval(alive);
  }
});

test("each GitHub failure gets its own message", async () => {
  const error = async (listing) => (await fetchRepoFiles("a/b", github({}, listing))).error;
  assert.match(await error(new Response("{}", { status: 404 })), /no public repo with files at a\/b/);
  const reset = String(Math.floor(Date.now() / 1000) + 600);
  assert.match(await error(new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset } })), /Try again in about 10 minutes/);
  assert.match(await error(new Response("{}", { status: 429 })), /Try again later/);
  assert.match(await error(new Response("{}", { status: 403 })), /error 403/);
  assert.match(await error(new Response("<html>")), /couldn't be read/);
  assert.match(await error(Response.json({ type: "file" })), /couldn't be read/);
  assert.match((await fetchRepoFiles("a/b", { fetcher: async () => { throw new TypeError("offline"); } })).error, /couldn't be reached/);
});

test("the live link holds only a checked repo and plan", () => {
  assert.equal(repoShareUrl("https://getpolicypeek.com", "a/b", "api_sdk"), "https://getpolicypeek.com/stack/?repo=a/b");
  assert.equal(repoShareUrl("https://getpolicypeek.com", "a/b", "business_team"), "https://getpolicypeek.com/stack/?repo=a/b&plan=business_team");
  assert.equal(repoShareUrl("https://getpolicypeek.com", "a/b", "x&tools=y"), "https://getpolicypeek.com/stack/?repo=a/b");
  assert.equal(repoShareUrl("https://getpolicypeek.com", "a/b&x=<script>", "api_sdk"), null);
});
