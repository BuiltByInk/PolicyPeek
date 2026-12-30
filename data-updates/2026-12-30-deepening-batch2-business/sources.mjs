/**
 * The plan facts this package adds, with the vendor quote behind every one.
 * It only touches tool_tier_facts. No card, verdict or tool_policy_facts row is changed.
 * The state each filled row must be in first is in before.json.
 */
export const PACKAGE_ID = "deepening-batch2-business-2026-12-30";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-30";

/** The 30 tools in this batch, in the order they were asked for. Runway is runway.com in the catalogue. */
export const TARGETS = [
  "openai.com", "notion.com", "figma.com", "canva.com", "zoom.com", "loom.com", "grammarly.com", "zapier.com",
  "hubspot.com", "intercom.com", "gong.io", "fireflies.ai", "otter.ai", "perplexity.ai", "midjourney.com", "runway.com",
  "jasper.ai", "copy.ai", "descript.com", "airtable.com", "miro.com", "asana.com", "monday.com", "clickup.com",
  "retool.com", "datadoghq.com", "slack.com", "brex.com", "ramp.com", "dropbox.com",
];

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
/** A DPA and its address. The page at that address must be one of the quoted pages. */
const dpa = (url, ...q) => ({ dpa_available: ["yes", quote(...q)], dpa_url: [url, quote(...q)] });
const dpaUrl = (url, ...q) => ({ dpa_url: [url, quote(...q)] });
const note = (text, ...q) => ({ retention_note: [text, quote(...q)] });
const eu = (value, ...q) => ({ eu_data_residency: [value, quote(...q)] });

const NOTION_DPA = ["notion-gdpr", "The terms of the data processing addendum (\"Notion DPA\") available below are hereby incorporated by reference and shall apply to the extent Notion processes any Personal Data (as defined in the Notion DPA) that is subject to the GDPR on Customer’s behalf."];
const NOTION_EU = ["notion-residency", "If you’re on an Enterprise Plan, you can request to move existing workspace data to your selected data region."];
const NOTION_NEW = ["notion-residency", "Enterprise organizations can specify a default region for newly created workspaces by going to your organization settings → Data & Compliance → Data Residency. Setting the region to Europe will prevent needing to migrate net new workspaces."];
const NOTION_FRANKFURT = ["notion-residency", "EU-Central-1 (Frankfurt)"];

const FIGMA_DPA = ["figma-dpa", "This Data Processing Addendum (“Addendum”) forms part of the agreement(s) between Customer and Figma covering Customer’s use of the Figma Platform to which this Addendum is incorporated (“Agreement”) and governs Figma’s processing of Personal Data in Customer Content."];
const FIGMA_PLAN = ["figma-hosting", "The Figma Data Residency Solution is only available to customers on the Figma Enterprise plan."];
const FIGMA_REGIONS = ["figma-hosting", "You can host your relevant Figma data locally in the following regions: EU, Australia, India and Brazil."];

const LOOM_TERMS = ["loom-terms", "The DPA applies to Customer’s use of Products and related Support and Advisory Services and forms part of this Agreement."];
const LOOM_DPA = ["atlassian-dpa", "This Data Processing Addendum (“DPA”) supplements the Atlassian Customer Agreement, or other agreement in place between Customer and Atlassian covering Customer’s use of Atlassian’s Products and related Support and Advisory Services (the “Agreement”)."];
const LOOM_KEEP = ["loom-retention", "Admins on an Enterprise or Premium (Business+AI) plan have access to data retention features."];
const LOOM_PRESET = ["loom-retention", "A preset (30, 90, or 365 days)"];

const GRAMMARLY_DPA = ["grammarly-dpa", "This Data Privacy Addendum (“Addendum”) is incorporated into and subject to the terms and conditions of the current version of any agreements (“Agreement”) between you (“Customer”) and Superhuman Platform Inc. (“Superhuman”)"];

const ZAPIER_DPA = ["zapier-dpa", "Because Zapier’s Terms of Service already incorporate Zapier’s Data Processing Addendum (“DPA”), you do not need to sign a separate copy."];
const ZAPIER_US = ["zapier-privacy", "Zapier hosts data in AWS servers located in the United States, including customers’ personal data and the data that is processed on behalf of customers."];
const ZAPIER_EU = ["zapier-privacy", "Is there an option to have my data stored only within the EU? Zapier does not support this option."];
const ZAPIER_KEEP = ["zapier-retention", "29-69 days in your Zapier account. If you subscribe to the Company or Enterprise plan, you can set a shorter retention period in your Zapier account."];
const ZAPIER_BACKUP = ["zapier-retention", "Up to 4 months in backups."];

const HUBSPOT_DPA = ["hubspot-dpa", "This HubSpot Data Processing Agreement and its Annexes (“DPA”) is incorporated into and forms part of the HubSpot Customer Terms of Service between you and us (the “Agreement”)."];
const HUBSPOT_FREE = ["hubspot-terms", "We may provide your Users access to use our Free Services at any time by activating them in your HubSpot account."];
const HUBSPOT_URL = "https://legal.hubspot.com/dpa";
const HUBSPOT_REGIONS = ["hubspot-hosting", "HubSpot’s product infrastructure is hosted on Amazon Web Services (AWS) in the United States (East and West regions), Canada, Australia, and European Union (Germany). HubSpot accounts are hosted in one of these data centers, and customer data is processed and stored in that location."];
const HUBSPOT_CHANGE = ["hubspot-hosting", "If your account has a Starter, Professional, or Enterprise subscription, you can change your data center."];

const INTERCOM_DPA = ["intercom-dpa", "This DPA forms part of the Agreement and sets out the terms that apply when Customer Personal Data is processed by Intercom under the Agreement."];
const INTERCOM_KEEP = ["intercom-gdpr", "We will automatically expire data on visitors that have not been seen in 9 months"];

const GONG_DPA = ["gong-dpa", "This Data Processing Addendum (“DPA”) forms part of the Gong Terms and Conditions, or other agreement governing the use of Gong’s services (“Agreement”) entered by and between you (“you”, “your”, “Customer”), and Gong.io Inc. (“Gong”)."];
const GONG_KEEP = ["gong-trust", "By default, Gong retains customer data for up to three years or the duration of your contract — whichever is shorter. You can request a custom retention period, and all data is permanently deleted 30 days after contract termination."];
const GONG_EU = ["gong-faq", "New Gong customers can decide to store their data in data centers in either the US or EU. The default storage location is in the US."];

const FIREFLIES_DPA = ["fireflies-dpa", "To ensure compliance with GDPR regulations, we invite you to sign our Data Processing Agreement (DPA)."];
const FIREFLIES_KEEP = ["fireflies-privacy", "We store personal information associated with your account for as long as your account remains active. If you close your account, we will delete personal information related to your account within 30 days."];
const FIREFLIES_VENDORS = ["fireflies-privacy", "This means that your meeting content and Fireflies Talk data is not: (1) stored by any third-party vendor after processing;"];
const firefliesNote = note("Kept while your account is active, then deleted within 30 days of closing it. Outside vendors don't store meeting content after processing", FIREFLIES_KEEP, FIREFLIES_VENDORS);

const PERPLEXITY_TERMS = ["perplexity-enterprise-terms", "This Agreement incorporates by reference Perplexity’s Data Processing Addendum (“DPA”), available at https://www.perplexity.ai/hub/legal/dpa."];
const PERPLEXITY_DPA = ["perplexity-dpa", "This Data Processing Addendum (“DPA”) forms part of and is incorporated into any terms of service or other agreement between Perplexity AI, Inc. (“Perplexity”) and a business customer (“Customer”) that expressly references it"];

const RUNWAY_TRAIN = ["runway-terms", "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes)."];
const RUNWAY_DPA = ["runway-dpa", "This DPA is incorporated by reference into the Enterprise Services Agreement between Vendor and Customer that governs Customer’s use of the Services provided by Vendor (“Agreement”)."];
const runway = {
  trains_by_default: ["yes", quote(RUNWAY_TRAIN)],
  dpa_available: ["enterprise_only", quote(RUNWAY_DPA)],
  dpa_url: ["https://runway.com/customer-data-processing-addendum.pdf", quote(RUNWAY_DPA)],
};

const JASPER_US = ["jasper-security", "The Jasper application is hosted across multiple availability zones in the US-East1 & US-East4 regions for increased redundancy."];

const DESCRIPT_KEEP = ["descript-security", "When you delete a project from Descript, we delete it permanently from our servers within 30 days. If you delete your user account, all data associated with your account is permanently deleted."];

const AIRTABLE_DPA = ["airtable-dpa", "This DPA is incorporated by reference into the agreement between Customer and Airtable that governs Customer’s use of the Services"];
const AIRTABLE_ASK = ["airtable-gdpr", "Airtable enters into Data Processing Agreements (DPAs) with customers upon request."];
const AIRTABLE_EU = ["airtable-gdpr", "Customers on the Enterprise Scale plan can choose to enable European Data Residency to store some customer data at rest in European-based AWS servers (EU-Central-1)."];
const AIRTABLE_AI_BUSINESS = ["airtable-ai-terms", "For workspaces on the Enterprise Scale or Business plan: Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output."];
const AIRTABLE_AI_TEAM = ["airtable-ai-terms", "For workspaces on the Free, Team, Pro, or Plus plan: Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation."];

const ASANA_DPA = ["asana-dpa", "This DPA is incorporated by reference into the applicable subscription agreement governing use of the Service (the “Agreement”) between the Parties."];
const ASANA_EU = ["asana-eu", "Yes, all Enterprise customers can move data to the EU data center, but the entire organization’s data must be hosted in one geographic region."];

const MONDAY_DPA = ["monday-dpa", "This Data Processing Addendum (“DPA”) is incorporated by reference into monday.com’s Terms of Service available at www.monday.com/terms/tos or other agreement governing the use of monday.com’s services"];
const MONDAY_EU = ["monday-faq", "Enterprise plan customers can choose to host their data at our EU data center in Frankfurt, Germany."];
const MONDAY_STRICT = ["monday-privacy", "Enterprise accounts hosted in the EU region benefit from region-bound residency, meaning Customer Data – including hosting by our sub-processors – remains within the EU. This is the only configuration with strict regional residency."];

const CLICKUP_DPA = ["clickup-dpa", "This Data Protection Addendum, including its applicable Appendices (the \"Addendum\") will be effective and replace any previously applicable data processing and security terms as of the Addendum Effective Date (as defined below). This Addendum forms part of the Agreement."];

const DATADOG_SPANS = ["datadog-retention", "Indexed spans: 15 or 30 days, determined by customer plan"];
const DATADOG_LLM = ["datadog-retention", "Production Traces and spans: 15 (default), 30, 60, or 90 days, determined by customer plan"];
const DATADOG_AUDIT = ["datadog-retention", "Audit logs (Audit Trail enabled): 90 days"];

const SLACK_DPA = ["slack-dpa", "Slack offers a data processing addendum that supplements the Customer Terms of Service or any main online subscription agreement."];
const SLACK_KEEP = ["slack-retention", "On paid subscriptions, data is kept for the lifetime of your workspace by default. You can adjust your retention settings to automatically delete data after a set amount of time."];

const BREX_DPA = ["brex-dpa", "This DPA applies to you when you use the Services and governs Brex's Processing of Personal Data."];
const RAMP_DPA = ["ramp-dpa", "This Data Processing Addendum (\"DPA\") is incorporated into and made part of the Agreement entered into by and between Company and Ramp"];
const RAMP_KEEP = ["ramp-platform", "Within ninety (90) days following closure of Company’s Ramp Account, Ramp will delete or de-identify Company Data in accordance with its retention practices, the DPA, any applicable Product Schedule, and applicable law, except as provided below."];

/** [domain, plan, { field: [value, quotes] }]. A field that is left out stays "unclear" or empty. */
export const NEW_TIERS = [
  ["loom.com", "business_team", {
    ...dpa("https://www.atlassian.com/legal/data-processing-addendum", LOOM_TERMS, LOOM_DPA),
    ...note("Business + AI and Enterprise admins can delete videos automatically after 30, 90 or 365 days, or a period they choose", LOOM_KEEP, LOOM_PRESET),
  }],
  ["gong.io", "business_team", {
    ...dpa("https://www.gong.io/legal/data-processing-addendum", GONG_DPA),
    ...note("Up to three years or the length of the contract, whichever is shorter. Deleted 30 days after the contract ends", GONG_KEEP),
    ...eu("yes", GONG_EU),
  }],
  ["runway.com", "consumer_free", runway],
  ["runway.com", "paid_personal", runway],
  ["brex.com", "business_team", dpa("https://www.brex.com/legal/dpa", BREX_DPA)],
  ["ramp.com", "business_team", {
    ...dpa("https://ramp.com/legal/customer-terms/services-terms/dpa", RAMP_DPA),
    ...note("Deleted or de-identified within 90 days of closing the account, with exceptions such as legal and audit records", RAMP_KEEP),
  }],
];

/** Facts added to rows that already exist. Each field must be "unclear" or empty before. */
export const FILLED_TIERS = [
  ["notion.com", "business_team", { ...dpaUrl("https://www.notion.com/help/gdpr-at-notion", NOTION_DPA), ...eu("enterprise_only", NOTION_EU, NOTION_NEW, NOTION_FRANKFURT) }],
  ["figma.com", "consumer_free", eu("enterprise_only", FIGMA_PLAN, FIGMA_REGIONS)],
  ["figma.com", "business_team", { ...dpa("https://www.figma.com/legal/dpa/", FIGMA_DPA), ...eu("enterprise_only", FIGMA_PLAN, FIGMA_REGIONS) }],
  ["grammarly.com", "business_team", dpa("https://superhuman.com/legal/dpa", GRAMMARLY_DPA)],
  ["zapier.com", "business_team", {
    ...dpa("https://zapier.com/legal/data-processing-addendum", ZAPIER_DPA),
    ...note("Zap content: 29 to 69 days in your account, and up to 4 months in backups. The Company and Enterprise plans can set a shorter period", ZAPIER_KEEP, ZAPIER_BACKUP),
    ...eu("no", ZAPIER_US, ZAPIER_EU),
  }],
  ["hubspot.com", "consumer_free", dpa(HUBSPOT_URL, HUBSPOT_DPA, HUBSPOT_FREE)],
  ["hubspot.com", "business_team", { ...dpa(HUBSPOT_URL, HUBSPOT_DPA), ...eu("yes", HUBSPOT_REGIONS, HUBSPOT_CHANGE) }],
  ["intercom.com", "business_team", {
    ...dpaUrl("https://www.intercom.com/legal/data-processing-agreement", INTERCOM_DPA),
    ...note("Data on visitors not seen for 9 months is deleted automatically. No period is given for other data", INTERCOM_KEEP),
  }],
  ["fireflies.ai", "consumer_free", firefliesNote],
  ["fireflies.ai", "paid_personal", firefliesNote],
  ["fireflies.ai", "business_team", { ...dpaUrl("https://fireflies.ai/dpa", FIREFLIES_DPA), ...firefliesNote }],
  ["perplexity.ai", "business_team", dpa("https://www.perplexity.ai/hub/legal/dpa", PERPLEXITY_TERMS, PERPLEXITY_DPA)],
  ["jasper.ai", "paid_personal", eu("no", JASPER_US)],
  ...["paid_personal", "business_team"].map((tier) => ["descript.com", tier, note("Deleted projects are removed from Descript's servers within 30 days. No period is given for projects you keep", DESCRIPT_KEEP)]),
  ["airtable.com", "consumer_free", eu("enterprise_only", AIRTABLE_EU)],
  ["airtable.com", "business_team", {
    ...dpa("https://www.airtable.com/company/dpa", AIRTABLE_ASK, AIRTABLE_DPA),
    ...note("AI providers don't keep inputs or outputs on Business and Enterprise Scale. On Team they may keep them for up to 30 days", AIRTABLE_AI_BUSINESS, AIRTABLE_AI_TEAM),
    ...eu("enterprise_only", AIRTABLE_EU),
  }],
  ["asana.com", "business_team", { ...dpa("https://asana.com/terms/data-processing", ASANA_DPA), ...eu("enterprise_only", ASANA_EU) }],
  ["monday.com", "consumer_free", { ...dpa("https://monday.com/l/privacy/dpa/", MONDAY_DPA), ...eu("enterprise_only", MONDAY_EU, MONDAY_STRICT) }],
  ["monday.com", "business_team", eu("enterprise_only", MONDAY_EU, MONDAY_STRICT)],
  ["clickup.com", "business_team", dpa("https://clickup.com/terms/dpa", CLICKUP_DPA)],
  ["datadoghq.com", "business_team", note("Varies by product. Defaults include 15 days for LLM traces, 15 or 30 days for indexed spans and 90 days for audit logs", DATADOG_LLM, DATADOG_SPANS, DATADOG_AUDIT)],
  ["slack.com", "business_team", {
    ...dpa("https://slack.com/intl/en-gb/terms-of-service/data-processing", SLACK_DPA),
    ...note("Paid plans keep data for the life of the workspace by default. You can set a shorter period", SLACK_KEEP),
  }],
];
