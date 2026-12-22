import test from "node:test";
import assert from "node:assert/strict";
import { analyzePullRequestDiff, parseAddedLinesFromDiff, formatMarkdownReport } from "../security-pr-check.mjs";

test("parseAddedLinesFromDiff extracts file paths and line numbers for added lines", () => {
  const diff = [
    "diff --git a/backend/src/foo.ts b/backend/src/foo.ts",
    "--- a/backend/src/foo.ts",
    "+++ b/backend/src/foo.ts",
    "@@ -10,0 +11,2 @@ export function foo() {",
    "+const a = 1;",
    "+const b = 2;",
  ].join("\n");

  const map = parseAddedLinesFromDiff(diff);
  assert.deepEqual(map.get("backend/src/foo.ts"), [
    { line: 11, text: "const a = 1;" },
    { line: 12, text: "const b = 2;" },
  ]);
});

test("clean PR diff passes with no blockers or warnings", () => {
  const result = analyzePullRequestDiff({
    changedFiles: ["frontend/src/pages/about.astro"],
    addedLinesByFile: new Map([
      ["frontend/src/pages/about.astro", [{ line: 5, text: "<p>Updated copy</p>" }]],
    ]),
    repoFiles: ["frontend/src/pages/about.astro"],
  });

  assert.equal(result.status, "PASS");
  assert.equal(result.blockers.length, 0);
  assert.equal(result.warnings.length, 0);
});

test("blocks forbidden secret files and leaked secret patterns", () => {
  const fakeStripeKey = ["sk", "live", "1234567890abcdef1234"].join("_");
  const result = analyzePullRequestDiff({
    changedFiles: ["backend/.dev.vars", "backend/src/billing.ts"],
    addedLinesByFile: new Map([
      ["backend/src/billing.ts", [{ line: 3, text: `const k = "${fakeStripeKey}";` }]],
    ]),
    repoFiles: ["backend/.dev.vars", "backend/src/billing.ts"],
  });

  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockers.some((b) => b.rule === "forbidden-secret-file"));
  assert.ok(result.blockers.some((b) => b.rule === "secret-stripe-live-key"));
});

test("blocks non-timing-safe ADMIN_TOKEN comparison and SQL template interpolation", () => {
  const result = analyzePullRequestDiff({
    changedFiles: ["backend/src/admin.ts"],
    addedLinesByFile: new Map([
      [
        "backend/src/admin.ts",
        [
          { line: 20, text: "if (token === env.ADMIN_TOKEN) return true;" },
          { line: 35, text: "const q = env.DB.prepare(`SELECT * FROM tools WHERE domain = '${domain}'`);" },
        ],
      ],
    ]),
    repoFiles: ["backend/src/admin.ts"],
  });

  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockers.some((b) => b.rule === "non-timing-safe-admin-token"));
  assert.ok(result.blockers.some((b) => b.rule === "sql-template-interpolation"));
});

test("blocks D1 migration without paired rollback and passes when rollback exists", () => {
  const missing = analyzePullRequestDiff({
    changedFiles: ["backend/migrations/2026-12-22-add-watchlist.sql"],
    addedLinesByFile: new Map(),
    repoFiles: ["backend/migrations/2026-12-22-add-watchlist.sql"],
  });
  assert.equal(missing.status, "BLOCKED");
  assert.ok(missing.blockers.some((b) => b.rule === "missing-migration-rollback"));

  const paired = analyzePullRequestDiff({
    changedFiles: ["backend/migrations/2026-12-22-add-watchlist.sql"],
    addedLinesByFile: new Map(),
    repoFiles: [
      "backend/migrations/2026-12-22-add-watchlist.sql",
      "backend/rollbacks/2026-12-22-add-watchlist.sql",
    ],
  });
  assert.equal(paired.status, "PASS");
});

test("blocks incomplete data-updates package and passes when all 4 files exist", () => {
  const incomplete = analyzePullRequestDiff({
    changedFiles: ["data-updates/2026-12-22-fix/apply.sql"],
    addedLinesByFile: new Map(),
    repoFiles: ["data-updates/2026-12-22-fix/apply.sql"],
  });
  assert.equal(incomplete.status, "BLOCKED");
  assert.ok(incomplete.blockers.some((b) => b.rule === "incomplete-data-update-package"));

  const complete = analyzePullRequestDiff({
    changedFiles: ["data-updates/2026-12-22-fix/apply.sql"],
    addedLinesByFile: new Map(),
    repoFiles: [
      "data-updates/2026-12-22-fix/apply.sql",
      "data-updates/2026-12-22-fix/verify.sql",
      "data-updates/2026-12-22-fix/rollback.sql",
      "data-updates/2026-12-22-fix/README.md",
    ],
  });
  assert.equal(complete.status, "PASS");
});

test("blocks unsafe GitHub Actions pull_request_target and untrusted event interpolation", () => {
  const result = analyzePullRequestDiff({
    changedFiles: [".github/workflows/pr.yml"],
    addedLinesByFile: new Map([
      [
        ".github/workflows/pr.yml",
        [
          { line: 4, text: "  pull_request_target:" },
          { line: 12, text: '        run: echo "${{ github.event.pull_request.title }}"' },
        ],
      ],
    ]),
    repoFiles: [".github/workflows/pr.yml"],
  });

  assert.equal(result.status, "BLOCKED");
  assert.ok(result.blockers.some((b) => b.rule === "gha-pull-request-target"));
  assert.ok(result.blockers.some((b) => b.rule === "gha-untrusted-expression"));
});

test("warns on high-risk files and raw HTML sinks without blocking", () => {
  const result = analyzePullRequestDiff({
    changedFiles: ["backend/src/rules.ts", "frontend/src/components/Card.astro"],
    addedLinesByFile: new Map([
      ["frontend/src/components/Card.astro", [{ line: 8, text: "<div set:html={rendered} />" }]],
    ]),
    repoFiles: ["backend/src/rules.ts", "frontend/src/components/Card.astro"],
  });

  assert.equal(result.status, "PASS_WITH_REVIEW_NOTES");
  assert.equal(result.blockers.length, 0);
  assert.ok(result.warnings.some((w) => w.rule === "human-signoff-required"));
  assert.ok(result.warnings.some((w) => w.rule === "xss-sink-review"));

  const md = formatMarkdownReport(result, { baseRef: "origin/main" });
  assert.match(md, /PASS \(Human Security Sign-Off Noted\)/);
  assert.match(md, /SECURITY\.md/);
});
