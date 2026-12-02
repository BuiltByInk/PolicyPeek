// Catalogue consistency checks (2 Dec 2026, Elliot). Read-only: looks for
// contradictions inside frontend/data/tools.json and reports them. It never
// changes card data. Used by scripts/check-catalogue-consistency.mjs and
// scripts/predeploy-check.mjs.
//
// Checks (one finding per tool per check):
//   opt_out_listed_but_availability_unclear  policy facts name an opt-out method but say "unclear" for which plans have it
//   training_fields_disagree                 the card's training flag and the policy facts' trains_by_default say different things
//   verdict_disagrees_with_training          the verdict isn't what backend/src/rules.ts computeVerdict() gives for the card's training/opt-out flags
//   verdict_without_source                   a definite verdict with no http(s) source cited (card or policy facts)

/** Mirror of computeVerdict() in backend/src/rules.ts (kept in step by a test). */
export function expectedVerdict(t) {
  if (t.shared_domain) return "shared_domain_unverified";
  if (t.trains_on_user_data === null || t.trains_on_user_data === undefined) return ["unrated", "not_ai_tool"];
  if (t.trains_on_user_data === false) return "compliant";
  return t.opt_out_available === true ? "compliant_with_caveats" : "not_compliant";
}

const NO_METHOD = /^(none found|not applicable)/i;
const isHttp = (u) => typeof u === "string" && /^https?:\/\/[^\s/]+\.[^\s]+/i.test(u);
const DEFINITE = new Set(["compliant", "compliant_with_caveats", "not_compliant"]);
const TRAIN_WORD = (v) => (v === true ? "yes" : v === false ? "no" : "unclear");

export const CHECKS = {
  opt_out_listed_but_availability_unclear: "opt-out method listed, but which plans have it is \"unclear\"",
  training_fields_disagree: "card training flag and policy facts' trains_by_default disagree",
  verdict_disagrees_with_training: "verdict isn't what the rules give for the card's training/opt-out flags",
  verdict_without_source: "definite verdict with no http(s) source cited",
};

export function checkCatalogue(tools) {
  const out = [];
  const add = (t, check, detail) => out.push({ domain: t.domain, name: t.name, verdict: t.compliance_status, check, detail });
  for (const t of tools) {
    const pf = t.policy_facts ?? null;
    if (pf && pf.opt_out_method && !NO_METHOD.test(String(pf.opt_out_method).trim()) && pf.opt_out_available_on === "unclear") {
      add(t, "opt_out_listed_but_availability_unclear", `opt_out_method "${pf.opt_out_method}", opt_out_available_on "unclear"`);
    }
    // Company-wide-policy cards are skipped here: scripts/build-policy-facts.mjs
    // deliberately sets every fact to "unclear" for them, so a mismatch is the rule, not an error.
    if (pf && !t.shared_domain && pf.trains_by_default !== TRAIN_WORD(t.trains_on_user_data)) {
      add(t, "training_fields_disagree", `trains_on_user_data ${JSON.stringify(t.trains_on_user_data ?? null)} vs trains_by_default "${pf.trains_by_default}"`);
    }
    const exp = expectedVerdict(t);
    const ok = Array.isArray(exp) ? exp.includes(t.compliance_status) : exp === t.compliance_status;
    if (!ok) {
      add(t, "verdict_disagrees_with_training", `verdict ${t.compliance_status}; trains_on_user_data ${JSON.stringify(t.trains_on_user_data ?? null)}, opt_out_available ${JSON.stringify(t.opt_out_available ?? null)}, shared_domain ${JSON.stringify(!!t.shared_domain)} give ${Array.isArray(exp) ? exp.join(" or ") : exp}`);
    }
    if (DEFINITE.has(t.compliance_status)) {
      const cardSrc = (t.source_urls ?? []).filter(isHttp);
      const factSrc = pf ? isHttp(pf.source_url) : true; // a card without a facts row isn't judged on it
      if (!cardSrc.length || !factSrc) {
        add(t, "verdict_without_source", !cardSrc.length ? "no http(s) URL in source_urls" : `policy facts source_url ${JSON.stringify(pf.source_url ?? null)}`);
      }
    }
  }
  return out;
}

export function formatFindings(findings) {
  if (!findings.length) return "No contradictions found.";
  return findings.map((f) => `${f.domain} (${f.name}, ${f.verdict}): ${f.check}: ${f.detail}`).join("\n");
}
