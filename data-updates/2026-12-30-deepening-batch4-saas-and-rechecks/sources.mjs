/**
 * The plan facts this package adds, with the vendor quote behind every one.
 * It only touches tool_tier_facts. No card, verdict or tool_policy_facts row is changed.
 * The state each filled row must be in first is in before.json.
 */
export const PACKAGE_ID = "deepening-batch4-saas-and-rechecks-2026-12-30";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-30";

/** The 30 tools in this batch, in the order they were asked for. All are in the catalogue under these domains. */
export const TARGETS = [
  "ahrefs.com", "apollo.io", "braintrust.dev", "clay.com", "coda.io", "docusign.com", "e2b.dev", "exa.ai",
  "firecrawl.dev", "helicone.ai", "helpscout.com", "klaviyo.com", "llamaindex.ai", "mailchimp.com", "mixpanel.com", "modal.com",
  "pipedrive.com", "qdrant.tech", "reclaim.ai", "rippling.com", "segment.com", "semrush.com", "smartsheet.com", "snowflake.com",
  "superhuman.com", "tabnine.com", "typeform.com", "wandb.ai", "weaviate.io", "workday.com",
];

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
/** A DPA and its address. The page at that address must be one of the quoted pages. */
const dpa = (url, ...q) => ({ dpa_available: ["yes", quote(...q)], dpa_url: [url, quote(...q)] });
const note = (text, ...q) => ({ retention_note: [text, quote(...q)] });
const eu = (value, ...q) => ({ eu_data_residency: [value, quote(...q)] });
const noTraining = (...q) => ({ trains_by_default: ["no", quote(...q)], opt_out_available: ["not_applicable", quote(...q)] });

// Marketing and sales.
const AHREFS_TRAIN = ["ahrefs-terms", "You agree that we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models and support and develop AI Tools."];
const AHREFS_TERMS = ["ahrefs-terms", "you agree to be bound by the Terms (including its Annexes), our Privacy Policy, Content Policy, Data Processing Addendum and any applicable product terms or guidelines (as amended and updated from time to time) which are expressly incorporated herein."];
const AHREFS_DPA = ["ahrefs-dpa", "This Data Processing Addendum and its annexures (\"DPA\") reflect the agreement between Ahrefs and Customer (as defined below), together referred to as the \"Parties\", with respect to the Processing of Customer Personal Data (as defined below) by Ahrefs"];
const ahrefsDpa = dpa("https://ahrefs.com/legal/data-processing-addendum", AHREFS_TERMS, AHREFS_DPA);

const APOLLO_TERMS = ["apollo-terms", "The Apollo DPA is hereby incorporated by reference into these Terms."];
const APOLLO_DPA = ["apollo-dpa", "This Data Processing Addendum (the \"DPA\") between you and Apollo (each a \"Party\" and collectively the \"Parties\") is incorporated into and will form part of the Agreement."];
const APOLLO_DELETE = ["apollo-dpa", "Deletion of Data. Subject to Section 5(h) below, we will, at your election within 90 (ninety) days of the date of termination of the Agreement:"];
const APOLLO_ALL = ["apollo-dpa", "delete all Customer Personal Data Processed by us or any Subprocessors; or"];
const apolloNote = note("If you choose deletion, customer personal data is deleted within 90 days of the agreement ending", APOLLO_DELETE, APOLLO_ALL);

const CLAY_DELETE = ["clay-ai", "You can delete your data at any time; workspace deletion removes all data after 30 days."];

const MAILCHIMP_TERMS = ["mailchimp-terms", "These Terms, including our Acceptable Use Policy, API Use Policy, Copyright and Trademark Policy, Data Processing Addendum, and Brand Guidelines (collectively, the “Agreement”) define the terms and conditions under which you’re allowed to use the Service"];
const MAILCHIMP_DPA = ["mailchimp-dpa", "This Data Processing Addendum (“DPA”) is incorporated into, and is subject to the terms and conditions of, the Agreement between The Rocket Science Group LLC d/b/a Mailchimp"];
const mailchimp = dpa("https://mailchimp.com/legal/data-processing-addendum/", MAILCHIMP_TERMS, MAILCHIMP_DPA);

const SEMRUSH_TERMS = ["semrush-terms", "the Data Processing Agreement, located at https://www.semrush.com/company/legal/dpa/ (the “DPA”) will apply to Semrush’s processing of such personal data on your behalf."];
const SEMRUSH_DPA = ["semrush-dpa", "Upon its incorporation into the Agreement, this DPA will form an integral part of the Agreement without the need for any additional signatures."];
const SEMRUSH_KEEP = ["semrush-terms", "Semrush may erase all Customer data and information stored on Semrush servers within reasonable period of time (not less than thirty (30) days) following expiration or termination of the Agreement or de-registration of your Account"];
const semrush = {
  ...dpa("https://www.semrush.com/company/legal/dpa/", SEMRUSH_TERMS, SEMRUSH_DPA),
  ...note("Semrush may erase your data after the agreement ends or you close your account, but not within the first 30 days", SEMRUSH_KEEP),
};

// Developer tools.
const BRAINTRUST_STARTER = ["braintrust-pricing", "14-day retention"];
const BRAINTRUST_PRO = ["braintrust-pricing", "30-day retention"];
const BRAINTRUST_ENTERPRISE = ["braintrust-pricing", "Custom data retention and export, RBAC, and premium support with on-prem or hosted deployment for high volume or privacy-sensitive data."];
const BRAINTRUST_END = ["braintrust-dpa", "Upon the termination or expiration of the Agreement, at Customer’s choice, Braintrust shall return or delete Personal Data within sixty (60) days"];
const BRAINTRUST_REGION = ["braintrust-organizations", "Select a Region for your organization’s data plane (US or EU). The region is pre-selected based on your location, but you can change it before creating the organization."];
const BRAINTRUST_WHERE = ["braintrust-terms", "When creating an organization, you must select a data plane region, which determines where your data is processed and stored."];

const E2B_EU = ["e2b-eu-region", "Yes. E2B offers a shared EU cluster on every plan, for workspaces verified by adding a payment method."];
const E2B_ASK = ["e2b-eu-region", "To get access, contact support and let us know you’d like to use the EU region."];

const EXA_TRAIN = ["exa-privacy", "Query Data is used to improve our products and technology, including by training and fine-tuning models that power our Services"];
const EXA_ZDR = ["exa-zero-data-retention", "Zero Data Retention (ZDR) is available on Growth and Enterprise plans and enabled per team."];
const EXA_DPA = ["exa-security-overview", "Visit our Trust Center to view our SOC 2 reports, Data Processing Agreement (DPA), and other security documentation."];
const EXA_EU = ["exa-eu-residency", "Exa processes and stores your queries, the results it returns, page contents, and run data in the EU. EU teams run with Zero Data Retention."];
const EXA_ASK = ["exa-eu-residency", "Contact sales@exa.ai. Exa creates a separate team for you in the EU region."];

const FIRECRAWL_ZDR = ["firecrawl-security", "Zero Data Retention (ZDR) means Firecrawl does not persist page content or extracted data beyond the lifetime of the request or session, except for short-lived retrieval windows noted below (24 hours for ZDR screenshots, audio and video files, and Agent ZDR results)."];

const LLAMA_TERMS = ["llamaindex-terms", "The DPA applies automatically from the date you accept these Terms and requires no signature."];
const LLAMA_DPA = ["llamaindex-dpa", "This Data processing addendum (\"DPA\") forms part of the LlamaIndex Terms of service at https://www.llamaindex.ai/terms-of-service"];
const LLAMA_TRAIN = ["llamaindex-terms", "Except as you agree under separate terms accepted under Section 4.4, we do not use User Content to train or fine-tune any artificial intelligence or machine learning model."];
const LLAMA_KEEP = ["llamaindex-terms", "Except as you agree under separate terms, input files and parse or extraction outputs are deleted no later than 48 hours after processing completes, unless you delete them sooner. Data you choose to store in LlamaCloud, such as indexes and pipelines, is kept until you delete it or close your account."];
const LLAMA_EU = ["llamaindex-dpa", "Customer Personal Data is stored in the region associated with Customer's account: AWS us-east-1 (United States) for the US instance, or AWS eu-central-1 (Frankfurt, Germany) for the EU instance."];
const llamaindex = {
  ...dpa("https://www.llamaindex.ai/data-processing-addendum", LLAMA_TERMS, LLAMA_DPA),
  ...note("Input files and outputs are deleted within 48 hours of processing. Indexes and pipelines you store are kept until you delete them or close your account", LLAMA_KEEP),
  ...eu("yes", LLAMA_EU),
};

const MODAL_IO = ["modal-security", "Inputs and outputs Functions (.remote, .spawn, .map, Web Functions, Scheduled Functions) Up to 7 days, then deleted"];
const MODAL_LOGS = ["modal-security", "App and container logs Functions, Sandboxes, Servers, Endpoints Plan-dependent: 1 day on Starter, 30 days on Team, configurable on Enterprise (see pricing)"];
const MODAL_ZDR = ["modal-security", "Servers, Endpoints, and Model APIs have zero data retention."];

const SNOWFLAKE_DAY = ["snowflake-time-travel", "The standard retention period is 1 day (24 hours) and is automatically enabled for all Snowflake accounts:"];
const SNOWFLAKE_90 = ["snowflake-time-travel", "Enterprise (and higher) 0 to 90 days 0 or 1 day (default) 90 days (permanent); 1 day (transient/temporary)"];
const SNOWFLAKE_SAFE = ["snowflake-fail-safe", "Fail-safe provides a (non-configurable) 7-day period during which historical data may be recoverable by Snowflake. This period starts immediately after the Time Travel retention period ends."];

const WANDB_KEEP = ["wandb-forge", "Forge retains the following items for 7 days after deletion:"];
const WANDB_US = ["wandb-forge", "CoreWeave Forge is a fully managed platform deployed in CoreWeave’s Google Cloud account in Google Cloud’s North America regions."];
const WANDB_DEDICATED = ["wandb-dedicated-regions", "Global regions help ensure that you satisfy requirements such as data residency, compliance, latency, and cost efficiency. Weights & Biases supports many of the available global regions for Dedicated Cloud."];
const WANDB_FRANKFURT = ["wandb-dedicated-regions", "Europe (Frankfurt) eu-central-1"];
const wandb = note("Deleted runs, run files and artifacts can be restored for 7 days", WANDB_KEEP);

const MIXPANEL_TRAIN = ["mixpanel-supplemental-terms", "Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer."];
const MIXPANEL_TERMS = ["mixpanel-terms", "the terms of the Data Processing Addendum (\"DPA\") found at https://mixpanel.com/legal/dpa/ shall apply and be deemed incorporated into this Agreement."];
const MIXPANEL_DPA = ["mixpanel-dpa", "This DPA is incorporated into the agreement in place between Customer and Mixpanel covering Customer’s use of the Application Services"];
const MIXPANEL_KEEP = ["mixpanel-dpa", "Mixpanel shall securely make Personal Information available to Customer for a period of 30 days, then destroy such Personal Information, unless retention is required by law."];
const MIXPANEL_DEFAULT = ["mixpanel-pricing", "Customizable data retention policy (Automatic delayed deletion of data after ingestion. Default 2 years for Free, Growth, and Enterprise plans.)"];
const MIXPANEL_EU = ["mixpanel-security-privacy", "Mixpanel offers a European data residency program to ensure your data remains in the EU — available across all plans, at no charge."];
const mixpanel = {
  ...dpa("https://mixpanel.com/legal/dpa/", MIXPANEL_TERMS, MIXPANEL_DPA),
  ...note("Data is deleted 2 years after it comes in by default. When the agreement ends, personal information is available to you for 30 days and then destroyed", MIXPANEL_DEFAULT, MIXPANEL_KEEP),
  ...eu("yes", MIXPANEL_EU),
};

// Workplace tools.
const SUPERHUMAN_CBA = ["superhuman-business-agreement", "the Parties agree to comply with the Superhuman Data Privacy Addendum located at https://www.superhuman.com/legal/dpa, which is incorporated by reference into this Agreement (the “DPA”)."];
const SUPERHUMAN_DPA = ["superhuman-dpa", "This Data Privacy Addendum (“Addendum”) is incorporated into and subject to the terms and conditions of the current version of any agreements (“Agreement”) between you (“Customer”) and Superhuman Platform Inc."];
const superhumanDpa = dpa("https://superhuman.com/legal/dpa", SUPERHUMAN_CBA, SUPERHUMAN_DPA);
const CODA_DOCS = ["superhuman-dpa", "documents are retained in primary storage for seven (7) days to allow for recovery, then permanently removed from primary storage. Deleted documents are retained in backups for an additional thirty-five (35) days, after which they are permanently purged."];

const DOCUSIGN_TRAIN = ["docusign-ai-attachment", "Subject to Section 4.2, Customer hereby grants Docusign a perpetual, non-revocable, non-exclusive, worldwide, royalty-free right and license, with the right to sublicense, to use, host, reproduce, display, perform, and modify Customer Data and AI Output, in all Docusign Services used by Customer, to create AI Improvement Data for the purposes of improving the AI Services and Docusign Services generally, including, without limitation, training artificial intelligence and computational algorithms, machine learning models"];
const DOCUSIGN_OUT = ["docusign-ai-attachment", "Customer may, at any time, and on a go-forward basis, elect to opt-out of Docusign’s AI Training utilizing the applicable “opt-out” toggle or feature within the applicable Docusign Service"];
const DOCUSIGN_DPA = ["docusign-dpa", "This Data Protection Attachment for Docusign Services (“DPA”) is incorporated into and made part of the Agreement."];

const RECLAIM_DELETE = ["reclaim-security", "You can click a button in your account, confirm the deletion, and our software will automatically kick off a job to wipe all your calendar data from our systems within one hour"];
const reclaim = note("Calendar data is wiped within one hour of you deleting your account", RECLAIM_DELETE);

const SMARTSHEET_TERMS = ["smartsheet-user-agreement", "the terms and conditions of the Data Processing Addendum (available on the Site, \"DPA\") published as of the Term’s start date govern Smartsheet’s processing of personal data contained within Customer Content."];
const SMARTSHEET_DPA = ["smartsheet-dpa", "This Data Processing Addendum (\"DPA\") is incorporated into and forms a part of the agreement between Smartsheet Inc. (\"Smartsheet\") and Customer"];
const SMARTSHEET_KEEP = ["smartsheet-user-agreement", "Within one hundred eighty (180) days following termination or expiration of any Term, Smartsheet will delete and render Customer Content unrecoverable"];

const TYPEFORM_DPA = ["typeform-dpa", "This Data Processing Agreement entered into between you and TYPEFORM SL (the “Company”, “we”, or “us”) regulates the particularities of data processing in connection with your use of both the platform accessible through the www.typeform.com and www.videoask.com domain names"];
const TYPEFORM_FREE = ["typeform-dpa", "Canceling your paid subscription shall not result in a termination of the Services and, therefore, a termination of this DPA. You will still be able to keep using our Services under a free plan"];
const TYPEFORM_IDLE = ["typeform-dpa", "If you are an inactive free user, as this term is described in the STC, you accept that data is deleted after the 24-month period of time set forth in these STC."];
const TYPEFORM_EU = ["typeform-pricing", "Choose your preferred data center (US or EU) Enterprise only"];
const TYPEFORM_URL = "https://www.typeform.com/legal/data-processing-agreement";

const WORKDAY_DPE = ["workday-dpe", "This Universal Data Processing Exhibit is an exhibit to the Agreement between Workday and Customer and sets forth the obligations and rights of the parties regarding the Processing of Personal Data pursuant to such Agreement."];

/** [domain, plan, { field: [value, quotes] }]. A field that is left out stays "unclear" or empty. */
export const NEW_TIERS = [
  ["ahrefs.com", "business_team", { trains_by_default: ["yes", quote(AHREFS_TRAIN)], ...ahrefsDpa }],
  ["docusign.com", "business_team", {
    trains_by_default: ["yes", quote(DOCUSIGN_TRAIN)],
    opt_out_available: ["yes", quote(DOCUSIGN_OUT)],
    opt_out_method: ["Use the opt-out toggle in the Docusign service", quote(DOCUSIGN_OUT)],
    ...dpa("https://www.docusign.com/legal/terms-and-conditions/data-protection-attachment", DOCUSIGN_DPA),
  }],
  ["exa.ai", "api_sdk", {
    trains_by_default: ["yes", quote(EXA_TRAIN)],
    ...note("Zero retention is available on Growth and Enterprise plans, and has to be turned on for each team. EU teams always have it", EXA_ZDR, EXA_EU),
    dpa_available: ["yes", quote(EXA_DPA)],
    ...eu("yes", EXA_EU, EXA_ASK),
  }],
  ["llamaindex.ai", "business_team", { ...noTraining(LLAMA_TRAIN), ...llamaindex }],
  ["mailchimp.com", "consumer_free", mailchimp],
  ["mailchimp.com", "paid_personal", mailchimp],
  ["mailchimp.com", "business_team", mailchimp],
  ["mixpanel.com", "consumer_free", { ...noTraining(MIXPANEL_TRAIN), ...mixpanel }],
  ["superhuman.com", "business_team", superhumanDpa],
  ["typeform.com", "consumer_free", {
    ...dpa(TYPEFORM_URL, TYPEFORM_DPA, TYPEFORM_FREE),
    ...note("Data is deleted after 24 months without use", TYPEFORM_IDLE),
  }],
  ["typeform.com", "paid_personal", dpa(TYPEFORM_URL, TYPEFORM_DPA)],
  ["typeform.com", "business_team", { ...dpa(TYPEFORM_URL, TYPEFORM_DPA), ...eu("enterprise_only", TYPEFORM_EU) }],
];

/** Facts added to rows that already exist. Each field must be "unclear" or empty before. */
export const FILLED_TIERS = [
  ["ahrefs.com", "consumer_free", ahrefsDpa],
  ["ahrefs.com", "paid_personal", ahrefsDpa],
  ["apollo.io", "consumer_free", { ...dpa("https://www.apollo.io/dpa", APOLLO_TERMS, APOLLO_DPA), ...apolloNote }],
  ["apollo.io", "business_team", apolloNote],
  ["braintrust.dev", "business_team", { ...note("Stored data: 14 days on Starter, 30 days on Pro and custom on Enterprise. Personal data is returned or deleted within 60 days of the agreement ending", BRAINTRUST_STARTER, BRAINTRUST_PRO, BRAINTRUST_ENTERPRISE, BRAINTRUST_END), ...eu("yes", BRAINTRUST_REGION, BRAINTRUST_WHERE) }],
  ["clay.com", "business_team", note("Deleting a workspace removes all its data after 30 days", CLAY_DELETE)],
  ["coda.io", "business_team", { ...superhumanDpa, ...note("Deleted docs can be recovered for 7 days, then stay in backups for another 35 days", CODA_DOCS) }],
  ["e2b.dev", "api_sdk", eu("yes", E2B_EU, E2B_ASK)],
  ["firecrawl.dev", "api_sdk", note("With zero retention on, screenshots, audio, video and Agent results are still kept for 24 hours", FIRECRAWL_ZDR)],
  ["llamaindex.ai", "consumer_free", llamaindex],
  ["llamaindex.ai", "paid_personal", llamaindex],
  ["llamaindex.ai", "api_sdk", llamaindex],
  ["mixpanel.com", "business_team", mixpanel],
  ["modal.com", "api_sdk", note("Zero retention covers Servers, Endpoints and Model APIs. Function inputs and outputs are kept for up to 7 days. Logs: 1 day on Starter, 30 days on Team", MODAL_ZDR, MODAL_IO, MODAL_LOGS)],
  ["reclaim.ai", "consumer_free", reclaim],
  ["reclaim.ai", "business_team", reclaim],
  ["semrush.com", "consumer_free", semrush],
  ["semrush.com", "paid_personal", semrush],
  ["semrush.com", "business_team", semrush],
  ["smartsheet.com", "business_team", {
    ...dpa("https://www.smartsheet.com/legal/DPA", SMARTSHEET_TERMS, SMARTSHEET_DPA),
    ...note("Your content is deleted within 180 days of the contract ending", SMARTSHEET_KEEP),
  }],
  ["snowflake.com", "business_team", note("Changed and deleted data is kept for 1 day by default, or up to 90 days if you choose on Enterprise and higher. Snowflake may be able to recover it for another 7 days", SNOWFLAKE_DAY, SNOWFLAKE_90, SNOWFLAKE_SAFE)],
  ["wandb.ai", "consumer_free", { ...wandb, ...eu("no", WANDB_US) }],
  ["wandb.ai", "paid_personal", { ...wandb, ...eu("no", WANDB_US) }],
  ["wandb.ai", "business_team", { ...wandb, ...eu("yes", WANDB_DEDICATED, WANDB_FRANKFURT) }],
  ["workday.com", "business_team", dpa("https://www.workday.com/content/dam/web/en-us/documents/legal/umsa-universal-data-processing-exhibit-limited.pdf", WORKDAY_DPE)],
];
