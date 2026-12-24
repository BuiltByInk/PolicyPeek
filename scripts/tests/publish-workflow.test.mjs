// What npm Trusted Publishing and provenance need, checked before a release finds out.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const workflow = read(".github/workflows/publish-packages.yml");
const runbook = read("DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md");

test("every published package names this repo and folder, and is public", () => {
  for (const dir of ["core", "cli", "mcp"]) {
    const pkg = JSON.parse(read(`packages/${dir}/package.json`));
    assert.deepEqual(pkg.repository, { type: "git", url: "git+https://github.com/BuiltByInk/PolicyPeek.git", directory: `packages/${dir}` });
    assert.equal(pkg.publishConfig?.access, "public");
    assert.notEqual(pkg.private, true);
  }
});

test("the token is used only for a first publish", () => {
  assert.match(workflow, /id-token: write/);
  assert.match(workflow, /npm publish .*--provenance/);
  const uses = workflow.split("\n").filter((l) => l.includes("secrets."));
  assert.deepEqual(uses.map((l) => l.trim()), ["NODE_AUTH_TOKEN: ${{ inputs.first_publish == true && secrets.NPM_TOKEN || '' }}"]);
});

test("the runbook's npm trust command matches the workflow", () => {
  const [, file, env] = /--file (\S+) --repo BuiltByInk\/PolicyPeek --env (\S+) --allow-publish/.exec(runbook);
  assert.ok(existsSync(new URL(`../../.github/workflows/${file}`, import.meta.url)));
  assert.match(workflow, new RegExp(`environment: ${env}\\n`));
});
