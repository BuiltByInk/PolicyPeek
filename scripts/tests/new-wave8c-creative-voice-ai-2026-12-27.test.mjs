// data-updates/2026-12-27-wave8c-creative-voice-ai/: schema, migrations, apply, verify, second run and rollback. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { FILES, ROWS } from "../../data-updates/2026-12-27-wave8c-creative-voice-ai/generate.mjs";
import { NOT_READ, TOOLS } from "../../data-updates/2026-12-27-wave8c-creative-voice-ai/sources.mjs";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-27-wave8c-creative-voice-ai/${name}`);
const domains = ROWS.map((r) => r.card.domain);
const catalogue = JSON.parse(read("frontend/data/tools.json")).filter((t) => !domains.includes(t.domain));

/** Schema, then the two migrations the package needs, then today's catalogue and one unrelated tier row. */
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec("DROP TABLE tool_tier_facts; DROP TABLE tool_policy_facts;");
  db.exec(read("backend/migrations/2026-11-30-add-tool-policy-facts.sql"));
  db.exec(read("backend/migrations/2026-12-24-add-tool-tier-facts.sql"));
  const insert = db.prepare("INSERT INTO tools (domain, name, compliance_status) VALUES (?, ?, ?)");
  for (const t of catalogue) insert.run(t.domain, t.name, t.compliance_status);
  db.exec("INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT MIN(id), 'api_sdk', 'https://other.example/', '2026-12-01' FROM tools");
  return db;
}
const run = (db, body) => {
  db.exec("BEGIN");
  try {
    db.exec(body);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
};
const dump = (db) => Object.fromEntries(["tools", "tool_policy_facts", "tool_tier_facts", "compliance_changelog"].map((t) => [t, db.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all()]));
const results = (db) => sql("verify.sql").split(/;\n/).filter((s) => /\bSELECT\b/.test(s)).map((s) => db.prepare(s).get().result);

test("the SQL files match sources.mjs", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
});

test("verdicts from computeVerdict() are the reviewed ones, and all 20 vendors are accounted for", () => {
  assert.deepEqual(Object.fromEntries(ROWS.map((r) => [r.card.domain, r.card.compliance_status])), {
    "murf.ai": "unrated",
    "speechify.com": "unrated",
    "d-id.com": "compliant",
    "kapwing.com": "compliant",
    "opus.pro": "not_compliant",
    "submagic.co": "unrated",
    "hedra.com": "not_compliant",
    "minimax.io": "shared_domain_unverified",
    "hailuoai.video": "unrated",
    "civitai.com": "unrated",
    "magnific.ai": "shared_domain_unverified",
    "freepik.com": "shared_domain_unverified",
    "gamma.app": "compliant_with_caveats",
    "beautiful.ai": "compliant",
    "quillbot.com": "compliant_with_caveats",
    "languagetool.org": "compliant",
  });
  assert.equal(new Set([...domains, ...NOT_READ]).size, 20);
});

test("shared_domain is 1 on exactly the shared cards, and those state no structured facts", () => {
  for (const { card, facts, tiers } of ROWS) {
    assert.equal(card.shared_domain === 1, card.compliance_status === "shared_domain_unverified", card.domain);
    if (card.shared_domain) assert.deepEqual([facts.trains_by_default, facts.evidence, tiers.length], ["unclear", "{}", 0], card.domain);
  }
});

test("no vendor here is in an earlier package that adds cards", () => {
  const dir = new URL("../../data-updates/", import.meta.url);
  const earlier = readdirSync(dir).filter((d) => d < "2026-12-27-wave8c" && d !== "2026-11-30-structured-facts" && // covers every card, new ones included
     readdirSync(new URL(`${d}/`, dir)).includes("apply.sql")).map((d) => read(`data-updates/${d}/apply.sql`)).join("\n");
  assert.ok(earlier.includes("'docusign.com'"));
  for (const d of [...domains, ...NOT_READ]) assert.ok(!earlier.includes(`'${d}'`), d);
});

test("every recorded quote is word for word in the saved page extract for its URL", () => {
  const dir = "data-updates/2026-12-27-wave8c-creative-voice-ai/evidence";
  const pages = readdirSync(new URL(`../../${dir}/`, import.meta.url)).map((f) => read(`${dir}/${f}`));
  for (const t of TOOLS) for (const { url, quote } of t.quotes) {
    assert.ok(pages.some((p) => p.startsWith(`Source: ${url}\n`) && p.includes(quote)), `${t.domain}: ${quote}`);
  }
});

test("every quoted passage is a recorded quote, and every stated tier fact is sourced", () => {
  TOOLS.forEach((t, i) => {
    const { card, tiers } = ROWS[i];
    const quoted = card.summary.split('"');
    assert.equal(quoted.length % 2, 1, `${t.domain}: unbalanced quote marks`);
    for (const s of quoted.filter((_, n) => n % 2)) assert.ok(t.quotes.some((q) => q.quote === s), `${t.domain}: "${s}"`);
    assert.ok(card.summary.length <= 500, `${t.domain}: summary is ${card.summary.length} characters`);
    for (const { tier, source_url, last_verified_at, evidence, ...fields } of tiers) {
      const ev = JSON.parse(evidence);
      for (const [f, v] of Object.entries(fields)) assert.equal(v !== null && v !== "unclear", f in ev, `${t.domain}/${tier}.${f}`);
      for (const e of Object.values(ev)) assert.ok(e.quote && e.url.every((u) => u.startsWith("https://") && t.urls.includes(u)));
    }
  });
});

test("the new cards pass the catalogue consistency checks", () => {
  assert.deepEqual(checkCatalogue(ROWS.map(({ card, facts }) => ({ ...card, source_urls: JSON.parse(card.source_urls), policy_facts: facts }))), []);
});

test("apply, verify, refuse a second run, roll back twice", () => {
  const db = freshDb();
  const before = dump(db);
  assert.ok(results(db).every((r) => r === "FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.equal(after.tools.length, before.tools.length + ROWS.length);
  assert.equal(after.tool_policy_facts.length, ROWS.length);
  assert.equal(after.tool_tier_facts.length, 1 + ROWS.reduce((n, r) => n + r.tiers.length, 0));
  assert.deepEqual(results(db), Array(ROWS.length + 2).fill("ok"));

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
});

test("writes nothing if any domain, or its www. form, is already in the catalogue", () => {
  for (const domain of domains.flatMap((d) => [d, `www.${d}`])) {
    const db = freshDb();
    db.prepare("INSERT INTO tools (name, domain) VALUES ('Existing', ?)").run(domain);
    const before = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, domain);
    assert.deepEqual(dump(db), before);
  }
});

test("rollback keeps a card whole if it, its policy facts or a tier row was edited later", () => {
  const id = "(SELECT id FROM tools WHERE domain = 'gamma.app')";
  for (const edit of [
    "UPDATE tools SET summary = 'Edited' WHERE domain = 'gamma.app'",
    `UPDATE tool_policy_facts SET retention_days = 90 WHERE tool_id = ${id}`,
    `UPDATE tool_tier_facts SET retention_days = 90 WHERE tier = 'paid_personal' AND tool_id = ${id}`,
    `INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) VALUES (${id}, 'api_sdk', 'https://a.example/', '2027-01-01')`,
  ]) {
    const db = freshDb();
    run(db, sql("apply.sql"));
    db.exec(edit);
    const kept = () => ["tools", "tool_policy_facts", "tool_tier_facts", "compliance_changelog"].map((t) => db.prepare(`SELECT * FROM ${t} WHERE ${t === "tools" ? "id" : "tool_id"} = ${id}`).all());
    const before = kept();
    run(db, sql("rollback.sql"));
    assert.deepEqual(kept(), before, edit);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM tools WHERE domain = 'beautiful.ai'").get().n, 0);
  }
});
