// Turns a catalog entry or an API answer into one view per plan. Views are plain
// data: the popup writes them with textContent, and every link here is https.
import { BADGE_COPY } from "./badgeCopy.js";
import { httpsUrl } from "./catalog.js";

export const PLANS = {
  consumer_free: "Consumer Free",
  paid_personal: "Paid Personal",
  business_team: "Business & Team",
  api_sdk: "API",
};
/** The popup's tab names. Each is part of the full name above, which screen readers get. */
export const PLAN_TABS = { consumer_free: "Free", paid_personal: "Paid", business_team: "Business", api_sdk: "API" };
const VERDICTS = ["compliant", "compliant_with_caveats", "not_compliant", "unrated", "shared_domain_unverified", "not_ai_tool"];
export const isVerdict = (v) => VERDICTS.includes(v);

const text = (v, max = 500) => (typeof v === "string" && v ? v.slice(0, max) : null);
const day = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const oneOf = (v, allowed) => (allowed.includes(v) ? v : "unclear");
const training = (v) => oneOf(v, ["yes", "no", "not_applicable"]);
const feature = (v) => oneOf(v, ["yes", "no", "enterprise_only", "not_applicable"]);

// A null fact means this source doesn't carry it, which is not the same as "unclear".
const UNKNOWN = { trains: null, optOut: null, optOutMethod: null, optOutUrl: null, dpa: null, dpaUrl: null, quote: null, source: null, checked: null, note: null };

/** What a verdict by itself says about training and opting out. */
const FACTS_FROM_VERDICT = {
  compliant: { trains: "no", optOut: "not_applicable" },
  compliant_with_caveats: { trains: "yes", optOut: "yes" },
  not_compliant: { trains: "yes", optOut: "no" },
  unrated: { trains: "unclear" },
};

/**
 * A plan nobody checked keeps the consumer verdict as its status, as the API's
 * own evaluator does, but is marked unverified and carries no facts.
 */
function eachPlan(consumer, note, planView) {
  const wholeSite = ["shared_domain_unverified", "not_ai_tool"].includes(consumer.status);
  return Object.fromEntries(
    Object.keys(PLANS).map((plan) => {
      if (plan === "consumer_free" || wholeSite) return [plan, consumer];
      const own = planView(plan);
      if (own) return [plan, own];
      return [plan, { ...UNKNOWN, status: consumer.status, verified: false, note: plan === "paid_personal" ? null : note }];
    }),
  );
}

export function fromCatalog(entry) {
  const view = (e) => ({ ...UNKNOWN, ...FACTS_FROM_VERDICT[e.status], status: e.status, verified: true, quote: text(e.quote, 2000), source: httpsUrl(e.source_url), checked: day(e.checked) });
  const consumer = { ...view(entry), optOutMethod: text(entry.opt_out_method), optOutUrl: httpsUrl(entry.opt_out_url) };
  const views = eachPlan(consumer, text(entry.business_note), (plan) => {
    const tier = entry.tiers?.[plan];
    return tier && isVerdict(tier.status) ? view(tier) : null;
  });
  return { via: "device", name: entry.name, domain: entry.domain, views };
}

/** /v1/lookup: the consumer verdict only. Null when the body isn't one. */
export function fromV1(data) {
  if (!isVerdict(data?.compliance_status)) return null;
  const consumer = { ...UNKNOWN, ...FACTS_FROM_VERDICT[data.compliance_status], status: data.compliance_status, verified: true, checked: day(data.last_checked_at) };
  return { via: "v1", name: text(data.name, 200), domain: text(data.matched_domain, 253), views: eachPlan(consumer, null, () => null) };
}

/** Same rule as statusFromTierFacts in packages/core/src/evaluate.ts. A test keeps them equal. */
function verdictFor(trains, optOut) {
  if (trains === "no") return "compliant";
  if (trains === "yes") return optOut === "yes" ? "compliant_with_caveats" : "not_compliant";
  return "unrated";
}

/**
 * /v2/lookup. One request carries every plan's facts, so which plan someone looks
 * at, or their team's default plan, is never sent. The API evaluates the consumer
 * plan; the others follow from their own facts. Null when the body isn't a v2 answer.
 */
export function fromV2(data) {
  const { tool, evaluation: ev } = data ?? {};
  if (!tool || !isVerdict(ev?.effective_status) || ev.context !== "consumer_free") return null;
  const evidence = tool.tier_facts?.consumer_free?.evidence ?? tool.policy_facts?.evidence;
  const consumer = {
    status: ev.effective_status,
    verified: true,
    trains: training(ev.trains_by_default),
    optOut: training(ev.opt_out_available),
    optOutMethod: text(ev.opt_out_method),
    optOutUrl: httpsUrl(ev.opt_out_url),
    dpa: feature(ev.dpa_available),
    dpaUrl: httpsUrl(ev.dpa_url),
    quote: text(evidence?.trains_by_default?.quote, 2000),
    source: httpsUrl(tool.tier_facts?.consumer_free?.source_url ?? tool.policy_facts?.source_url) ?? httpsUrl(ev.source_urls?.[0]),
    checked: day(ev.last_verified_at),
    note: null,
  };
  const tierView = (plan) => {
    const t = tool.tier_facts?.[plan];
    if (!t || typeof t !== "object") return null;
    const trains = training(t.trains_by_default);
    const optOut = training(t.opt_out_available);
    return {
      status: verdictFor(trains, optOut),
      verified: true,
      trains,
      optOut,
      optOutMethod: text(t.opt_out_method),
      optOutUrl: httpsUrl(t.opt_out_url),
      dpa: feature(t.dpa_available),
      dpaUrl: httpsUrl(t.dpa_url),
      quote: text(t.evidence?.trains_by_default?.quote, 2000),
      source: httpsUrl(t.source_url),
      checked: day(t.last_verified_at),
      note: null,
    };
  };
  const views = eachPlan(consumer, text(tool.policy_facts?.business_plan_note), tierView);
  return { via: "v2", name: text(tool.name, 200), domain: text(tool.matched_domain, 253), views };
}

const ANSWER = { yes: "Yes", no: "No", unclear: "Unclear", not_applicable: "Not applicable", enterprise_only: "Enterprise plans only" };

/** The words for one plan: badge, facts as [term, answer, link], evidence. */
export function describePlan(result, plan) {
  const v = result.views[plan];
  if (!v.verified) {
    const vendor = v.note ? ` Their policy notes: ${v.note}` : "";
    return { badge: { label: "Not checked separately", color: "gray", shape: "ring" }, facts: [], optOutUrl: null, quote: null, source: null, checked: null, note: `We haven't checked this plan's terms. Consumer verdict: ${BADGE_COPY[v.status].label}.${vendor}` };
  }
  const facts = [];
  if (!["shared_domain_unverified", "not_ai_tool"].includes(v.status)) {
    const optOut = v.optOut === "yes" && v.optOutMethod ? `Yes: ${v.optOutMethod}` : ANSWER[v.optOut];
    facts.push(["Trains by default", ANSWER[v.trains] ?? "Not known here", null]);
    facts.push(["Opt-out", optOut ?? "Not known here", null]);
    facts.push(["DPA", ANSWER[v.dpa] ?? "Not known here", v.dpaUrl]);
  }
  return { badge: BADGE_COPY[v.status], facts, optOutUrl: v.optOut === "yes" ? v.optOutUrl : null, quote: v.quote, source: v.source, checked: v.checked, note: null };
}

export const snippetFor = (domain) => `npx policypeek lookup ${domain}

# or ask your agent, with the PolicyPeek MCP server:
Use PolicyPeek lookup_tool with tool "${domain}" and context "api_sdk".`;

export const stackUrl = (domain) => `https://getpolicypeek.com/stack/?add=${encodeURIComponent(domain)}`;
