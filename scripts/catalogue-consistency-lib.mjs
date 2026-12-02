// Catalogue consistency checks (2 Dec 2026). Pure functions over the rows in
// frontend/data/tools.json, so they can be tested without a build or D1.
//
// Each check looks for a card that contradicts itself. It never changes data:
// it only reports. scripts/check-catalogue-consistency.mjs runs it, and
// scripts/predeploy-check.mjs calls that script.
//
// The checks (codes are stable; tests and the PR report use them):
//
//   opt_out_method_but_availability_unclear
//     policy_facts.opt_out_method names a real way to opt out, but
//     policy_facts.opt_out_available_on is "unclear". If we can say how to opt
//     out, the card should also say which plans that covers (or the method
//     shouldn't be there). "Not applicable ..." and "None found" are not
//     methods.
//
//   training_fields_disagree
//     The tool-level trains_on_user_data flag (true / false / null) and
//     policy_facts.trains_by_default (yes / no / unclear) say different
//     things. true pairs with yes, false with no, null with unclear.
//
//   training_flag_vs_verdict
//     The verdict contradicts trains_on_user_data, using the same mapping as
//     computeVerdict() in backend/src/rules.ts: false -> compliant; true ->
//     compliant_with_caveats or not_compliant; null -> unrated or not_ai_tool.
//     shared_domain_unverified is a hard override in rules.ts that ignores the
//     facts, so it is not checked here.
//
//   trains_by_default_vs_verdict
//     Same as above for policy_facts.trains_by_default: compliant needs "no";
//     compliant_with_caveats and not_compliant need "yes". Other verdicts are
//     not checked (unrated already means "we don't know").
//
//   verdict_without_source
//     A verdict that rests on a vendor page (compliant, compliant_with_caveats,
//     not_compliant, shared_domain_unverified) but source_urls is empty and
//     there is no policy_facts.source_url either.

export const GRADED = new Set(["compliant", "compliant_with_caveats", "not_compliant"]);
export const NEEDS_SOURCE = new Set([...GRADED, "shared_domain_unverified"]);

const NOT_A_METHOD = [/^not applicable\b/i, /^none found\b/i, /^none\b\.?$/i, /^n\/a$/i];

export function isRealOptOutMethod(method) {
  if (typeof method !== "string") return false;
  const m = method.trim();
  return m.length > 0 && !NOT_A_METHOD.some((re) => re.test(m));
}

const FLAG_TO_FACT = new Map([[true, "yes"], [false, "no"], [null, "unclear"]]);

export function checkTool(t) {
  const issues = [];
  const add = (code, detail) => issues.push({ domain: t.domain, name: t.name ?? t.domain, code, detail });
  const pf = t.policy_facts ?? null;
  const flag = t.trains_on_user_data ?? null;
  const verdict = t.compliance_status;

  if (pf && isRealOptOutMethod(pf.opt_out_method) && pf.opt_out_available_on === "unclear") {
    add("opt_out_method_but_availability_unclear", `opt_out_method "${pf.opt_out_method}" but opt_out_available_on "unclear"`);
  }

  if (pf && FLAG_TO_FACT.has(flag) && pf.trains_by_default !== FLAG_TO_FACT.get(flag)) {
    add("training_fields_disagree", `trains_on_user_data ${flag} but trains_by_default "${pf.trains_by_default}"`);
  }

  if (verdict !== "shared_domain_unverified") {
    const ok =
      (flag === false && verdict === "compliant") ||
      (flag === true && (verdict === "compliant_with_caveats" || verdict === "not_compliant")) ||
      (flag === null && (verdict === "unrated" || verdict === "not_ai_tool"));
    if (!ok) add("training_flag_vs_verdict", `trains_on_user_data ${flag} but verdict ${verdict}`);
  }

  if (pf && GRADED.has(verdict)) {
    const want = verdict === "compliant" ? "no" : "yes";
    if (pf.trains_by_default !== want) add("trains_by_default_vs_verdict", `verdict ${verdict} but trains_by_default "${pf.trains_by_default}"`);
  }

  if (NEEDS_SOURCE.has(verdict)) {
    const urls = Array.isArray(t.source_urls) ? t.source_urls.filter((u) => typeof u === "string" && u.trim()) : [];
    if (urls.length === 0 && !(pf && typeof pf.source_url === "string" && pf.source_url.trim())) {
      add("verdict_without_source", `verdict ${verdict} but no source URL cited`);
    }
  }

  return issues;
}

export function checkCatalogue(tools) {
  return tools.flatMap(checkTool);
}
