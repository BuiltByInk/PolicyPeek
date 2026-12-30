/**
 * What each vendor's own pages say, read live on 30 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To change a vendor: edit it in TOOLS, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * aliases: other domains of the same product. apply.sql refuses to run if one already has a card.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const dpa = (url, ...quotes) => ({ dpa_available: claim("yes", ...quotes), dpa_url: claim(url, ...quotes) });
const eu = (value, ...quotes) => ({ eu_data_residency: claim(value, ...quotes) });
const noFacts = (...quotes) => ({ trains_by_default: claim("no", ...quotes) });

const HS_NO = q("https://www.highspot.com/solutions/enterprise-sales-enablement/", "Never uses your customer data to train AI models");
const HS_COMMIT = q("https://www.highspot.com/solutions/financial-services/", "a commitment to never using customer data to train models");
const HS_THIRD = q("https://www.highspot.com/product/security/", "Customer data is never stored, never shared, and never used to train third-party models.");
const HS_PUBLIC = q("https://www.highspot.com/product/sales-coaching-software/", "We do not use customer data to train public models");
const HS_GDPR = q("https://www.highspot.com/product/security/", "Highspot is certified to meet global standards including SOC 2 Type II, ISO 27001, ISO 27701, GDPR, and the EU AI Act.");
const HS_OWNER = q("https://www.highspot.com/product/security/", "Highspot is part of Seismic.");

const PE = "https://www.pendo.io/contract-center/customers/";
const PE_BLOG = "https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/";
const PE_OWN = q(PE, "We train subscription-specific machine-learning models (non-generative) using your behavioral data in isolation of other customers' data.");
const PE_NEVER = q(PE, "is never shared with other customers or with third parties and such customer model is deleted upon deletion of customer's account.");
const PE_NO = q(PE_BLOG, "Pendo does not train on your customer data. Full stop.");
const PE_THIRD = q(PE_BLOG, "your data is never submitted to those providers for model training or development.");
const PE_AGG = q(PE_BLOG, "Aggregated and anonymized data may be used to improve the platform, but never in a way that identifies you or your users.");
const PE_DPA = q(PE_BLOG, "Our DPA, Security Exhibit, Terms of Service, and Acceptable Use Policy are all publicly available at pendo.io/contract-center/customers.");
const PE_EU = q(PE_BLOG, "For customers in the EU data environment, Google Generative AI, OpenAI, and Pendo AI features are all off by default with opt-in available.");
const PE_LOC = q(PE, "Available data center locations:");
const PE_EEA = q(PE, "European Economic Area");
const PE_GDPR = q(PE, "We apply GDPR principles across our global customer base.");

const QU = "https://www.qualified.com/legal/privacy";
const QU_NO = q(QU, "Your information is not used to develop, improve, or train generalized AI and/or ML models and will not be stored by our AI service providers");
const QU_SCOPE = q(QU, "any information that we collect through our Services is subject to the Customer’s privacy policy and applicable terms");
const QU_ANON = q("https://www.qualified.com/legal/data-processing-addendum", "In order to develop, support and improve Qualified’s Services, Customer instructs Qualified to create and derive from data related to Customer’s use of the Services or any Processing related to the Services, Anonymized Data and/or aggregated data");
const QU_DPA = q("https://www.qualified.com/legal/terms-of-service", "The DPA is made part of and incorporated into the Agreement.");
const QU_KEEP = q("https://www.qualified.com/trust", "Customers may, at their discretion, change their data retention settings within the Qualified application to align with their company policies.");
const QU_GDPR = q("https://www.qualified.com/trust", "Qualified is fully committed to compliance with the GDPR.");

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "highspot.com", name: "Highspot",
    trains: false, optOut: false, gdpr: true,
    quotes: [HS_NO, HS_COMMIT, HS_THIRD, HS_PUBLIC, HS_GDPR, HS_OWNER],
    facts: noFacts(HS_NO, HS_COMMIT),
    summary: `Highspot's enterprise page says: "${HS_NO.quote}". Other Highspot pages word it more narrowly, ruling out only third-party or public models. These are product pages: we didn't find its customer contract or data processing agreement. Highspot is now part of Seismic.`,
    tiers: { business_team: no(HS_NO, HS_COMMIT) },
  }),
  vendor({
    domain: "pendo.io", name: "Pendo",
    trains: false, optOut: false, gdpr: true,
    quotes: [PE_OWN, PE_NEVER, PE_NO, PE_THIRD, PE_AGG, PE_DPA, PE_EU, PE_LOC, PE_EEA, PE_GDPR],
    facts: noFacts(PE_NO, PE_OWN, PE_NEVER),
    summary: `Pendo says: "${PE_NO.quote}" The one exception is models it trains for you alone on your users' behavior, which it doesn't share and deletes with your account. Its outside AI providers don't get your data for training. It may use aggregated, anonymized data to improve its platform.`,
    tiers: {
      business_team: {
        ...no(PE_NO, PE_OWN, PE_NEVER, PE_THIRD), ...dpa(PE, PE_DPA), ...eu("yes", PE_LOC, PE_EEA, PE_EU),
        retention_note: claim("The model trained for a customer is deleted when that customer's account is deleted", PE_NEVER),
      },
    },
  }),
  vendor({
    domain: "qualified.com", name: "Qualified",
    trains: null, optOut: null, gdpr: true,
    quotes: [QU_NO, QU_SCOPE, QU_ANON, QU_DPA, QU_KEEP, QU_GDPR],
    summary: `Policy unclear: Qualified's privacy policy (25 September 2025) says your information isn't used to train generalized AI models. But that policy doesn't cover what Qualified collects from visitors to its customers' websites, and the contract pages we read don't mention AI training. They let it use anonymized or aggregated data to improve its services.`,
    tiers: {
      business_team: {
        ...dpa("https://www.qualified.com/legal/data-processing-addendum", QU_DPA),
        retention_note: claim("Customers can change their data retention settings in the app", QU_KEEP),
      },
    },
  }),
];

/** The brief, as given. */
export const BRIEF = ["clari.com", "6sense.com", "highspot.com", "seismic.com", "qualified.com", "pendo.io", "gainsight.com", "lattice.com", "cultureamp.com", "greenhouse.io", "lever.co", "bamboohr.com", "deel.com", "gusto.com", "stripe.com", "bill.com", "coupa.com", "navan.com", "freshworks.com", "workiva.com"];

/** No new card: already in frontend/data/tools.json. */
export const PRESENT = ["greenhouse.io", "bamboohr.com", "deel.com", "freshworks.com"];
/** No new card: now redirects to a domain that already has one. */
export const MOVED = { "clari.com": "salesloft.com" };
/** No card: the site shows automated readers a security check. */
export const BLOCKED = ["6sense.com", "gusto.com"];
/** No card yet: this session's network settings didn't allow the site, so nothing was read. Says nothing about the vendor. */
export const NOT_READ = ["seismic.com", "gainsight.com", "lattice.com", "cultureamp.com", "lever.co", "stripe.com", "bill.com", "coupa.com", "navan.com", "workiva.com"];
