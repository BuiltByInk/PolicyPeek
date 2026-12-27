/**
 * What each vendor's own pages say, read live on 27 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To add a vendor: add it to TOOLS, take it out of NOT_READ, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * shared: the domain hosts several products with different AI terms, so no single verdict fits.
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });

const MU_USE = q("https://murf.ai/legal/terms-of-service", "We will use Your Information only for providing the Services");
const MU_ENT = q("https://murf.ai/ethical-ai", "do not use it for training our AI models in any way for our Enterprise customers.");
const MU_API = q("https://murf.ai/api/docs/enterprise", "No-training covenant: your text or audio never feeds Murf model training.");

const SP_PRIVACY = "https://speechify.com/privacy/";
const SP_VENDORS = q(SP_PRIVACY, "Each may use your data only to provide its service to Speechify, and none may use it to train its AI models.");
const SP_IMPROVE = q(SP_PRIVACY, "improve the features, algorithms, and usability of our Site, Software, and/or Services.");
const SP_TERMS = q("https://speechify.com/terms/", "We may use User Material for our internal business purposes");

const DI_NO = q("https://www.d-id.com/ai-avatars/", "D-ID does not train models on customer content.");
const DI_DPA = q("https://www.d-id.com/ai-avatars/", "compliant and a Data Processing Agreement is available.");
const DI_STORE = q("https://www.d-id.com/privacy-policy/", "the Applicative Data is not accessed for any purpose, including not accessed for model training.");
const DI_US = q("https://www.d-id.com/privacy-policy/", "AWS with servers located in Oregon, USA (with respect to the Software and Applicative Data).");

const KA_FAQ = "https://www.kapwing.com/help/security-and-data-privacy-faq/";
const KA_NO = q(KA_FAQ, "Kapwing does not train AI models on customer content or customer personal data.");
const KA_ENT = q(KA_FAQ, "For Kapwing for Enterprise customers, we ensure that all data subprocessors also do not use data for training.");
const KA_DPA = q(KA_FAQ, "Data Processing Agreement: Available for Enterprise customers");
const KA_VOICE = q("https://www.kapwing.com/policies/privacy", "This recorded data is also stored for research and development purposes, including the analysis, maintenance, and enhancement of our tools.");

const OP_HELP = "https://help.opus.pro/docs/article/opusclip-data-training";
const OP_TRAIN = q(OP_HELP, "For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services.");
const OP_STRIP = q(OP_HELP, "any data used for training is carefully selected and stripped of personally identifiable information.");
const OP_ENT = q(OP_HELP, "For enterprise customers, we do not use your data to train AI models.");
const OP_POLICY = q("https://www.opus.pro/privacy-policy", "Purpose: Provide editing & sharing features, improve product and services");

const SM_AI = q("https://www.submagic.co/privacy", "which processes it only to provide that feature.");
const SM_LICENCE = q("https://www.submagic.co/terms-of-use", "you grant TURBO STUDIO a worldwide, non-exclusive license to use, modify, reproduce, and distribute such Content on and through the Platform.");
const SM_OUTPUT = q("https://www.submagic.co/terms-of-use", "The Customer assumes full responsibility for the use of AI-generated results.");

const HE_TRAIN = q("https://www.hedra.com/privacy", "We may use this aggregated, de-identified and/or anonymized data and share it with third parties for our lawful business purposes, including to analyze and improve the Service and promote our business and to train our AI models and for other machine learning purposes.");
const HE_API = q("https://www.hedra.com/api-terms", "improving and training any algorithmic models underpinning the Solution");

const MM_API = q("https://platform.minimax.io/protocol/privacy-policy", "we do not use your input personal data to infer characteristics about an individual, nor use personal data for training to profile or target consumers.");
const MM_MINE = q("https://platform.minimax.io/protocol/privacy-policy", "we have the right to mine, analyze and utilize the database commercially.");
const MM_AUDIO = q("https://www.minimax.io/audio/doc/privacy-policy.html", "This policy describes the types of information we may collect from you or that you may provide when you visit our websites and software applications");

const HA_LICENCE = q("https://hailuoai.video/doc/terms-of-service.html", "a royalty-free, perpetual, irrevocable, worldwide, non-exclusive right (including any moral rights) and license to use");
const HA_AI = q("https://hailuoai.video/doc/terms-of-service.html", "Because User Generated Content is generated automatically using generative artificial intelligence");
const HA_FACE = q("https://hailuoai.video/doc/privacy-policy.html", "both the uploaded photos and all derived facial data are permanently deleted from our systems.");

const CI_MODELS = q("https://civitai.com/content/tos", "upload, share, and discover custom machine learning models (“Models”) that have been trained on distinct datasets");
const CI_LICENCE = q("https://civitai.com/content/tos", "create derivative works as authorized in these Terms");
const CI_DEVELOP = q("https://civitai.com/content/privacy", "To understand and analyze how you use our Services and develop new products, services, features, and functionality;");

const MG_PRIVACY = "https://www.magnific.com/legal/privacy";
const MG_NAME = q("https://www.magnific.com/", "Freepik is now Magnific");
const MG_HOME = q("https://www.magnific.com/", "We never train on your data.");
const MG_AI = q(MG_PRIVACY, "Under no circumstances will we use your images or voices, or those of third parties that you upload to our platform, to train or improve our artificial intelligence models or those of third-party providers.");
const MG_STOCK = q(MG_PRIVACY, "Your image and/or voice may be used for the purposes of development, training, testing or improvement of software, algorithms and machine learning and artificial intelligence models");

const GA_HELP = "https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features";
const GA_TRAIN = q(GA_HELP, "Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models.");
const GA_ORG = q(GA_HELP, "Organizations (Enterprise, Business and Teams): always off.");
const GA_OUT = q(GA_HELP, "You can opt-out any time.");
const GA_WHERE = q(GA_HELP, "select Settings, then open the Data control tab.");
const GA_FORWARD = q(GA_HELP, "Opting out applies going forward.");
const GA_TEAM = q("https://gamma.app/terms", "If you are on a Team or Business plan, we do not train on Your Content.");
const GA_DPA = q("https://gamma.app/terms", "the parties shall comply with their obligations under the Data Processing Addendum located at");
const GA_HOW = "Settings > Data control > turn off AI training";
const gamma = { ...yes(GA_TRAIN), opt_out_available: claim("yes", GA_OUT), opt_out_method: claim(GA_HOW, GA_OUT, GA_WHERE), opt_out_url: claim(GA_HELP, GA_OUT, GA_WHERE) };

const BE_SECURITY = "https://www.beautiful.ai/security";
const BE_NO = q("https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI", "Anything you input into Beautiful.ai is never used to train the AI models.");
const BE_PUBLIC = q(BE_SECURITY, "Data processed by our AI models will not be used to train public LLM models.");
const BE_30 = q(BE_SECURITY, "Data will be retained for a maximum of 30 days to mitigate against abuse.");
const BE_DPA = q(BE_SECURITY, "Data Processing Agreement (DPA)");
const beautiful = { ...no(BE_NO), retention_days: claim(30, BE_30), retention_note: claim("AI providers may keep requests this long to check for abuse", BE_30) };

const QB_HELP = "https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data";
const QB_TRAIN = q(QB_HELP, "Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you.");
const QB_OUT = q(QB_HELP, "For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).");
const QB_TEAM = q(QB_HELP, "We do not train on any text inputs from Team Plan users.");
const QB_LATER = q("https://help.quillbot.com/hc/en-us/articles/35449639832983-About-the-November-8-2025-Privacy-Policy-Update", "offer you the same controls for storage and training as we do on the extension.");
const QB_HOW = "Browser extension only: Extension Settings > Data and Privacy > turn off training (needs an account)";
const quillbot = { ...yes(QB_TRAIN), opt_out_available: claim("yes", QB_OUT), opt_out_method: claim(QB_HOW, QB_OUT), opt_out_url: claim(QB_HELP, QB_OUT) };

const LT_TERMS = q("https://languagetool.org/legal/terms", "We do not use any of your User Content to train our artificial intelligence models.");
const LT_USERS = q("https://languagetool.org/legal/privacy", "Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.");
const LT_DEFAULT = q("https://languagetool.org/legal/privacy", "This is a default setting in LanguageTool that does not require an opt-out or any action by the user.");

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "murf.ai", name: "Murf AI",
    trains: null, optOut: null, gdpr: true,
    quotes: [MU_USE, MU_ENT, MU_API],
    summary: `Policy unclear outside Enterprise. Of your data, Murf says they "${MU_ENT.quote}" It doesn't say the same for other plans. Its terms say: "${MU_USE.quote}", while its privacy policy also mentions improving its products. Neither says whether that includes AI training. No opt-out is described.`,
    tiers: { business_team: no(MU_ENT, MU_API) },
  }),
  vendor({
    domain: "speechify.com", name: "Speechify",
    trains: null, optOut: null, gdpr: true,
    quotes: [SP_VENDORS, SP_IMPROVE, SP_TERMS],
    summary: `Policy unclear: Speechify rules out training by its AI providers, but not by itself. Of the providers it says: "${SP_VENDORS.quote}" Of its own use, it says it may use data to "${SP_IMPROVE.quote}" It doesn't say whether that includes training on your documents or voice. No opt-out is described.`,
  }),
  vendor({
    domain: "d-id.com", name: "D-ID",
    trains: false, optOut: false, gdpr: true,
    quotes: [DI_NO, DI_STORE, DI_DPA, DI_US],
    facts: { trains_by_default: claim("no", DI_NO, DI_STORE) },
    summary: `D-ID says: "${DI_NO.quote}" Its privacy policy (September 2024) adds that while stored, "${DI_STORE.quote}" Your content is held in the United States.`,
    tiers: { business_team: { ...no(DI_NO), dpa_available: claim("yes", DI_DPA), eu_data_residency: claim("no", DI_US) } },
  }),
  vendor({
    domain: "kapwing.com", name: "Kapwing",
    trains: false, optOut: false, gdpr: true,
    quotes: [KA_NO, KA_ENT, KA_DPA, KA_VOICE],
    facts: { trains_by_default: claim("no", KA_NO) },
    summary: `Kapwing's help center (May 2026) says: "${KA_NO.quote}" It guarantees the same from its AI providers only for Enterprise. If you clone your voice, its privacy policy says: "${KA_VOICE.quote}" Data is held mainly in the United States.`,
    tiers: { consumer_free: no(KA_NO), paid_personal: no(KA_NO), business_team: { ...no(KA_NO), dpa_available: claim("enterprise_only", KA_DPA) } },
  }),
  vendor({
    domain: "opus.pro", name: "OpusClip",
    trains: true, optOut: false, gdpr: true,
    quotes: [OP_TRAIN, OP_STRIP, OP_ENT, OP_POLICY],
    facts: {
      ...yes(OP_TRAIN),
      business_plan_differs: claim("yes", OP_ENT), business_plan_note: claim("Enterprise: no training on customer data", OP_ENT),
    },
    summary: `Rated on individual accounts. OpusClip says: "${OP_TRAIN.quote}" It adds that "${OP_STRIP.quote}" No opt-out is described: anyone wanting more control is told to contact sales. "${OP_ENT.quote}"`,
    tiers: { consumer_free: yes(OP_TRAIN), paid_personal: yes(OP_TRAIN), business_team: no(OP_ENT) },
  }),
  vendor({
    domain: "submagic.co", name: "Submagic",
    trains: null, optOut: null, gdpr: true,
    quotes: [SM_AI, SM_LICENCE, SM_OUTPUT],
    summary: `Policy unclear: neither the privacy notice nor the terms say whether Submagic trains AI on your videos. When a feature uses an outside AI service, your data goes to that service, "${SM_AI.quote}" Its terms say "${SM_LICENCE.quote}" No opt-out from training is described.`,
  }),
  vendor({
    domain: "hedra.com", name: "Hedra",
    trains: true, optOut: false, gdpr: true,
    quotes: [HE_TRAIN, HE_API],
    facts: { ...yes(HE_TRAIN, HE_API) },
    summary: `Hedra's privacy policy (4 September 2026) says: "${HE_TRAIN.quote}" Its API terms allow "${HE_API.quote}" using customer content. No opt-out from training is described.`,
    tiers: { paid_personal: yes(HE_TRAIN), api_sdk: yes(HE_API) },
  }),
  vendor({
    domain: "minimax.io", name: "MiniMax", shared: true,
    trains: null, optOut: null, gdpr: true,
    quotes: [MM_API, MM_MINE, MM_AUDIO],
    summary: `One domain, several products, each with its own policy, so no single rating fits. The API policy says "${MM_API.quote}" It also says "${MM_MINE.quote}" The MiniMax Audio policy doesn't mention training. The MiniMax Agent policy was not read. Check the policy for the product you use.`,
  }),
  vendor({
    domain: "hailuoai.video", name: "Hailuo AI",
    trains: null, optOut: null, gdpr: null,
    quotes: [HA_LICENCE, HA_AI, HA_FACE],
    summary: `Policy unclear: neither the terms nor the privacy policy says whether your uploads or videos train its AI. The terms take "${HA_LICENCE.quote}" what you upload and create. For photos, the privacy policy says "${HA_FACE.quote}" No opt-out is described.`,
  }),
  vendor({
    domain: "civitai.com", name: "Civitai",
    trains: null, optOut: null, gdpr: null,
    quotes: [CI_MODELS, CI_LICENCE, CI_DEVELOP],
    summary: `Policy unclear: Civitai's terms (14 December 2026) and privacy policy don't say whether it trains its own AI on what you post. Its licence lets it "${CI_LICENCE.quote}". Public posts can also be reused by other users through the site, unless you choose another licence. No opt-out from training is described.`,
  }),
  vendor({
    domain: "magnific.ai", name: "Magnific", shared: true,
    trains: null, optOut: null, gdpr: true,
    quotes: [MG_AI, MG_STOCK, MG_NAME, MG_HOME],
    summary: `magnific.ai now opens magnific.com, the new name for Freepik. One policy covers its AI tools and its stock library, with different rules. For AI tools: "${MG_AI.quote}" People shown in stock content are told their image or voice may be used to train AI.`,
  }),
  vendor({
    domain: "freepik.com", name: "Freepik (now Magnific)", shared: true,
    trains: null, optOut: null, gdpr: true,
    quotes: [MG_AI, MG_STOCK, MG_NAME, MG_HOME],
    summary: `Freepik is now Magnific, and one policy covers its AI tools and its stock library, with different rules. For AI tools: "${MG_AI.quote}" People shown in stock content are told their image or voice may be used to train AI.`,
  }),
  vendor({
    domain: "gamma.app", name: "Gamma",
    trains: true, optOut: true, gdpr: null,
    quotes: [GA_TRAIN, GA_OUT, GA_WHERE, GA_FORWARD, GA_ORG, GA_TEAM, GA_DPA],
    facts: {
      ...yes(GA_TRAIN), opt_out_method: claim(GA_HOW, GA_OUT, GA_WHERE), opt_out_url: claim(GA_HELP, GA_OUT, GA_WHERE), opt_out_available_on: claim("free", GA_TRAIN, GA_OUT),
      business_plan_differs: claim("yes", GA_ORG, GA_TEAM), business_plan_note: claim("Team, Business and Enterprise: never used for training", GA_ORG, GA_TEAM),
    },
    summary: `Rated on individual plans. Gamma's help center says: "${GA_TRAIN.quote}" "${GA_OUT.quote}" Use Settings, then Data control. "${GA_FORWARD.quote}" "${GA_ORG.quote}"`,
    tiers: { consumer_free: gamma, paid_personal: gamma, business_team: { ...no(GA_ORG, GA_TEAM), dpa_available: claim("yes", GA_DPA), dpa_url: claim("https://gamma.app/dpa", GA_DPA) } },
  }),
  vendor({
    domain: "beautiful.ai", name: "Beautiful.ai",
    trains: false, optOut: false, gdpr: true,
    quotes: [BE_NO, BE_PUBLIC, BE_30, BE_DPA],
    facts: { trains_by_default: claim("no", BE_NO) },
    summary: `Beautiful.ai's help center says: "${BE_NO.quote}" Its security page adds: "${BE_PUBLIC.quote}" Its AI providers may keep requests for up to 30 days to check for abuse.`,
    tiers: { paid_personal: beautiful, business_team: { ...beautiful, dpa_available: claim("yes", BE_DPA) } },
  }),
  vendor({
    domain: "quillbot.com", name: "QuillBot",
    trains: true, optOut: true, gdpr: null,
    quotes: [QB_TRAIN, QB_OUT, QB_TEAM, QB_LATER],
    facts: {
      ...yes(QB_TRAIN), opt_out_method: claim(QB_HOW, QB_OUT), opt_out_url: claim(QB_HELP, QB_OUT), opt_out_available_on: claim("free", QB_OUT),
      business_plan_differs: claim("yes", QB_TEAM), business_plan_note: claim("Team Plan: text is not used for training", QB_TEAM),
    },
    summary: `Rated on individual accounts. QuillBot says: "${QB_TRAIN.quote}" You can opt out only in the browser extension (version 4.37.0 or later), and only with an account. It has promised the same for its desktop apps later. No opt-out is described for the website. "${QB_TEAM.quote}"`,
    tiers: { consumer_free: quillbot, paid_personal: quillbot, business_team: no(QB_TEAM) },
  }),
  vendor({
    domain: "languagetool.org", name: "LanguageTool",
    trains: false, optOut: false, gdpr: null,
    quotes: [LT_TERMS, LT_USERS, LT_DEFAULT],
    facts: { trains_by_default: claim("no", LT_TERMS, LT_USERS) },
    summary: `LanguageTool's terms (21 August 2026) say: "${LT_TERMS.quote}" The privacy policy of its owner, Learneo, says the same for individual and team users: "${LT_DEFAULT.quote}"`,
    tiers: { consumer_free: no(LT_TERMS, LT_USERS), paid_personal: no(LT_TERMS, LT_USERS), business_team: no(LT_USERS), api_sdk: no(LT_TERMS) },
  }),
];

/** No card: nothing on these sites could be read live, so there is nothing to quote. See README.md. */
export const NOT_READ = ["play.ht", "tome.app", "clipdrop.co", "character.ai"];
