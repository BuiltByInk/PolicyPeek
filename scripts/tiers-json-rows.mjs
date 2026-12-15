// Pure helpers for generate-tiers-json.mjs: the SELECT and the row mapping.
// Only tools D1's v_card_ui marks layout = 'split' are exported, and only
// approved plan rows. The proof label and link are copied from the view.
export const TIERS_SELECT_SQL =
  "SELECT u.domain, u.tier_relation, u.verdict_checked_at, u.proof_label, u.proof_url," +
  " v.consumer_verdict, v.consumer_plans, v.consumer_varies, v.business_verdict, v.business_plans, v.business_varies," +
  " d.policy_url, d.policy_sha256_hash, d.policy_captured_at," +
  " (SELECT json_group_array(json_object('tier', p.tier, 'plans', p.plans, 'trains', p.trains_by_default, 'opt_out', p.opt_out, 'quote', p.quote, 'scope_quote', p.scope_quote, 'url', p.policy_url))" +
  " FROM tool_plan_facts p WHERE p.tool_id = u.tool_id AND p.status = 'approved') AS plan_rows" +
  " FROM v_card_ui u JOIN v_tool_tiers v ON v.tool_id = u.tool_id JOIN v_dataset_additions d ON d.domain = u.domain" +
  " WHERE u.layout = 'split' ORDER BY u.domain;";

// v_tool_tiers verdicts -> the badge statuses the site already renders.
const STATUS = { doesnt_train: "compliant", trains_opt_out: "compliant_with_caveats", trains_no_opt_out: "not_compliant", policy_unclear: "unrated" };
const RANK = { not_compliant: 0, compliant_with_caveats: 1, unrated: 2, compliant: 3 };
const RELATIONS = new Set(["same_policy", "same_verdict", "different", "business_only", "personal_only"]);
const statusOf = (r) => STATUS[r.trains === "no" ? "doesnt_train" : r.trains === "unclear" ? "policy_unclear" : r.opt_out === "yes" ? "trains_opt_out" : "trains_no_opt_out"];

export function rowToTierCard(r) {
  const fail = (why) => { throw new Error(`tiers: ${r.domain}: ${why}`); };
  if (!RELATIONS.has(r.tier_relation)) fail(`unexpected tier_relation ${r.tier_relation}`);
  if (!["Verified snapshot", "Vendor policy"].includes(r.proof_label)) fail(`unexpected proof_label ${r.proof_label}`);
  const all = JSON.parse(r.plan_rows);
  const tier = (key, verdict, plans, varies) => {
    if (!verdict) return null;
    const own = all.filter((p) => p.tier === key);
    const rows = (own.length ? own : all.filter((p) => p.tier === "all"))
      .map((p) => ({ plans: p.plans, status: statusOf(p), quote: p.quote, scope_quote: p.scope_quote, url: p.url }))
      .sort((a, b) => RANK[a.status] - RANK[b.status] || (a.plans < b.plans ? -1 : 1));
    if (!rows.length) fail(`no approved rows behind the ${key} verdict`);
    if (rows[0].status !== STATUS[verdict]) fail(`${key} rows say ${rows[0].status}, the view says ${verdict}`);
    // Plan groups are joined with "; " because their names can contain commas
    // ("Hobby, trial Pro"). Anything else means D1 has an older view.
    const joined = rows.map((x) => x.plans).join("; ");
    if (plans !== joined) fail(`${key} plans are "${plans}", expected "${joined}"`);
    return { tier: key, status: STATUS[verdict], plans, varies: Boolean(varies), rows };
  };
  let tiers = [tier("consumer", r.consumer_verdict, r.consumer_plans, r.consumer_varies), tier("business", r.business_verdict, r.business_plans, r.business_varies)].filter(Boolean);
  if (r.tier_relation === "same_policy") tiers = [{ ...tiers[0], tier: "all" }];
  const { domain, tier_relation, verdict_checked_at, proof_label, proof_url, policy_url, policy_sha256_hash, policy_captured_at } = r;
  return { domain, tier_relation, verdict_checked_at, proof_label, proof_url, policy_url, policy_sha256_hash, policy_captured_at, tiers };
}
export const rowsToTierCards = (rows) => rows.map(rowToTierCard);
