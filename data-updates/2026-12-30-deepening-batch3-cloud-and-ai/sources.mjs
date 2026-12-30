/**
 * The plan facts this package adds, with the vendor quote behind every one.
 * It only touches tool_tier_facts. No card, verdict or tool_policy_facts row is changed.
 * The state each filled row must be in first is in before.json.
 */
export const PACKAGE_ID = "deepening-batch3-cloud-and-ai-2026-12-30";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-30";

/** The 30 tools in this batch, in the order they were asked for. All are in the catalogue under these domains. */
export const TARGETS = [
  "google.com", "microsoft.com", "amazon.com", "atlassian.com", "cloudflare.com", "vercel.com", "netlify.com", "fly.io",
  "render.com", "railway.com", "upstash.com", "clerk.com", "auth0.com", "databricks.com", "harvey.ai", "hebbia.com",
  "dust.tt", "glean.com", "synthesia.io", "heygen.com", "krisp.ai", "granola.ai", "fathom.video", "tldv.io",
  "gamma.app", "webflow.com", "framer.com", "n8n.io", "raycast.com", "box.com",
];

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
/** A DPA and its address. The page at that address must be one of the quoted pages. */
const dpa = (url, ...q) => ({ dpa_available: ["yes", quote(...q)], dpa_url: [url, quote(...q)] });
const dpaUrl = (url, ...q) => ({ dpa_url: [url, quote(...q)] });
const note = (text, ...q) => ({ retention_note: [text, quote(...q)] });
const eu = (value, ...q) => ({ eu_data_residency: [value, quote(...q)] });
const noTraining = (...q) => ({ trains_by_default: ["no", quote(...q)], opt_out_available: ["not_applicable", quote(...q)] });

// Company-wide policies (shared domains). Training stays "unclear" on every new row: see README.md.
const GOOGLE_DPA = ["google-cdpa", "This Cloud Data Processing Addendum (including its appendices, the “Addendum”) is incorporated into the Agreement(s) (as defined below) between Google and Customer."];
const GOOGLE_PROMPTS = ["google-workspace-gemini", "User prompts are considered customer data under the Cloud Data Processing Addendum."];
const GOOGLE_KEEP = ["google-workspace-gemini", "Admins can choose to automatically delete conversations after 3, 18, or 36 months. The default is 18 months."];
const GOOGLE_OFF = ["google-workspace-gemini", "When Gemini conversation history is off, new chats are saved in user accounts for up to 72 hours so Google can provide the service and process any user feedback."];

const MICROSOFT_DPA = ["microsoft-dpa", "When you subscribe to a Product under the terms of the Product Terms site, the data processing and security terms are defined in Microsoft Online Services Data Protection Addendum (DPA)."];
const MICROSOFT_COPILOT = ["microsoft-enterprise-data-protection", "The use of Microsoft Copilot and Microsoft Copilot Chat, as used by organizations, is covered by the terms of the Microsoft Products and Services Data Protection Addendum (DPA) and Microsoft Product Terms, with Microsoft acting as a data processor."];
const MICROSOFT_KEEP = ["microsoft-copilot-privacy", "Admins can also use Microsoft Purview to set retention policies for the data related to chat interactions with Copilot."];

const AWS_TERMS = ["aws-service-terms", "These Service Terms incorporate the AWS Data Processing Addendum (“DPA”), when you use AWS Services to process Customer Data (as defined in the DPA)."];
const AWS_DPA = ["aws-dpa", "This Data Processing Addendum (“DPA”) supplements the AWS Customer Agreement"];
const AMAZON_STORED = ["amazon-q-data-storage", "If you're an IAM Identity Center workforce user, at the Amazon Q Developer Pro tier, your content is stored in the AWS Region where your Amazon Q Developer profile was created only for the following features:"];
const AMAZON_REGIONS = ["amazon-q-regions", "The Amazon Q Developer console and Amazon Q Developer profile are supported in the following Regions:"];
const AMAZON_FRANKFURT = ["amazon-q-regions", "Europe (Frankfurt)"];

const ATLASSIAN_TERMS = ["atlassian-customer-agreement", "The DPA applies to Customer’s use of Products and related Support and Advisory Services and forms part of this Agreement."];
const ATLASSIAN_DPA = ["atlassian-dpa", "This Data Processing Addendum (“DPA”) supplements the Atlassian Customer Agreement, or other agreement in place between Customer and Atlassian covering Customer’s use of Atlassian’s Products and related Support and Advisory Services (the “Agreement”)."];
const ATLASSIAN_KEEP = ["atlassian-rovo-data", "For Chat and agents, we store each conversation in its entirety for 12 months after the last message is sent."];
const ATLASSIAN_SECURITY = ["atlassian-rovo-data", "Separately, we retain your inputs and outputs for 30 days in a security system to support security investigations."];
const ATLASSIAN_PLANS = ["atlassian-data-residency", "Atlassian Cloud: Jira, Jira Service Management, Jira Product Discovery, Loom, Rovo, Talent, Focus, Assets, Platform experiences (Projects and Goals) and Confluence with Enterprise, Premium, and Standard plans."];
const ATLASSIAN_EU = ["atlassian-data-residency", "Consists of Europe (Frankfurt) and Europe (Dublin) regions"];

const CLOUDFLARE_DPA = ["cloudflare-dpa", "have entered into an Enterprise Subscription Agreement, Self-Serve Subscription Agreement or other written or electronic agreement for the Services provided by Cloudflare"];
const CLOUDFLARE_PART = ["cloudflare-dpa", "forms part of the Main Agreement."];
const CLOUDFLARE_DLS = ["cloudflare-data-localization", "Enterprise-only paid add-on"];
const CLOUDFLARE_CHOOSE = ["cloudflare-data-localization", "The Data Localization Suite (DLS) is a collection of tools that enable customers to choose the location where Cloudflare inspects and stores data"];
const CLOUDFLARE_EU = ["cloudflare-region-support", "Customer Metadata Boundary can be set to the United States or the European Union."];
const CLOUDFLARE_ZDR = ["cloudflare-workers-ai", "Zero data retention: Workers AI processes Customer Content only for as long as needed to provide the service. For standard inference requests that do not invoke a stateful feature, Cloudflare does not retain inputs or outputs after they are no longer needed to process the request and deliver the response, subject to the limited exceptions below."];
const CLOUDFLARE_STATEFUL = ["cloudflare-workers-ai", "Our zero data retention commitment does not prevent storage that you direct or that is necessary to provide a stateful feature you select."];

const VERCEL_DPA = ["vercel-dpa", "This Addendum applies to Vercel's Processing of Personal Data as a Processor under the Agreement for Customers who are on Enterprise and Pro plans."];
const VERCEL_PRO = ["vercel-logs", "Pro 1 day of logs"];
const VERCEL_ENTERPRISE = ["vercel-logs", "Enterprise 3 days of logs"];
const VERCEL_PLUS = ["vercel-logs", "Enterprise with Observability Plus 30 days of logs"];

const AUTH0_DPA = ["auth0-gdpr", "Following the data controller’s instructions as determined in the Subscription Agreement (SA) and Data Processing Addendum (DPA) (for enterprise customers) or Terms of Service (for self-service customers)"];
const AUTH0_REGION = ["auth0-tenants", "localities based on the selected region may be specified, which control the assigned tenant domain and the region where your data will be hosted."];
const AUTH0_EU = ["auth0-tenants", "Europe EU EU, EU-2"];
const AUTH0_LOGS = ["auth0-log-retention", "B2B Essentials 5 days B2B Professional 10 days Enterprise 30 days"];

// Developer clouds.
const NETLIFY_DPA = ["netlify-dpa", "This Data Processing Agreement (“DPA”) forms part of the Enterprise Master Subscription Agreement and the Self- Serve Subscription Agreement, as applicable"];
const NETLIFY_TRAIN = ["netlify-self-serve-agreement", "Netlify will not use Customer Content, including in aggregated or de-identified form, to train or fine-tune artificial intelligence or machine learning models, whether Netlify’s or a third party’s, unless Customer expressly opts in."];
const NETLIFY_URL = "https://www.netlify.com/pdf/netlify-dpa.pdf";

const FLY_DPA = ["fly-compliance", "Users who need to comply with the EU's General Data Privacy Regulation (GDPR) will need a Data Processing Agreement. Ours is pre-signed by Fly.io and will become active when you sign it."];
const FLY_PLANS = ["fly-security-questionnaire", "The DPA is available to every organization on every plan, self-service from the Trust Center in the Fly.io dashboard."];
const FLY_KEEP = ["fly-security-questionnaire", "Retention is 5 days by default and configurable from 1 to 60 days, and automatic snapshots can be disabled per volume."];
const fly = {
  ...dpa("https://fly.io/compliance/", FLY_DPA, FLY_PLANS),
  ...note("Volume snapshots are kept for 5 days by default. You can set 1 to 60 days, or turn them off", FLY_KEEP),
};

const RENDER_TERMS = ["render-terms", "Personal Data that you provide to the Service pursuant to this Agreement is subject to Render’s Data Processing Addendum, available at: https://render.com/dpa, which is incorporated into and forms part of this Agreement."];
const RENDER_DPA = ["render-dpa", "This Data Processing Addendum (“DPA”) supplements the Render Terms of Service (the “Agreement”)"];
const RENDER_CHOOSE = ["render-regions", "You choose a region for your service or datastore during the creation flow in the Render Dashboard:"];
const RENDER_EU = ["render-regions", "Frankfurt, Germany"];
const RENDER_LOGS = ["render-logs", "Pro 14 days Scale / Enterprise 30 days"];
const RENDER_LOG_REGION = ["render-logs", "Render stores logs in the same region as the service that generated them."];

const RAILWAY_DPA = ["railway-dpa", "This Data Processing Addendum (“DPA”) supplements the Terms of Service (the “Agreement”) entered into by and between Railway Corporation (“Company” or “Railway”) and the Customer entity that is a party to the Agreement"];
const RAILWAY_CHOOSE = ["railway-regions", "Within the service settings, you can select one of the following regions:"];
const RAILWAY_EU = ["railway-regions", "EU West Metal Amsterdam, Netherlands europe-west4-drams3a"];
const RAILWAY_LOGS = ["railway-logs", "Pro 30 days Enterprise Up to 90 days"];

const UPSTASH_DPA = ["upstash-dpa", "This DPA is incorporated into and forms a binding and effective part of the Agreement on and from the Addendum Effective Date."];
const UPSTASH_CHOOSE = ["upstash-regions", "User selects a single primary region and multiple read regions."];
const UPSTASH_ONLY = ["upstash-regions", "You may have your database with a primary region only and no read regions."];
const UPSTASH_EU = ["upstash-regions", "Frankfurt, Germany eu-central-1"];

const CLERK_DPA = ["clerk-dpa", "This Data Processing Addendum (the “DPA”) is incorporated into and forms part of the Agreement and shall be effective on the effective date of the Agreement."];
const CLERK_KEEP = ["clerk-dpa", "within 90 days of the termination or expiry of the Agreement, delete and use all reasonable efforts to procure the deletion of all other copies of Customer Personal Data processed by Clerk or any Sub-processors."];

const DATABRICKS_TERMS = ["databricks-mcsa", "“DPA” means the then-current Data Processing Addendum located at databricks.com/legal/dpa."];
const DATABRICKS_DPA = ["databricks-dpa", "forms an integral part of the Databricks Master Cloud Services Agreement, or any other written agreement that governs Customer's use of the Databricks Services"];

// AI products for companies.
const HARVEY_KEEP = ["harvey-security", "Decide which data to upload, set retention policies, delete data anytime"];
const HARVEY_END = ["harvey-platform-agreement", "Within 30 days of termination, Harvey will securely delete any remaining Customer Data or Content unless otherwise instructed by You."];

const HEBBIA_TRAIN = ["hebbia-msa", "Hebbia will not use, and will contractually require its third-party AI model providers not to use, Customer Materials, Prompts, or Outputs to train or fine-tune any artificial intelligence or machine learning model, unless Customer agrees in writing."];
const HEBBIA_DPA = ["hebbia-msa", "is Exhibit C to, and is incorporated into and forms part of, the Hebbia Main Services Agreement (the \"Agreement\"). No separate execution of this DPA is required."];

const DUST_KEEP = ["dust-pricing", "SCIM, audit logs & custom data retention"];

const GLEAN_DPA = ["glean-dpa", "This Data Processing Addendum (“DPA”) forms part of the Terms of Service or other mutually accepted written agreement between Glean and Customer governing Customer’s use of the Service (“Agreement”). This DPA becomes effective on the date that the Customer signs the DPA."];
const GLEAN_EU = ["glean-security-standard", "hosting regions are the United States and the EU."];
const GLEAN_CHOOSE = ["glean-security-standard", "Regional Data Residency. Customers may select supported hosting regions"];

const SYNTHESIA_DPA = ["synthesia-dpa", "Synthesia offers a Data Processing Addendum that supplements the Customer Terms of Service or any main online subscription agreement."];
const SYNTHESIA_EU = ["synthesia-security-practices", "Customer Data is currently stored within the European Union (EU), in data centers based in Ireland. Operational backups are also stored in Ireland and secondary backups are stored in the AWS Frankfurt region."];
const SYNTHESIA_KEEP = ["synthesia-security-practices", "If no deletion request is made after account termination, Customer Data will be automatically deleted within 90 days."];
const SYNTHESIA_ASK = ["synthesia-security-practices", "Following a deletion request, Customer Data will be deleted within up to 90 days."];
const synthesia = {
  ...note("Deleted within 90 days of a deletion request or of the account ending. Backup copies can last a little longer", SYNTHESIA_ASK, SYNTHESIA_KEEP,
    ["synthesia-security-practices", "Residual copies of Customer Data may remain in backups for a limited period until they are overwritten or purged"]),
  ...eu("yes", SYNTHESIA_EU),
};

const HEYGEN_US = ["heygen-security", "All HeyGen customer data is stored in the United States on AWS infrastructure."];

// Meeting notes.
const KRISP_TRAIN = ["krisp-home", "customer data is not used for model training."];
const KRISP_RECORDINGS = ["krisp-security", "Until you delete them Storage quota by plan: 10 GB Core, 60 GB Advanced, unlimited Enterprise."];
const KRISP_SUMMARIES = ["krisp-security", "Summaries and chat history, kept with the meeting until you delete it"];
const krispNote = note("Saved recordings, summaries and chat history are kept until you delete them", KRISP_RECORDINGS, KRISP_SUMMARIES);

const GRANOLA_DPA = ["granola-dpa", "Granola, Inc. (“Granola”) provides this Data Processing Addendum (“DPA”) to explain how the parties will handle Customer Data when the Customer receives or uses the Services under the Agreement between Granola and the Customer."];
const GRANOLA_US = ["granola-faq", "Currently, all data is stored on AWS in the US. We don't offer EU, UK, or other regional data residency at this time."];
const GRANOLA_KEEP = ["granola-faq", "Notes and transcripts are retained **indefinitely** unless deleted or a transcript auto-deletion period is set."];
const GRANOLA_AUDIO = ["granola-faq", "We never retain audio recordings."];
const granola = {
  ...note("Notes and transcripts are kept until you delete them or set transcripts to auto-delete. Audio isn't kept", GRANOLA_KEEP, GRANOLA_AUDIO),
  ...eu("no", GRANOLA_US),
};

const FATHOM_US = ["fathom-help", "All Fathom data is stored in the United States."];
const FATHOM_KEEP = ["fathom-privacy", "If you no longer use our Service, your account and the personal information in it will remain unless you actively delete the account from your account settings."];
const FATHOM_DELETE = ["fathom-privacy", "we will use commercially reasonable efforts to delete your recordings and personal information within 30 days of your account deletion request"];
const fathom = {
  ...note("Kept until you delete your account. Fathom then aims to delete recordings within 30 days", FATHOM_KEEP, FATHOM_DELETE),
  ...eu("no", FATHOM_US),
};

const TLDV_EU = ["tldv-security", "Recordings, transcripts and notes are stored in Germany, with Wasabi and Google Cloud."];
const TLDV_KEEP = ["tldv-privacy", "Free user: 3 months Paying user: until account deletion"];
const TLDV_CUSTOM = ["tldv-security", "Decide how long meetings are kept (Enterprise)."];

// Websites, automation and desktop.
const WEBFLOW_DPA = ["webflow-dpa", "This Webflow Data Processing Addendum (this \"DPA\") forms part of, and is subject to the provisions of, the Agreement. This DPA will apply to the extent Customer is subject to relevant Data Protection Laws."];
const WEBFLOW_TERMS = ["webflow-dpa", "Webflow’s online Terms of Service (available at webflow.com/legal/terms)"];
const WEBFLOW_KEEP = ["webflow-dpa", "Customer Personal Information will be retained during the term of the Agreement. Upon the termination of the Agreement, Webflow will delete all Personal Information processed on behalf of Customer unless local laws, regulations, or other requirements applicable to Webflow prohibit the deletion of the Personal Information."];
const WEBFLOW_STORES = ["webflow-eu-hosting", "EU Hosting stores your site data at rest in the EU on a separate Webflow deployment, with its own login, APIs, and Webflow Cloud."];
const WEBFLOW_PLANS = ["webflow-eu-hosting", "EU Hosting is available on specific Enterprise plans."];
const WEBFLOW_TRAIN = ["webflow-ai-terms", "Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent."];
const webflow = {
  ...dpa("https://webflow.com/legal/dpa", WEBFLOW_DPA, WEBFLOW_TERMS),
  ...note("Personal data processed for you is kept while your agreement runs, then deleted unless the law prevents it", WEBFLOW_KEEP),
  ...eu("enterprise_only", WEBFLOW_STORES, WEBFLOW_PLANS),
};

const FRAMER_DPA = ["framer-dpa", "This Data Processing Addendum (“DPA”) is a part of, governed by, and incorporated by reference into the Terms of Service or the Master Subscription Agreement, as applicable (“Agreement”)"];
const FRAMER_TRAIN = ["framer-ai-notice", "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models."];
const FRAMER_OUT = ["framer-ai-notice", "Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer's AI models going forward."];
const framer = dpa("https://www.framer.com/legal/data-processing-addendum", FRAMER_DPA);

const N8N_TERMS = ["n8n-self-serve-terms", "for all Customer Content that n8n processes for you, the data processing agreement found at https://n8n.io/legal/data-processing-agreement/ shall apply."];
const N8N_DPA = ["n8n-dpa", "If you would like to sign our Data Processing Agreement, please do so here."];
const N8N_EU = ["n8n-security", "The physical hardware powering n8n, and the data stored by the platform, is currently hosted in the European Union."];
const N8N_START = ["n8n-cloud-data", "Start and Starter plans: max 2500 executions saved and 7 days execution log retention;"];
const N8N_PRO = ["n8n-cloud-data", "Pro plans: max 25000 executions saved and 30 days execution log retention;"];
const N8N_ENTERPRISE = ["n8n-cloud-data", "Enterprise plan: max 50000 executions saved and unlimited execution log retention time."];
const n8n = {
  ...note("n8n Cloud keeps execution logs for 7 days on Starter and 30 days on Pro. Enterprise has no time limit", N8N_START, N8N_PRO, N8N_ENTERPRISE),
  ...eu("yes", N8N_EU),
};

const RAYCAST_DPA = ["raycast-dpa", "This Data Processing Addendum (the “Addendum”) is incorporated into the Terms of Service (“Agreement”) between Raycast Technologies, Ltd. (“Raycast”), and you, the customer (“Customer”) that has signed up for the Services and agreed to the terms of the Agreement."];
const RAYCAST_US = ["raycast-dpa", "Customer data is stored both locally on encrypted databases on customers' hard drives and on our SOC 2 Type II compliant cloud infrastructure located in the US"];
const RAYCAST_KEEP = ["raycast-privacy", "Generally, we store Personal Data until it is no longer necessary to provide the Service or until your account is deleted – whichever comes first."];
const raycast = {
  ...note("Kept until it's no longer needed or you delete your account, whichever comes first", RAYCAST_KEEP),
  ...eu("no", RAYCAST_US),
};

const BOX_EU = ["box-zones", "European Union (EU)"];
const BOX_STORES = ["box-zones", "After you assign a user to a Zone, Box automatically stores all content the user owns at rest in that Zone."];
const BOX_PLANS = ["box-zones-plans", "Box Zones is available as an add-on for Enterprise Plus and Enterprise Advanced."];

/** [domain, plan, { field: [value, quotes] }]. A field that is left out stays "unclear" or empty. */
export const NEW_TIERS = [
  ["google.com", "business_team", {
    ...dpa("https://cloud.google.com/terms/data-processing-addendum", GOOGLE_DPA, GOOGLE_PROMPTS),
    ...note("Gemini app in Google Workspace: 18 months by default. Admins can choose 3, 18 or 36 months. With history off, chats are kept for up to 72 hours", GOOGLE_KEEP, GOOGLE_OFF),
  }],
  ["microsoft.com", "business_team", {
    ...dpa("https://www.microsoft.com/licensing/docs/view/Microsoft-Products-and-Services-Data-Protection-Addendum-DPA", MICROSOFT_COPILOT, MICROSOFT_DPA),
    ...note("Admins can set retention rules for Copilot chats in Microsoft Purview", MICROSOFT_KEEP),
  }],
  ["amazon.com", "business_team", {
    ...dpa("https://d1.awsstatic.com/legal/aws-dpa/aws-dpa.pdf", AWS_TERMS, AWS_DPA),
    ...eu("yes", AMAZON_STORED, AMAZON_REGIONS, AMAZON_FRANKFURT),
  }],
  ["cloudflare.com", "business_team", {
    ...dpa("https://www.cloudflare.com/cloudflare-customer-dpa/", CLOUDFLARE_DPA, CLOUDFLARE_PART),
    ...eu("enterprise_only", CLOUDFLARE_DLS, CLOUDFLARE_CHOOSE, CLOUDFLARE_EU),
  }],
  ["cloudflare.com", "api_sdk", {
    zero_data_retention: ["yes", quote(CLOUDFLARE_ZDR)],
    ...note("Workers AI doesn't keep inputs or outputs of standard requests. Features that need storage do keep content", CLOUDFLARE_ZDR, CLOUDFLARE_STATEFUL),
    ...dpa("https://www.cloudflare.com/cloudflare-customer-dpa/", CLOUDFLARE_DPA, CLOUDFLARE_PART),
  }],
  ["vercel.com", "business_team", {
    ...dpa("https://vercel.com/legal/dpa", VERCEL_DPA),
    ...note("Runtime logs: 1 day on Pro and 3 days on Enterprise, or 30 days with Observability Plus", VERCEL_PRO, VERCEL_ENTERPRISE, VERCEL_PLUS),
  }],
  ["netlify.com", "business_team", { ...noTraining(NETLIFY_TRAIN), ...dpa(NETLIFY_URL, NETLIFY_DPA) }],
  ["render.com", "business_team", {
    ...dpa("https://render.com/dpa", RENDER_TERMS, RENDER_DPA),
    ...note("Logs: 14 days on Pro and 30 days on Scale and Enterprise, stored in the same region as the service", RENDER_LOGS, RENDER_LOG_REGION),
    ...eu("yes", RENDER_CHOOSE, RENDER_EU),
  }],
  ["railway.com", "business_team", {
    ...dpa("https://railway.com/legal/dpa", RAILWAY_DPA),
    ...note("Logs: 30 days on Pro and up to 90 days on Enterprise", RAILWAY_LOGS),
    ...eu("yes", RAILWAY_CHOOSE, RAILWAY_EU),
  }],
  ["upstash.com", "business_team", {
    ...dpa("https://upstash.com/static/trust/dpa.pdf", UPSTASH_DPA),
    ...eu("yes", UPSTASH_CHOOSE, UPSTASH_ONLY, UPSTASH_EU),
  }],
  ["clerk.com", "business_team", {
    ...dpa("https://clerk.com/legal/dpa", CLERK_DPA),
    ...note("Customer personal data is deleted within 90 days of the agreement ending", CLERK_KEEP),
  }],
  ["auth0.com", "business_team", {
    dpa_available: ["enterprise_only", quote(AUTH0_DPA)],
    ...note("Tenant logs: 5 days on B2B Essentials, 10 on B2B Professional and 30 on Enterprise", AUTH0_LOGS),
    ...eu("yes", AUTH0_REGION, AUTH0_EU),
  }],
  ["hebbia.com", "business_team", { ...noTraining(HEBBIA_TRAIN), ...dpa("https://www.hebbia.com/msa", HEBBIA_DPA) }],
  ["glean.com", "business_team", { ...dpa("https://glean.com/legal/dpa", GLEAN_DPA), ...eu("yes", GLEAN_CHOOSE, GLEAN_EU) }],
  ["krisp.ai", "paid_personal", { ...noTraining(KRISP_TRAIN), ...krispNote }],
  ["webflow.com", "paid_personal", { ...noTraining(WEBFLOW_TRAIN), ...webflow }],
  ["framer.com", "business_team", {
    trains_by_default: ["yes", quote(FRAMER_TRAIN)],
    opt_out_available: ["yes", quote(FRAMER_TRAIN, FRAMER_OUT)],
    opt_out_method: ["Turn off AI model training in your Workspace settings", quote(FRAMER_OUT)],
    ...framer,
  }],
];

/** Facts added to rows that already exist. Each field must be "unclear" or empty before. */
export const FILLED_TIERS = [
  ["atlassian.com", "business_team", {
    ...dpa("https://www.atlassian.com/legal/data-processing-addendum", ATLASSIAN_TERMS, ATLASSIAN_DPA),
    ...note("Rovo chats: 12 months after the last message. Inputs and outputs are also kept for 30 days in a security system", ATLASSIAN_KEEP, ATLASSIAN_SECURITY),
    ...eu("yes", ATLASSIAN_PLANS, ATLASSIAN_EU),
  }],
  ["netlify.com", "consumer_free", dpa(NETLIFY_URL, NETLIFY_DPA)],
  ["netlify.com", "paid_personal", dpa(NETLIFY_URL, NETLIFY_DPA)],
  ["fly.io", "paid_personal", fly],
  ["fly.io", "business_team", fly],
  ["databricks.com", "business_team", dpaUrl("https://www.databricks.com/legal/dpa", DATABRICKS_TERMS, DATABRICKS_DPA)],
  ["harvey.ai", "business_team", note("You set how long data is kept. Anything left is deleted within 30 days of the contract ending", HARVEY_KEEP, HARVEY_END)],
  ["dust.tt", "business_team", note("Custom data retention is an Enterprise option. No default period is given", DUST_KEEP)],
  ["synthesia.io", "consumer_free", synthesia],
  ["synthesia.io", "paid_personal", synthesia],
  ["synthesia.io", "business_team", { ...dpa("https://www.synthesia.io/legal/data-processing-agreement", SYNTHESIA_DPA), ...synthesia }],
  ["heygen.com", "paid_personal", eu("no", HEYGEN_US)],
  ["heygen.com", "business_team", eu("no", HEYGEN_US)],
  ["krisp.ai", "business_team", krispNote],
  ["granola.ai", "consumer_free", granola],
  ["granola.ai", "business_team", { ...dpa("https://docs.granola.ai/help-center/policies/data-processing-addendum", GRANOLA_DPA), ...granola }],
  ["fathom.video", "consumer_free", fathom],
  ["fathom.video", "paid_personal", fathom],
  ["fathom.video", "business_team", fathom],
  ["tldv.io", "consumer_free", { ...note("Recordings and transcripts are kept for 3 months", TLDV_KEEP), ...eu("yes", TLDV_EU) }],
  ["tldv.io", "paid_personal", { ...note("Recordings and transcripts are kept until you delete your account", TLDV_KEEP), ...eu("yes", TLDV_EU) }],
  ["tldv.io", "business_team", { ...note("Recordings and transcripts are kept until you delete your account. Enterprise can set its own period", TLDV_KEEP, TLDV_CUSTOM), ...eu("yes", TLDV_EU) }],
  ["webflow.com", "consumer_free", webflow],
  ["webflow.com", "business_team", webflow],
  ["framer.com", "consumer_free", framer],
  ["framer.com", "paid_personal", framer],
  ["n8n.io", "paid_personal", { ...dpa("https://n8n.io/legal/data-processing-agreement/", N8N_TERMS, N8N_DPA), ...n8n }],
  ["n8n.io", "business_team", { ...dpaUrl("https://n8n.io/legal/data-processing-agreement/", N8N_DPA), ...n8n }],
  ["raycast.com", "consumer_free", { ...dpa("https://www.raycast.com/dpa", RAYCAST_DPA), ...raycast }],
  ["raycast.com", "paid_personal", { ...dpa("https://www.raycast.com/dpa", RAYCAST_DPA), ...raycast }],
  ["raycast.com", "business_team", raycast],
  ["box.com", "business_team", eu("enterprise_only", BOX_STORES, BOX_EU, BOX_PLANS)],
];
