// Deterministic PR security review scanner aligned with SECURITY.md.
// Local & CI only: reads git diff and repo file paths, never mutates
// infrastructure or requires secrets. Exit code 1 if any BLOCKER is found.
//
//   node scripts/security-pr-check.mjs --base origin/main
//   node scripts/security-pr-check.mjs --base origin/main --summary

import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");

const SECRET_RULES = [
  { id: "anthropic-key", label: "Anthropic API key", regex: /sk-ant-[A-Za-z0-9_-]{20,}/ },
  { id: "stripe-live-key", label: "Stripe live API key", regex: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/ },
  { id: "stripe-webhook-secret", label: "Stripe webhook secret", regex: /\bwhsec_[A-Za-z0-9]{20,}\b/ },
  { id: "private-key", label: "Private key material", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { id: "aws-access-key", label: "AWS access key ID", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "github-pat", label: "GitHub personal access token", regex: /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{30,})\b/ },
  { id: "telegram-bot-token", label: "Telegram bot token", regex: /\b\d{6,}:[A-Za-z0-9_-]{30,}\b/ },
  { id: "resend-api-key", label: "Resend API key", regex: /\bre_[A-Za-z0-9]{20,}\b/ },
];

const HIGH_RISK_FILES = new Map([
  ["backend/src/rules.ts", "Verdict rules invariant — requires Elliot's explicit approval (SECURITY.md Domain 7)."],
  ["backend/src/autoPublish.ts", "Auto-publish review gate — requires Elliot's explicit approval (SECURITY.md Domain 7)."],
  ["backend/src/auth.ts", "Authentication logic — requires security sign-off (SECURITY.md Domain 1)."],
  ["backend/src/clientIp.ts", "Client-IP identity logic — requires security sign-off (SECURITY.md Domain 4)."],
  ["backend/src/internalClient.ts", "Trust in client IPs forwarded by the MCP server — requires security sign-off (SECURITY.md Domain 1 & 4)."],
  ["backend/src/clientRateLimit.ts", "API rate limiting — requires security sign-off (SECURITY.md Domain 4)."],
  ["backend/src/ssrf.ts", "SSRF-safe outbound fetch wrapper — requires security sign-off (SECURITY.md Domain 2)."],
  ["backend/src/rateLimit.ts", "Rate-limiting & concurrency controls — requires security sign-off (SECURITY.md Domain 4)."],
  ["backend/src/securityHeaders.ts", "HTTP security headers & CSP — requires security sign-off (SECURITY.md Domain 3)."],
  ["backend/src/cors.ts", "CORS policy — verify admin routes stay non-permissive (SECURITY.md Domain 1)."],
  ["frontend/functions/_middleware.js", "Pages Functions middleware — verify Accept/Vary & asset path safety (SECURITY.md Domain 3)."],
]);

const UNTRUSTED_GHA_CONTEXT = /\$\{\{\s*github\.event\.(?:pull_request\.(?:title|body|head\.ref|head\.label)|issue\.(?:title|body)|comment\.body|review\.body|head_commit\.message)\s*\}\}/;

function isTestFile(file) {
  return /(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file);
}

function isBinaryOrLockFile(file) {
  return /\.(?:png|ico|woff2?|jpg|jpeg|gif|webp|pdf|zip|lock)$/.test(file) || /(?:^|\/)package-lock\.json$/.test(file);
}

function isCodeFile(file) {
  return /\.(?:[cm]?[jt]sx?|astro)$/.test(file);
}

/**
 * Parse unified diff output (with -U0) into a map of file -> [{ line, text }] for added lines.
 */
export function parseAddedLinesFromDiff(diffText) {
  const addedByFile = new Map();
  let currentFile = null;
  let currentLine = 0;

  for (const rawLine of diffText.split(/\r?\n/)) {
    if (rawLine.startsWith("+++ b/")) {
      currentFile = rawLine.slice(6).trim();
      if (!addedByFile.has(currentFile)) addedByFile.set(currentFile, []);
      continue;
    }
    if (rawLine.startsWith("+++ /dev/null")) {
      currentFile = null;
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(rawLine);
    if (hunk) {
      currentLine = Number.parseInt(hunk[1], 10);
      continue;
    }
    if (!currentFile) continue;
    if (rawLine.startsWith("+") && !rawLine.startsWith("+++")) {
      addedByFile.get(currentFile).push({ line: currentLine, text: rawLine.slice(1) });
      currentLine += 1;
    } else if (!rawLine.startsWith("-") && !rawLine.startsWith("\\")) {
      currentLine += 1;
    }
  }

  return addedByFile;
}

/**
 * Pure deterministic security review analyzer for a PR diff.
 */
export function analyzePullRequestDiff({ changedFiles = [], addedLinesByFile = new Map(), repoFiles = [] }) {
  const blockers = [];
  const warnings = [];
  const repoSet = new Set(repoFiles);

  const addBlocker = (severity, rule, file, line, message, fix) => {
    blockers.push({ severity, rule, file, line, message, fix });
  };
  const addWarning = (rule, file, line, message) => {
    warnings.push({ rule, file, line, message });
  };

  const checkedDataUpdateDirs = new Set();

  for (const file of changedFiles) {
    // 1. Forbidden env / private key files
    if (/(^|\/)(\.env|\.dev\.vars)$/.test(file) || /\.(pem|key)$/.test(file)) {
      addBlocker(
        "CRITICAL",
        "forbidden-secret-file",
        file,
        null,
        "Environment or private-key file must never be committed to git.",
        "Remove the file from git tracking and rotate any exposed credentials immediately."
      );
    }

    // 2. High-risk files requiring human review
    if (HIGH_RISK_FILES.has(file)) {
      addWarning("human-signoff-required", file, null, HIGH_RISK_FILES.get(file));
    }

    if (/(^|\/)wrangler\.(?:toml|jsonc?)$/.test(file)) {
      addWarning("infra-config-change", file, null, "Cloudflare Wrangler config changed — verify no secrets, unintended crons, or live database_id changes.");
    }

    if (/^\.github\/workflows\/.+\.ya?ml$/.test(file)) {
      addWarning("ci-workflow-change", file, null, "GitHub Actions workflow changed — verify least-privilege permissions and no untrusted script injection.");
    }

    if (file === "frontend/data/tools.json") {
      addWarning("catalog-snapshot-edit", file, null, "frontend/data/tools.json modified — confirm it was generated from D1 via scripts/refresh-site.mjs, not edited independently.");
    }

    // 3. Paired rollback required for backend/migrations/*.sql
    const migMatch = /^backend\/migrations\/(.+)\.sql$/.exec(file);
    if (migMatch) {
      const migName = migMatch[1];
      const exactRollback = `backend/rollbacks/${migName}.sql`;
      const hasRollback =
        repoSet.has(exactRollback) ||
        [...repoSet].some((f) => f.startsWith("backend/rollbacks/") && f.endsWith(".sql") && f.includes(migName));
      if (!hasRollback) {
        addBlocker(
          "HIGH",
          "missing-migration-rollback",
          file,
          null,
          `D1 migration "${file}" has no paired rollback file in backend/rollbacks/.`,
          `Add "${exactRollback}" with the reversible rollback SQL for this migration.`
        );
      }
    }

    // 4. Complete 4-file package required for data-updates/<pkg>/
    const dataUpdateMatch = /^data-updates\/([^/]+)\/[^/]+$/.exec(file);
    if (dataUpdateMatch) {
      const pkgDir = dataUpdateMatch[1];
      if (!checkedDataUpdateDirs.has(pkgDir)) {
        checkedDataUpdateDirs.add(pkgDir);
        const required = ["apply.sql", "verify.sql", "rollback.sql", "README.md"];
        const missing = required.filter((name) => !repoSet.has(`data-updates/${pkgDir}/${name}`));
        if (missing.length > 0) {
          addBlocker(
            "HIGH",
            "incomplete-data-update-package",
            `data-updates/${pkgDir}/`,
            null,
            `D1 data-update package is missing required file(s): ${missing.join(", ")}.`,
            "Include apply.sql, verify.sql, rollback.sql, and README.md in every data-updates/<package>/ directory."
          );
        }
      }
    }

    // Line-level checks on added lines (skip the scanner itself so regex definitions don't self-trigger)
    if (isBinaryOrLockFile(file) || file === "scripts/security-pr-check.mjs") continue;
    const addedLines = addedLinesByFile.get(file) ?? [];
    const testFile = isTestFile(file);
    const codeFile = isCodeFile(file);

    for (const { line, text } of addedLines) {
      // 5. Secret-looking strings in added lines
      for (const secret of SECRET_RULES) {
        if (secret.regex.test(text)) {
          addBlocker(
            "CRITICAL",
            `secret-${secret.id}`,
            file,
            line,
            `Added line matches ${secret.label} pattern.`,
            "Remove the secret from code/history, load it from Cloudflare Workers secrets or env vars, and rotate the exposed credential."
          );
        }
      }

      // 6. Client IPs in tracked SQL files
      if (file.endsWith(".sql") && /INSERT\s+INTO[^\n]*anonymous_check_log[^\n]*\d+\.\d+\.\d+\.\d+/i.test(text)) {
        addBlocker(
          "HIGH",
          "client-ip-sql-leak",
          file,
          line,
          "Tracked SQL file contains an INSERT into anonymous_check_log with an IP address.",
          "Strip anonymous_check_log client IP rows before committing SQL files."
        );
      }

      // 7. Code-only checks (skip test files to avoid flagging test mocks/assertions)
      if (codeFile && !testFile) {
        // Non-timing-safe ADMIN_TOKEN comparison
        if (/\bADMIN_TOKEN\b\s*(?:===?|!==?)|(?:===?|!==?)\s*(?:env\.)?ADMIN_TOKEN\b/.test(text)) {
          addBlocker(
            "HIGH",
            "non-timing-safe-admin-token",
            file,
            line,
            "Direct equality comparison against ADMIN_TOKEN is vulnerable to timing attacks.",
            "Use requireAdminToken() / requireAdminBasic() or timingSafeEqual() from backend/src/auth.ts."
          );
        }

        // Unparameterized D1 SQL template interpolation
        if (/\.prepare\s*\(\s*`[^`]*\$\{/.test(text)) {
          addBlocker(
            "CRITICAL",
            "sql-template-interpolation",
            file,
            line,
            "D1 .prepare() uses template-literal interpolation (${...}), risking SQL injection.",
            "Use static SQL with '?' placeholders and pass values via .bind(...)."
          );
        }

        // Dynamic code execution
        if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(text)) {
          addBlocker(
            "HIGH",
            "dynamic-code-execution",
            file,
            line,
            "Dynamic code execution (eval / new Function) is disallowed.",
            "Replace with explicit, statically typed logic."
          );
        }

        // XSS sinks needing manual sanitization verification
        if (/\bset:html\b|\binnerHTML\b|\bdangerouslySetInnerHTML\b/.test(text)) {
          addWarning(
            "xss-sink-review",
            file,
            line,
            "Raw HTML sink added (set:html / innerHTML / dangerouslySetInnerHTML) — verify strict escaping/sanitization (SECURITY.md Domain 3)."
          );
        }
      }

      // 8. GitHub Actions workflow security checks
      if (/^\.github\/workflows\/.+\.ya?ml$/.test(file)) {
        if (/^\s*pull_request_target\s*:/.test(text)) {
          addBlocker(
            "CRITICAL",
            "gha-pull-request-target",
            file,
            line,
            "Workflow triggers on pull_request_target, which runs with base-repo privileges on untrusted PRs.",
            "Use pull_request with permissions: contents: read instead."
          );
        }
        if (UNTRUSTED_GHA_CONTEXT.test(text)) {
          addBlocker(
            "HIGH",
            "gha-untrusted-expression",
            file,
            line,
            "Untrusted GitHub event field interpolated directly in workflow YAML (script injection risk).",
            "Pass untrusted values via an intermediate env: variable instead of ${{ ... }} inside run:."
          );
        }
      }
    }
  }

  const status = blockers.length > 0 ? "BLOCKED" : warnings.length > 0 ? "PASS_WITH_REVIEW_NOTES" : "PASS";
  return { status, changedFilesCount: changedFiles.length, blockers, warnings };
}

export function formatMarkdownReport(result, { baseRef = "origin/main" } = {}) {
  const lines = [];
  const badge =
    result.status === "BLOCKED"
      ? "BLOCKED"
      : result.status === "PASS_WITH_REVIEW_NOTES"
        ? "PASS (Human Security Sign-Off Noted)"
        : "PASS";

  lines.push(`## PolicyPeek PR Security Review — ${badge}`);
  lines.push("");
  lines.push(`- **Base ref:** \`${baseRef}\``);
  lines.push(`- **Files scanned:** ${result.changedFilesCount}`);
  lines.push(`- **Blockers:** ${result.blockers.length}`);
  lines.push(`- **Review notes / human sign-off triggers:** ${result.warnings.length}`);
  lines.push("- **Standard:** `SECURITY.md`");
  lines.push("");

  if (result.blockers.length > 0) {
    lines.push("### Blockers (Must Fix Before Merge)");
    for (const b of result.blockers) {
      const loc = b.line ? `\`${b.file}:${b.line}\`` : `\`${b.file}\``;
      lines.push(`- **[${b.severity}] \`${b.rule}\`** (${loc}): ${b.message}`);
      lines.push(`  - *Required fix:* ${b.fix}`);
    }
    lines.push("");
  }

  if (result.warnings.length > 0) {
    lines.push("### Security Review Notes (Verify Against `SECURITY.md`)");
    for (const w of result.warnings) {
      const loc = w.line ? `\`${w.file}:${w.line}\`` : `\`${w.file}\``;
      lines.push(`- **\`${w.rule}\`** (${loc}): ${w.message}`);
    }
    lines.push("");
  }

  if (result.blockers.length === 0 && result.warnings.length === 0) {
    lines.push("No automated security blockers or high-risk surface triggers detected in this PR diff.");
    lines.push("");
  }

  return lines.join("\n");
}

function runGit(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${(r.stderr || r.stdout || "").trim()}`);
  }
  return r.stdout;
}

function resolveBaseRef(requestedBase, cwd) {
  if (requestedBase) return requestedBase;
  for (const candidate of ["origin/main", "main", "HEAD~1"]) {
    const check = spawnSync("git", ["rev-parse", "--verify", "--quiet", candidate], { cwd, encoding: "utf8" });
    if (check.status === 0) return candidate;
  }
  return "HEAD";
}

function main() {
  const args = process.argv.slice(2);
  let requestedBase = null;
  let writeSummary = false;

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--base" && args[i + 1]) {
      requestedBase = args[i + 1];
      i += 1;
    } else if (args[i] === "--summary") {
      writeSummary = true;
    }
  }

  const baseRef = resolveBaseRef(requestedBase, REPO);
  const diffRange = baseRef === "HEAD" ? "HEAD" : `${baseRef}...HEAD`;

  const changedFiles = runGit(["diff", "--name-only", "--diff-filter=ACMR", diffRange], REPO)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const diffText = runGit(["diff", "-U0", "--diff-filter=ACMR", diffRange], REPO);
  const addedLinesByFile = parseAddedLinesFromDiff(diffText);

  const repoFiles = runGit(["ls-files"], REPO)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Include newly added untracked/staged files if running locally before commit
  for (const f of changedFiles) {
    if (!repoFiles.includes(f)) repoFiles.push(f);
  }

  const result = analyzePullRequestDiff({ changedFiles, addedLinesByFile, repoFiles });
  const report = formatMarkdownReport(result, { baseRef });

  console.log(report);
  if (writeSummary && process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`, "utf8");
  }

  process.exit(result.blockers.length > 0 ? 1 : 0);
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  main();
}
