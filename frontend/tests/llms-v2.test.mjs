// llms.txt v2 (D3, Marketing's best-answer plan, 18 Nov 2026): every rated
// tool listed from tools.json, counts that add up, and the same rated count
// the tool pages use. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const rated = tools.filter((t) => t.compliance_status !== "not_ai_tool");
const { VERDICTS } = JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e",
  `const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, "src/verdicts.ts")))}); console.log(JSON.stringify({ VERDICTS: m.VERDICTS }));`], { encoding: "utf8" }));

let dist, llms, full;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-llms-test-"));
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
  llms = readFileSync(join(dist, "llms.txt"), "utf8");
  full = readFileSync(join(dist, "llms-full.txt"), "utf8");
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("## Tools lists every rated tool once, with its badge label and a working .md twin; not-an-AI-tool pages are left out", () => {
  const section = llms.split("\n## Tools\n")[1].split("\n## ")[0];
  const lines = section.trim().split("\n");
  assert.equal(lines.length, rated.length);
  for (const t of rated) {
    const line = lines.find((l) => l.includes(`(https://getpolicypeek.com/tools/${t.domain}.md)`));
    assert.ok(line, `${t.domain} listed`);
    assert.ok(line.startsWith(`- [Does ${t.name} train on your data?]`), t.domain);
    assert.ok(line.includes(`: ${VERDICTS.find((v) => v.status === t.compliance_status).label}.`), `${t.domain} badge label`);
    assert.ok(existsSync(join(dist, `tools/${t.domain}.md`)), `${t.domain}.md exists`);
    if (t.last_checked_at) assert.match(line, /Checked \d{1,2} [A-Z][a-z]{2,3} \d{4}\.$/);
  }
  for (const t of tools.filter((x) => x.compliance_status === "not_ai_tool")) assert.ok(!section.includes(`/tools/${t.domain}`), t.domain);
  assert.doesNotMatch(section, /\bcompliant\b/i);
  assert.ok(full.includes(section.trim()), "llms-full.txt carries the same list");
});

test("counts add up: header = rated AI tools (same figure as tool pages), breakdown sums to the total", () => {
  assert.match(llms, new RegExp(`\\. ${rated.length} AI tools rated, `));
  // llms.txt v3 (10 Dec 2026): "72 AI tools rated (43 train by default: 29 with
  // opt-out, 14 with no opt-out; 18 don't train; 8 policy unclear; 3 company-wide
  // policy). 1 additional checked site (…) is excluded … (73 entries total)."
  const counts = llms.match(/^Current counts: (.*)$/m)[1];
  const n = (s) => tools.filter((t) => t.compliance_status === s).length;
  const cm = counts.match(/^(\d+) AI tools rated \((\d+) train by default: (\d+) with opt-out, (\d+) with no opt-out; (\d+) don't train; (\d+) policy unclear; (\d+) company-wide policy\)\./);
  assert.ok(cm, counts);
  const [ratedN, tbd, opt, noOpt, no, unclear, shared] = cm.slice(1).map(Number);
  assert.equal(ratedN, rated.length);
  assert.equal(tbd, opt + noOpt, "train-by-default = opt-out + no opt-out");
  assert.equal(ratedN, tbd + no + unclear + shared, "the parts sum to the rated count");
  assert.deepEqual([opt, noOpt, no, unclear, shared], [n("compliant_with_caveats"), n("not_compliant"), n("compliant"), n("unrated"), n("shared_domain_unverified")]);
  const excluded = tools.filter((t) => t.compliance_status === "not_ai_tool");
  if (excluded.length) {
    assert.ok(counts.includes(`(${excluded.map((t) => t.domain).sort().join(", ")})`), "excluded site named");
    assert.match(counts, new RegExp(`\\(${tools.length} entries total\\)\\.$`));
    assert.equal(ratedN + excluded.length, tools.length);
  }
  // Last updated = dataset version (newest data date), not the build date.
  const data = JSON.parse(readFileSync(join(dist, "data/policypeek.json"), "utf8"));
  assert.match(llms, new RegExp(`^Last updated: ${data.version}$`, "m"));
  // ## Data repeats the same split in the same terms.
  const dataSec = llms.split("\n## Data\n")[1].split("\n## ")[0];
  assert.ok(dataSec.includes(`${tbd} of ${ratedN} train on your data by default (${opt} with an opt-out, ${noOpt} with no opt-out)`), dataSec);
  const page = readFileSync(join(dist, `tools/${rated[0].domain}/index.html`), "utf8");
  const m = page.match(/of the (\d+) AI tools PolicyPeek lists/);
  if (m) assert.equal(Number(m[1]), rated.length, "tool pages and llms.txt use the same rated count");
});

test("v2 extras: last-updated date, how-to-cite line, changes links; core links kept", () => {
  assert.match(llms, /^Last updated: \d{4}-\d{2}-\d{2}$/m);
  assert.match(llms, /^How to cite: "PolicyPeek, \{tool\} card, checked \{date\}"/m);
  assert.ok(llms.includes("(https://getpolicypeek.com/changes/)") && llms.includes("(https://getpolicypeek.com/changes/rss.xml)"));
  assert.ok(existsSync(join(dist, "changes/rss.xml")));
  assert.ok(llms.includes("[Methodology](https://getpolicypeek.com/methodology/)"));
  assert.doesNotMatch(llms, /InkLLM|checkout|buy now|pricing/i);
});
