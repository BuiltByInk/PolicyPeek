// Copy for the /for/<slug>/ pages: who each page is for, the workflow, the limits
// and the FAQ. Plain data with no JSON imports, so the tests can import it as is.
//
// Rules for this file:
// - Never state a fact about a vendor here. Verdicts, plan checks, DPA and retention
//   values come from the catalog at build time (src/pages/for/_vertical.ts).
// - Only describe features that have shipped, in the words /pricing/ and /stack/ use.
// - Say what a check does not cover. No legal conclusions, and no named laws.
import { MAX_PER_RUN } from "../methodology.ts";

export interface VerticalLink {
  href: string;
  label: string;
}
export interface VerticalStep {
  title: string;
  text: string;
  /** A command to show under the text. */
  code?: "scan" | "sign";
  links: VerticalLink[];
}
export interface Vertical {
  slug: string;
  /** Footer and cross-link label. */
  short: string;
  h1: string;
  /** Meta description, 160 characters at most. */
  description: string;
  eyebrow: string;
  lead: string;
  problem: { title: string; text: string };
  steps: VerticalStep[];
  toolsTitle: string;
  toolsIntro: string;
  /** Catalog domains, 6 to 8. The build fails if one is missing. */
  tools: string[];
  /** Show what the catalog's cards say about BAAs. */
  baa?: boolean;
  limits: string[];
  faqs: { q: string; a: string }[];
}

/** planLimits() in backend/src/customerAuth.ts. tests/vertical-pages.test.mjs fails if they differ. */
export const LIMITS = { starterTools: 25, proTools: 75, proWatchlists: 25 };

export const AUP: VerticalLink = { href: "/stack/#aup", label: "Generate an AI policy" };
const PRICING: VerticalLink = { href: "/pricing/", label: "See Starter and Pro" };
const STACK: VerticalLink = { href: "/stack/", label: "Open the stack checker" };

const ALERTS = `Starter and Pro send an alert by email, Slack, Microsoft Teams, Discord or webhook when a tool's published verdict changes. Alerts go out once a day. We recheck up to ${MAX_PER_RUN} catalog tools a day, longest overdue first, so an alert follows our next check, not the minute a vendor edits its policy.`;
const AUP_STEP = "The free policy generator sorts your tools into approved, approved once training is switched off, restricted, or pending review. A plan we haven't checked is always pending. It runs in your browser, and what you type is not uploaded.";
const NOT_LEGAL = "PolicyPeek reports what vendors publish. It is not legal advice, and a verdict is not a legal finding.";
const SIGNATURE = "The signature shows that PolicyPeek issued the record and that nobody has changed it since. It does not certify that a vendor, or your company, complies with the law.";
const GAPS = "DPA and data-retention details are missing for many vendors. We show each gap as \"Not on file\", so you know what to ask the vendor.";

export const VERTICALS: Vertical[] = [
  {
    slug: "startups",
    short: "Startups",
    h1: "AI Vendor Privacy for B2B Startups",
    description: "Answer the AI questions in enterprise security reviews: scan your repo for AI vendors, check their training terms by plan, and export sourced evidence.",
    eyebrow: "For CTOs & founding engineers",
    lead: "An enterprise buyer asks which AI vendors you use and whether they train on customer data. Get a sourced answer from your own repo, then keep it true in CI.",
    problem: {
      title: "The answer depends on your plan",
      text: "A security questionnaire can ask about every AI subprocessor you use. A vendor's API terms can differ from its free app. PolicyPeek reads the published policy for each plan we check and links the source.",
    },
    steps: [
      { title: "Scan the repo", text: "Finds the AI vendors in your packages, config files and API hosts. Source code and secret values stay on your machine. No account needed.", code: "scan", links: [{ href: "/developers/#cli", label: "Command line docs" }] },
      { title: "Check new vendors in CI", text: "The GitHub Action marks AI vendors a pull request adds, comments with the evidence, and fails the build when one breaks the policy you set.", links: [{ href: "/developers/#action", label: "Set up the GitHub Action" }] },
      { title: "Answer the questionnaire", text: "On the stack checker, pick the plan you're on and download a questionnaire CSV or an unsigned Trust Report. Both are free.", links: [STACK] },
      { title: "Attach a signed AI-PBOM", text: "With Pro, PolicyPeek signs the list of AI vendors in your project. Your buyer can check it on our site without an account.", code: "sign", links: [PRICING] },
    ],
    toolsTitle: "AI tools to check for a startup stack",
    toolsIntro: "Model APIs, coding tools and infrastructure from our catalog.",
    tools: ["openai.com", "claude.com", "github.com", "cursor.com", "groq.com", "supabase.com", "langchain.com", "replit.com"],
    limits: [SIGNATURE, GAPS, NOT_LEGAL],
    faqs: [
      { q: "What is an AI-PBOM?", a: "A JSON list of the AI vendors in a project, with each vendor's verdict and sources. You can export an unsigned one free on the stack checker. Signed ones are part of Pro." },
      { q: "Does the scan upload our source code?", a: "No. Source code and secret values stay on your machine. The command line tool sends only the vendors' domain names, or nothing with --offline." },
      { q: "What if a vendor's API plan hasn't been checked?", a: "The result says so. We never present a consumer verdict as if it were a finding about your API or business plan." },
    ],
  },
  {
    slug: "agencies",
    short: "Agencies",
    h1: "AI Privacy Governance for Dev Agencies & Consultancies",
    description: "Hand clients a signed, tamper-evident record of the AI vendors in their project, and keep a separate watchlist for each client with PolicyPeek Pro.",
    eyebrow: "For dev agencies & consultancies",
    lead: "Clients want to know which AI vendors are in the product you built for them. Hand over a signed, dated record at delivery, and watch each client's stack afterwards.",
    problem: {
      title: "The client answers for the AI you chose",
      text: "You choose the AI SDKs, but the client answers for them later. A dated record of the vendors, what each one's published policy says and where it says it gives both sides the same facts.",
    },
    steps: [
      { title: "Scan the client's repo", text: "Lists the AI vendors in the project, with verdicts from their published policies. Source code and secret values stay on your machine.", code: "scan", links: [{ href: "/developers/#cli", label: "Command line docs" }] },
      { title: "Sign the record at delivery", text: "With Pro, export a signed AI-PBOM for the project. If anyone edits the file afterwards, the signature check fails.", code: "sign", links: [PRICING] },
      { title: "Let the client check it", text: "The client drops the file on the stack checker to verify the signature and open the Verified Trust Report. They don't need an account.", links: [{ href: "/stack/#scan", label: "See a sample signed AI-PBOM" }] },
      { title: "Keep one watchlist per client", text: `Pro covers up to ${LIMITS.proWatchlists} watchlists and ${LIMITS.proTools} monitored tools in total, with a CSV export for each client. ${ALERTS}`, links: [{ href: "/pricing/", label: "See Pro / Agency" }] },
    ],
    toolsTitle: "AI tools to check before handover",
    toolsIntro: "Assistants, app builders and design tools from our catalog.",
    tools: ["openai.com", "claude.com", "lovable.dev", "v0.app", "figma.com", "webflow.com", "jetbrains.com", "notion.com"],
    limits: [SIGNATURE, "A signature makes changes detectable. It can't stop someone from editing or deleting a copy of the file.", GAPS, NOT_LEGAL],
    faqs: [
      { q: "How many clients does Pro cover?", a: `Up to ${LIMITS.proWatchlists} watchlists, one per client or team, and up to ${LIMITS.proTools} monitored tools across all of them.` },
      { q: "Can a client verify the record without paying?", a: "Yes. Anyone can check a signed AI-PBOM on the stack checker, free and without an account." },
      { q: "Can we give each client an AI policy too?", a: "Yes. The policy generator drafts an acceptable use policy from a client's stack, as Markdown or a page to print. Have the client's counsel review it before they adopt it." },
    ],
  },
  {
    slug: "fintech",
    short: "FinTech",
    h1: "AI Vendor Privacy for FinTech & Regulated Finance Teams",
    description: "Check AI vendors plan by plan: training terms, DPA and zero-retention facts with sources, a staff AI policy, and Teams or Slack alerts on verdict changes.",
    eyebrow: "For risk, security & vendor management",
    lead: "Vendor review needs the terms for the plan you buy, not the free app. Compare training, DPA and zero-retention facts by plan, each with its source.",
    problem: {
      title: "One vendor, several sets of terms",
      text: "The same AI vendor can treat free, business and API data differently. A single yes or no hides that. We show each plan separately, and say \"Not checked separately\" when we haven't read that plan's terms.",
    },
    steps: [
      { title: "Check each plan", text: "Add your vendors to the stack checker and choose consumer, business or API terms. The verdicts change to match the plan.", links: [STACK] },
      { title: "Export what's on file", text: "The questionnaire CSV lists each tool's training, opt-out and DPA answers for that plan, with sources. Gaps are marked, not guessed.", links: [{ href: "/stack/#share-h", label: "See the free exports" }] },
      { title: "Set rules for staff", text: AUP_STEP, links: [AUP] },
      { title: "Hear about verdict changes", text: ALERTS, links: [PRICING] },
    ],
    toolsTitle: "AI tools to check for finance teams",
    toolsIntro: "Model providers, data platforms, support and spend tools from our catalog.",
    tools: ["openai.com", "claude.com", "cohere.com", "databricks.com", "snowflake.com", "intercom.com", "brex.com", "ramp.com"],
    limits: [GAPS, "Alerts follow the verdict on a tool's catalog card. They don't cover every edit to a policy, or a private contract you have signed.", "We don't assess a vendor's security controls, financial resilience or regulatory status.", NOT_LEGAL],
    faqs: [
      { q: "What does \"zero retention\" mean in the table?", a: "The vendor publishes an option where it doesn't keep your data after processing. It can depend on the product, your plan or a setting, so we quote the vendor's own words under the table. Confirm that it applies to your account and contract." },
      { q: "How often are vendors rechecked?", a: `We recheck up to ${MAX_PER_RUN} catalog tools a day, longest overdue first. Every card shows the date we last checked it.` },
      { q: "Can we keep our own signed DPAs with the record?", a: "On Pro you can save private DPA links in your watchlist. They are never published, and we don't monitor them." },
    ],
  },
  {
    slug: "legal",
    short: "Legal",
    h1: "AI Tool Privacy for Law Firms & LegalTech Teams",
    description: "See whether legal and workplace AI tools train on your data, which need an opt-out, and what their policies say, before client material goes in.",
    eyebrow: "For law firms, legal ops & LegalTech",
    lead: "Before client material goes into an AI tool, check what its published policy says about training. See which tools don't train, which need an opt-out, and the source for each.",
    problem: {
      title: "Client confidentiality starts with the default setting",
      text: "Some tools don't train on your data. Others do until someone finds the opt-out and switches it on. Those are different risks, so we never give them the same badge.",
    },
    steps: [
      { title: "Check legal and workplace tools together", text: "Client material reaches note-takers, writing assistants and e-signature tools as well as legal AI. Add them all to one stack.", links: [STACK] },
      { title: "Switch training off where you can", text: "For a tool that trains by default with an opt-out, its card shows how to opt out where the vendor says. Check that the setting covers your whole workspace.", links: [{ href: "/tools/?v=opt-out", label: "Tools with an opt-out" }] },
      { title: "Give staff a clear list", text: AUP_STEP, links: [AUP] },
      { title: "Keep watching", text: ALERTS, links: [PRICING] },
    ],
    toolsTitle: "Legal and workplace AI tools to check",
    toolsIntro: "Legal AI, contract, meeting and writing tools from our catalog.",
    tools: ["harvey.ai", "spellbook.com", "hebbia.com", "ironcladapp.com", "docusign.com", "zoom.com", "otter.ai", "grammarly.com"],
    limits: ["We check published training terms. We don't assess privilege, professional conduct rules or your client agreements.", "An opt-out only helps once it is switched on. We can't see your account settings.", GAPS, NOT_LEGAL],
    faqs: [
      { q: "Does \"Doesn't train on your data\" mean a tool is safe for client files?", a: "No. It means the published policy says your data isn't used to train AI models, or only if you opt in. Storage, staff access, subprocessors and your client agreements still need their own review." },
      { q: "Why does a tool with an opt-out get its own badge?", a: "Because training is on until someone switches it off. That is weaker than a tool that doesn't train by default, so the two never share a badge." },
      { q: "Is the generated AI policy ready to adopt?", a: "Treat it as a draft. It is an operational template built from the facts in our catalog, and should be reviewed by counsel before you adopt it." },
    ],
  },
  {
    slug: "healthcare",
    short: "Healthcare",
    h1: "AI Vendor Privacy for HealthTech & Clinical Teams",
    description: "Compare AI vendors on training defaults, opt-outs and DPA facts, see what our catalog does and doesn't say about BAAs, and draft a staff AI policy.",
    eyebrow: "For HealthTech, clinical ops & privacy leads",
    lead: "Separate the AI tools that don't train on your data from the ones that need an opt-out. Then take the questions we can't answer, such as a business associate agreement (BAA), to the vendor.",
    problem: {
      title: "A training verdict is a first filter, not clearance",
      text: "PolicyPeek tells you what a vendor's published policy says about training, plan by plan. It does not tell you that a tool may be used with patient data. Settle that with the vendor and your privacy team first.",
    },
    steps: [
      { title: "Sort by training default", text: "Add your tools to the stack checker. It counts the ones that don't train by default, the ones with an opt-out, and the ones that are unclear.", links: [STACK] },
      { title: "Take the gaps to the vendor", text: "Download the questionnaire CSV and use every \"Not on file\" as a question. Add your own line for a business associate agreement (BAA): we don't track BAAs as a separate field.", links: [{ href: "/stack/#share-h", label: "See the free exports" }] },
      { title: "Tell staff what's allowed", text: `${AUP_STEP} "Approved" there refers to training terms only, so review the list for patient data before you publish it.`, links: [AUP] },
      { title: "Monitor the stack", text: ALERTS, links: [PRICING] },
    ],
    toolsTitle: "AI tools to check for health teams",
    toolsIntro: "Speech, meeting, support and model providers from our catalog. Being listed here does not mean a tool is suitable for patient data.",
    tools: ["assemblyai.com", "deepgram.com", "rev.com", "zoom.com", "intercom.com", "openai.com", "claude.com", "groq.com"],
    baa: true,
    limits: ["We don't check whether a vendor will sign a BAA, or whether a tool may be used with patient data. A DPA is not a BAA.", "An opt-out only helps once it is switched on. We can't see your account settings.", GAPS, NOT_LEGAL],
    faqs: [
      { q: "Does PolicyPeek tell me which vendors offer a BAA?", a: "No. We don't track BAAs as a separate field. Where a vendor's published training terms mention one, the card may quote it. Ask the vendor directly, and get the answer in writing." },
      { q: "Is a DPA the same as a BAA?", a: "No. They are different agreements. A \"Yes\" under DPA in our table says nothing about a BAA." },
      { q: "Is a zero-training tool safe for patient data?", a: "Not on that basis alone. The verdict covers model training only. Retention, access, subprocessors and contracts need their own review." },
    ],
  },
];
