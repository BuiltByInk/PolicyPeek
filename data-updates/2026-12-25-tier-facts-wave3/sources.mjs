/**
 * Single source of truth for the wave 3 `tool_tier_facts` package.
 *
 * Same rules as wave 2 (../2026-12-24-tier-facts-wave2/sources.mjs), plus one:
 * - A `consumer_free` row must evaluate to the published verdict, because it replaces
 *   that verdict in the default view. generate.mjs refuses any other row. Conflicts are
 *   logged in research/2026-12-25-tier-facts-wave3.md instead.
 *
 * STATUS is "approved": Elliot ran this package on the live D1 on 25 December 2026.
 */
export const STATUS = "approved";
export const PACKAGE_ID = "tier-facts-2026-12-25-wave3";

/** The real read date (UTC). The package is named for 25 December, when it was requested. */
export const CHECKED = "2026-12-24";
const page = (name) => `data-updates/2026-12-25-tier-facts-wave3/evidence/${name}.txt`;
const claim = (value, quote, name) => ({ value, quote, file: page(name) });
const noTraining = (quote, name) => ({
  trains_by_default: claim("no", quote, name),
  opt_out_available: claim("not_applicable", quote, name),
});
const optOut = (trainQuote, optOutQuote, method, name, optOutName = name) => ({
  trains_by_default: claim("yes", trainQuote, name),
  opt_out_available: claim("yes", optOutQuote, optOutName),
  opt_out_method: claim(method, optOutQuote, optOutName),
});
const trains = (quote, name) => ({ trains_by_default: claim("yes", quote, name) });
const dpa = (quote, name, url) => ({
  dpa_available: claim("yes", quote, name),
  ...(url ? { dpa_url: claim(url, quote, name) } : {}),
});
/** One row per tier, all with the same claims. The first claim's page is the row's source. */
const rows = (domain, tiers, claims) =>
  tiers.map((tier) => ({ domain, tier, checked: CHECKED, claims }));

const abacus = noTraining("We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models.", "abacus-privacy");
const apollo = trains("Apollo may use Customer Data (as defined in Apollo’s Terms of Service) and its proprietary data as inputs to train these internal models to provide more accurate and relevant recommendations.", "apollo-ai-policy");
const descript = optOut(
  "This includes use by Descript to train, improve, and develop its models and technologies (unless you have opted out of such use)",
  "You can opt out of having your Projects used to improve the Descript Service by disabling the Share Data with Descript setting",
  "Turn off the Share Data with Descript setting",
  "descript-terms",
  "descript-privacy",
);
const duckai = noTraining("your conversations are not used to train chat models by DuckDuckGo or the underlying model providers", "duckai-privacy-help");
const frase = noTraining("Frase does not use Customer Data obtained through Google APIs or any other platform to develop, improve, or train generalized AI and/or machine learning (ML) models.", "frase-privacy");
const HEYGEN_OUT = "You may opt out of the use for Training Purposes of Your Content uploaded or generated under a Paid Plan by emailing";
const heygen = optOut(
  "by uploading or generating Your Content under a Paid Plan, you grant us a license to access, use, host, cache, store, reproduce, transmit, display, publish, distribute, and modify that content to operate, improve, promote and provide the Services and to develop new services and products, including to develop, train, fine-tune, evaluate, test, improve or otherwise modify HeyGen’s artificial intelligence and machine learning models",
  HEYGEN_OUT,
  "Email HeyGen's privacy address, given in section 3 of its terms",
  "heygen-terms",
);
const ideogram = trains("we may use any of the information described in this section to provide and improve the Services and our products offerings and to maintain our business relationship, as a matter of our legitimate interests, including by enhancing the safety and security of our Services (e.g., troubleshooting, data analysis, testing, system maintenance, reporting), training the models that power our Services", "ideogram-privacy");
const kling = optOut(
  [
    "Without limiting the generality of the foregoing license, Kling AI may process usage data, aggregated data, or Input for its lawful business purposes",
    "create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services",
  ],
  "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai.",
  "Email support@kling.ai to revoke the authorization",
  "kling-user-policy",
);
const LUMA_TRAIN = "create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights, or related technology used by Luma in connection with the Services";
const moises = noTraining("WE DO NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN AI MODELS WITHOUT YOUR PERMISSION.", "moises-terms");
const monday = noTraining("monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so.", "monday-ai-terms");
const pictory = noTraining("Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing.", "pictory-terms");
const pika = trains("we may also use content you submit—including Inputs and Outputs—to improve our artificial intelligence models and related technologies.", "pika-privacy");
const raycast = noTraining("Raycast does not use Inputs to train, tune or customise its models.", "raycast-terms");
const rev = trains("If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models.", "rev-terms");
const semrush = noTraining("Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input.", "semrush-ai-terms");
const STABILITY_TRAIN = "we may use Content to improve and develop our Services (but you can opt-out to prevent us from using your Inputs and Outputs to train our models";
const stability = optOut(
  STABILITY_TRAIN,
  "If we use your information for training our models, you can opt-out from your Account Settings.",
  "Opt out in Account Settings",
  "stability-terms",
  "stability-privacy",
);
const synthesia = noTraining("Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers", "synthesia-ai-governance");
const teal = noTraining("We do not use your resume content, cover letters, or other career content to train AI models.", "teal-terms");
const tldv = noTraining("Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models", "tldv-privacy");
const veedPaid = noTraining([
  "Where you use our Applications under a ‘Free’ subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications).",
  "This does not apply if you have a paid-for subscription (e.g., ‘Basic’, ‘Pro’ or ‘Business’); nor does it apply to our enterprise customers nor any of the content they provide us.",
], "veed-terms");
const venice = noTraining("Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (“Third-Party LLM Providers”) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models.", "venice-terms");

/** { domain, tier, checked, claims } */
export const TIER_FACTS = [
  ...rows("abacus.ai", ["paid_personal", "api_sdk"], abacus),
  ...rows("ahrefs.com", ["consumer_free", "paid_personal"], trains("You agree that we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models and support and develop AI Tools.", "ahrefs-terms")),
  ...rows("apollo.io", ["consumer_free"], apollo),
  ...rows("apollo.io", ["business_team"], { ...apollo, ...dpa("The Apollo DPA is hereby incorporated by reference into these Terms", "apollo-terms", "https://www.apollo.io/dpa") }),
  ...rows("base44.com", ["consumer_free", "paid_personal"], trains([
    "Customer hereby grants the Company and Third-Party Service Providers involved in the provision of the Platform or any part of it, an irrevocable, non-exclusive, worldwide, royalty-free, perpetual, fully paid, sub-licensable right and license",
    "train Company software tools (e.g. artificial intelligence and machine learning models)",
  ], "base44-terms")),
  ...rows("descript.com", ["paid_personal", "business_team"], descript),
  ...rows("duckduckgo.com", ["consumer_free", "paid_personal"], duckai),
  ...rows("frase.io", ["paid_personal"], frase),
  ...rows("frase.io", ["business_team"], { ...frase, ...dpa("This DPA applies whenever Frase processes Customer Personal Data on behalf of Customer", "frase-dpa", "https://www.frase.io/company/dpa") }),
  ...rows("freshdesk.com", ["business_team"], {
    ...optOut(
      "Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks for purposes of: (i) providing the Services and performing obligations under the Agreement; (ii) de-identification in order to train Custom Models; (iii) de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.",
      "Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.",
      "Email support@freshworks.com to opt out of all AI Training",
      "freshworks-supplemental-terms",
    ),
    ...dpa("The parties will comply with the terms of the DPA, which is incorporated into this Agreement by this reference", "freshworks-terms", "https://www.freshworks.com/data-processing-addendum/"),
  }),
  ...rows("harvey.ai", ["business_team"], {
    ...noTraining("Harvey will not train any AI models using Your Content or Customer Data.", "harvey-platform-agreement"),
    ...dpa("Harvey will at all times abide by the Terms as well as the Data Processing Addendum with respect to the handling and processing of Your Customer Data and Content.", "harvey-platform-agreement", "https://www.harvey.ai/legal/data-processing-addendum"),
  }),
  ...rows("heygen.com", ["paid_personal"], heygen),
  ...rows("heygen.com", ["business_team"], { ...heygen, ...dpa("where you agree to these terms on behalf of an entity, you agree that our Data Processing Addendum governs our processing of any personal data contained within any content you input to our Services", "heygen-terms", "https://www.heygen.com/data-processing-addendum") }),
  ...rows("ideogram.ai", ["consumer_free", "paid_personal"], ideogram),
  ...rows("ideogram.ai", ["api_sdk"], noTraining("the Company agrees that it shall not use any User Input or User Output to train the Ideogram AI Model, except if any such User Input or User Output is flagged as violating the Company’s Usage Policies", "ideogram-api-terms")),
  ...rows("invideo.io", ["paid_personal"], optOut(
    "We and our Affiliates may use your User Data (as defined in our Terms of Service) to research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models",
    ["If you are in the European Economic Area or the United Kingdom, we use your User Data for these purposes only if you have turned on model training in your privacy settings.", "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account."],
    "Turn off model training in privacy settings. Already off by default in the EEA and UK",
    "invideo-privacy",
  )),
  ...rows("invideo.io", ["business_team"], noTraining("We do not use User Data from Business or Enterprise plans for these purposes unless the workspace owner has consented.", "invideo-privacy")),
  ...rows("jasper.ai", ["paid_personal"], optOut(
    "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper’s artificial intelligence models.",
    ["If you are located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving the artificial intelligence models.", "To exercise this right, submit a request by contacting legal@jasper.ai."],
    "EU and UK users only: email legal@jasper.ai to object. No opt-out is described for other regions",
    "jasper-terms",
  )),
  ...rows("kagi.com", ["paid_personal"], noTraining("When you use the Assistant by Kagi, your data is never used to train AI models (not by us or by the LLM providers)", "kagi-assistant")),
  ...rows("kling.ai", ["consumer_free", "paid_personal"], kling),
  ...rows("lumalabs.ai", ["consumer_free"], trains(["During Paid Use.", LUMA_TRAIN, "During Free Use. The license granted above is expanded"], "luma-terms")),
  ...rows("lumalabs.ai", ["paid_personal"], trains(["During Paid Use.", LUMA_TRAIN], "luma-terms")),
  ...rows("moises.ai", ["consumer_free", "paid_personal"], moises),
  ...rows("monday.com", ["consumer_free"], monday),
  ...rows("monday.com", ["business_team"], { ...monday, ...dpa("is incorporated by reference into monday.com’s Terms of Service", "monday-dpa", "https://monday.com/l/privacy/dpa/") }),
  ...rows("photoroom.com", ["paid_personal"], optOut(
    "By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom’s products and services.",
    "You can opt-out of this at any time by changing the settings on your account in the app under Data Control.",
    "Change the setting under Data Control in the app",
    "photoroom-terms",
  )),
  ...rows("photoroom.com", ["api_sdk"], noTraining("For clarity, our model improvement does not apply to the images processed through our Application Programming Interface (API).", "photoroom-privacy")),
  ...rows("pictory.ai", ["paid_personal", "business_team"], pictory),
  ...rows("pika.art", ["consumer_free", "paid_personal"], pika),
  ...rows("pika.art", ["api_sdk"], trains("personal information that you include in Inputs through the API platform will generally be used to improve and train artificial intelligence models.", "pika-privacy")),
  ...rows("raycast.com", ["consumer_free", "paid_personal"], raycast),
  ...rows("raycast.com", ["business_team"], { ...raycast, ...dpa("This Addendum applies where Raycast Processes Customer Personal Data", "raycast-dpa", "https://www.raycast.com/dpa") }),
  ...rows("rev.com", ["paid_personal"], rev),
  ...rows("rev.com", ["business_team"], { ...rev, ...dpa("the parties agree to comply with the terms of the Data Processing Addendum, the terms of which are incorporated into this Agreement", "rev-terms", "https://www.rev.com/legal/data-processing-addendum") }),
  ...rows("semrush.com", ["consumer_free", "paid_personal", "business_team"], semrush),
  ...rows("stability.ai", ["api_sdk"], { ...stability, trains_by_default: claim("yes", ["Stability’s Application Programming Interface (“API”)", STABILITY_TRAIN], "stability-terms") }),
  ...rows("synthesia.io", ["paid_personal", "business_team"], synthesia),
  ...rows("tealhq.com", ["consumer_free", "paid_personal"], teal),
  ...rows("tldv.io", ["consumer_free", "paid_personal"], tldv),
  ...rows("tldv.io", ["business_team"], { ...tldv, ...dpa("Our SOC 2 report and DPA are available in the Trust Center", "tldv-security") }),
  ...rows("veed.io", ["consumer_free"], {
    ...trains([
      "personal data included in content submitted or uploaded to our Applications by users under a ‘Free’ subscription",
      "This processing activity includes training and developing any relevant artificial intelligence models",
    ], "veed-privacy"),
    opt_out_available: claim("no", "if you do object and opt-out of the Development and Improvement Processing during the term of your ‘Free’ subscription, please note that you cannot continue to use our Applications under that ‘Free’ tier, and must either delete your account or upgrade to a paid-for subscription.", "veed-privacy"),
  }),
  ...rows("veed.io", ["paid_personal", "business_team"], veedPaid),
  ...rows("venice.ai", ["consumer_free", "paid_personal", "api_sdk"], venice),
  ...rows("wordtune.com", ["business_team"], trains("Unless stated otherwise in the Subscription Plan, Wordtune may use the Input and Output on an anonymized basis to train its algorithms and improve the Service quality.", "wordtune-business-terms")),
  ...rows("writesonic.com", ["business_team"], {
    ...noTraining("Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model offered by Writesonic or by any Model Provider, except where Customer has expressly opted into a separate training, feedback, or improvement program.", "writesonic-terms"),
    ...dpa("Writesonic will process such personal data in accordance with the Data Processing Agreement", "writesonic-terms", "https://writesonic.com/legal/dpa"),
  }),
];

export { NOTES, OMITTED } from "./notes.mjs";
