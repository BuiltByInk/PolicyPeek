// Hand-written source for the proposed structured policy facts (Phase 1,
// 30 Nov 2026). scripts/build-policy-facts.mjs turns this into
// proposed-policy-facts.csv, apply.sql and the policy_facts objects in
// frontend/data/tools.json, and REFUSES to build if any quote below is not
// found word for word in stored vendor text:
//   - a quoted ("...") span of the tool's catalog summary, or its data_retention
//     (tools.json, approved card text; date = the card's last_checked_at),
//   - a /questions/ quote in frontend/src/qa.ts (date = that source's fetch date),
//   - a sentence saved in d1-evidence.json from a pending_checks.raw_fetch of a
//     URL the card cites (date = that fetch's created_at).
// Anything a stored quote does not state is left "unclear". Nothing here is
// filled from memory or from what a vendor "probably" does.
//
// Derived fields (no spec needed, see build script):
//   trains_by_default: mirrors the published, reviewed badge facts.
//     compliant_with_caveats / not_compliant -> yes; compliant -> no;
//     unrated / shared_domain_unverified / not_ai_tool -> unclear.
//   opt_out_method / opt_out_available_on: "Not applicable" / not_applicable
//     when trains_by_default is no; "None found" / none when the card's
//     reviewed opt_out_available fact is false.
//
// Keys: t = quote backing trains_by_default; m = [opt-out method in our short
// words, quote]; a = [opt_out_available_on, quote]; r = [retention text in our
// short words, days or null, quote]; z = ["yes"|"no", quote]; b = ["yes"|"no",
// note, quote]; n = row note; u = index into the card's source_urls when a
// catalog quote's page must be pinned (otherwise all cited URLs are listed);
// a trailing { u } on a field array pins that field alone; a trailing { url } on m
// sets opt_out_url explicitly (null = in-app setting, no page); s = row source_url
// when it isn't the trains_by_default page (must be cited on the card).
// Quotes are also looked up in web-evidence.json (sentences read on the live page
// and recorded in a reviewed data update, with their URLs, date and origin).
// a overrides the card's opt_out_available=false only with a quoted paid/business scope.

export const SPEC = {
  "abacus.ai": { t: "We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models." },
  "ahrefs.com": { t: "we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models" },
  "amazon.com": {},
  "base44.com": { t: "(5) train Company software tools (e.g. artificial intelligence and machine learning models)", u: 0 },
  "bolt.new": {
    t: "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz.",
    r: ["Deleted or anonymised within 30 days of account closure, subject to backups, legal and security needs", 30, "We will delete or anonymize such data within a commercially reasonable period following account closure not to exceed thirty days, subject to backup retention, legal obligations, and security requirements."],
    n: "Policy says EEA, UK and Swiss accounts' Bolt Model Development Content is not used for AI model development; trains_by_default reflects the card's rating.",
  },
  "buffer.com": {},
  "canva.com": { n: "Added 2 Dec 2026 (PR #93). Unclear: default for personal accounts not stated." },
  "claude.com": {
    t: "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.",
    m: ["Opt out in account settings", "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings."],
    a: ["free", "This Privacy Policy explains how we collect, use, disclose, and process your personal data when you use our website, Claude.ai, or other Anthropic products and services (the “Services”). This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts."],
    r: ["Deleted conversations are removed from the back-end within 30 days", 30, "You also are able to delete individual conversations, which will be removed immediately from your conversation history and automatically deleted from our back-end within 30 days."],
    b: ["yes", "Commercial Terms: no training on Customer Content", "Anthropic may not train models on Customer Content from Services."],
  },
  "copy.ai": {},
  "cursor.com": {
    // 13 Dec 2026: sources moved to docs.grok.com (the old cursor.com help page 302s there) + cursor.com/data-use,
    // both re-read live (web-evidence.json, web-fetch-2026-12-13; again 15 Dec, web-fetch-2026-12-15, same wording).
    // 13 Dec 2026, Elliot's decision: badge -> Policy unclear (unrated). Unrated cards carry no facts beyond a note
    // (all four "unclear"); the opt-out stays on the card (tools.opt_out_available = 1) and in its summary.
    // The quotes the old spec used are still in web-evidence.json if the default for individuals is ever published:
    //   t: "If you choose to turn off “Privacy Mode”: we may use and store codebase data, ... and train our models."
    //   m: Grok Build Settings > General > "Toggle Privacy Mode on"; z: the ZDR sentence on cursor.com/data-use.
    n: "Policy unclear: neither live page states Privacy Mode's default for individual Free/Pro users (teams and Enterprise: on by default). Privacy Mode is the training opt-out (Grok Build Settings > General).",
  },
  "deepl.com": {
    t: "We process the content you upload and their translations or improvements for a limited period of time to train and improve our neural networks and algorithms.",
    b: ["yes", "DeepL Pro, API Pro and Write Pro: texts not used to improve services", "your texts will not be used to improve the quality of our services."],
  },
  "deepseek.com": {
    m: ["Turn off \"Improve the model for everyone\"", "you can opt out by turning off \"Improve the model for everyone\"."],
  },
  "descript.com": { n: "Added 2 Dec 2026 (PR #93). Unclear: opt-out says improve the service, not training; default not stated." },
  "duckduckgo.com": { t: "your conversations are not used to train chat models by DuckDuckGo or the underlying model providers (for example, Open AI and Anthropic)." },
  "elevenlabs.io": {
    t: "We use your personal information to research, build, train and improve our AI models.",
    m: ["'Data use' menu in the 'Terms and Privacy' section of your account", "You can opt out ... by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account."],
  },
  "figma.com": {
    t: "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings.",
    m: ["Starter team admins switch off content training in team settings", "Admins of a Starter team can toggle off content training at any time in the team's settings."],
    a: ["free", "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings."],
    b: ["yes", "Content training is off by default on Organization and Enterprise plans", "By default, content training is turned off on Organization and Enterprise plans."],
    u: 0,
  },
  "fireflies.ai": {
    // 10 Dec 2026: training quote moved from the Zero Data Retention clause (which,
    // cut down, read as if Fireflies trains) to the policy's direct statement,
    // re-read on the live page (web-evidence.json, web-fetch-2026-12-10).
    t: "We do not use personal information for AI model training and we contractually prohibit our vendors from using this information for their own model training.",
    r: ["Account personal information deleted within 30 days of account closure", 30, "If you close your account, we will delete personal information related to your account within 30 days."],
    z: ["yes", "We also impose a Zero Data Retention policy for meeting content, which includes audio, video, transcripts, and summaries of the meeting, and Fireflies Talk data."],
  },
  "frase.io": { t: "Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models" },
  "freshdesk.com": {
    t: "By using the AI Services, unless Customer opts-out as further set forth below and in the Documentation Customer grants Freshworks a royalty-free license to use its Customer Data and AI Output for AI Training and expressly consents to such AI Training.",
    m: ["Account holder emails support@freshworks.com asking to opt out", "Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by contacting support@freshworks.com and indicating they wish to opt out of all AI Training."],
  },
  "github.com": {
    t: "from April 24 onward we will begin using interaction data—specifically inputs, outputs, code snippets, and associated context—from Copilot Free, Pro, and Pro+ users to train and improve our AI models unless you opt out.",
    a: ["free", "from April 24 onward we will begin using interaction data—specifically inputs, outputs, code snippets, and associated context—from Copilot Free, Pro, and Pro+ users to train and improve our AI models unless you opt out."],
    b: ["yes", "Copilot Business and Copilot Enterprise are not affected by the training change", "Copilot Business and Copilot Enterprise users are not affected by this update."],
  },
  "google.com": {},
  "grammarly.com": {
    t: "Product Improvement and Training is on for individual users by default.",
    m: ["Switch off the Product Improvement and Training toggle at account.grammarly.com/security/privacy", "For Grammarly Free and Premium Accounts: go to account.grammarly.com/security/privacy and click the Product Improvement and Training toggle to turn it off."],
    a: ["free", "For Grammarly Free and Premium Accounts: go to account.grammarly.com/security/privacy and click the Product Improvement and Training toggle to turn it off."],
  },
  "granola.ai": {
    t: "We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings",
    m: ["Opt out in Granola account settings", "You can opt out at any time.", { url: "https://docs.granola.ai/help-center/consent-security-privacy/model-training" }],
    a: ["free", "By default on Basic and Business plans, Granola may use anonymized data to improve our services."],
    n: "2 Dec 2026: card cites docs.granola.ai; evidence re-read there. Opt-out link points at Granola's model-training help page, which names the setting.",
  },
  "hancocyber.com": {},
  "heygen.com": {
    t: "may use the input that you provide us to improve our services, for example, to train and enhance the models",
    m: ["Request by contacting HeyGen (no account setting)", "You may request to opt-out of this training and enhancement by contacting us"],
  },
  "hubspot.com": {
    t: "HubSpot may use customer data, as defined in the HubSpot Customer Terms of Service, to train and improve HubSpot’s own AI models.",
    m: ["Super Admins switch off AI model training in AI settings", "Super Admins can opt out of AI model training at any time by configuring the AI model training option in your AI settings."],
  },
  "ideogram.ai": { t: "as a matter of our legitimate interests, including ... training the models that power our Services" },
  "intercom.com": {
    t: "The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs.",
    m: ["Settings > Workspace > Security > AI model training and fine-tuning", "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning."],
  },
  "invideo.io": {
    t: "We and our Affiliates may use your User Data (as defined in our Terms of Service) to research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models",
    m: ["Turn off model training in privacy settings. Already off by default in the EEA and UK", "If you are in the European Economic Area or the United Kingdom, we use your User Data for these purposes only if you have turned on model training in your privacy settings. […] Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account.", { url: "https://invideo.io/privacy-policy/" }],
    a: ["free", "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account. […] We do not use User Data from Business or Enterprise plans for these purposes unless the workspace owner has consented."],
    b: ["yes", "Business and Enterprise plans are not used for training unless the workspace owner consents", "We do not use User Data from Business or Enterprise plans for these purposes unless the workspace owner has consented."],
  },
  "jasper.ai": {
    t: "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper’s artificial intelligence models.",
    m: ["UK and EU users: object by emailing legal@jasper.ai (no account setting described; no opt-out described for other regions)", "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law.", { url: "https://www.jasper.ai/legal/terms" }],
    a: ["paid", "For users located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving artificial intelligence models."],
    u: 0,
    n: "Rechecked 2 Dec 2026 (PR #92). Opt-out is a UK/EU right to object by email; Creator and Pro terms.",
  },
  "jetbrains.com": {
    t: "Detailed code-related data can be used for product improvement and training AI models.",
    m: ["Opt out in the product settings", "You may opt out in the product settings."],
    a: ["free", "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.", { u: 1 }],
  },
  "kagi.com": {
    t: "When using third party AI model providers, we are using privacy-respecting services that do not save the data or use it for training, whenever possible.",
    r: ["Kagi Assistant threads are deleted after one day by default", 1, "By default and unless otherwise stated, Kagi Assistant automatically deletes conversation threads after one day."],
  },
  "kimi.com": {
    t: "the platform may use users' input data, instructions, and generated responses for model training.",
    m: ["Email support@moonshot.cn; registered within 5-7 working days", "If you do not want your conversation data to be used for training, you can contact customer support at support@moonshot.cn and submit a request."],
    a: ["free", "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated."],
    b: ["yes", "Kimi Business (enterprise) data does not enter the training pipeline", "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated."],
  },
  "kling.ai": {
    t: "(f) create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services.",
    m: ["Email support@kling.ai to revoke the authorisation", "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai."],
    a: ["free", "7.1 The Services we provide to you could be free or paid services. Specific details shall be subject to the information displayed on Kling AI."],
    u: 0,
  },
  "lovable.dev": {
    t: "We use Customer Content and Usage Data — which may include Personal Data — to train, develop, fine-tune, and improve our AI models and AI-powered features",
    m: ["Opt out in account settings, on any plan", "You can opt out of model training at any time in your account settings, on any plan, at no cost"],
    a: ["free", "You can opt out of model training at any time in your account settings, on any plan, at no cost"],
  },
  "lumalabs.ai": { t: "Train, develop, and improve the artificial intelligence, machine learning, and models that we use to support our Services" },
  "mailchimp.com": {},
  "meshy.ai": {
    t: "Meshy may use Customer Inputs and Customer Outputs (collectively, \"User Content\") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order.",
    m: ["Email support@meshy.ai (no in-product setting)", "You may opt out of such use by contacting support@meshy.ai."],
    a: ["free", "Meshy may use Customer Inputs and Customer Outputs (collectively, \"User Content\") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order."],
    b: ["yes", "Enterprise customers are outside this training clause", "from non-Enterprise Customers to train, validate, test, or improve Services"],
  },
  "microsoft.com": {},
  "midjourney.com": { t: "Was data from user interactions with the AI model (e.g. user input and prompts) used to train the model? ☒ Yes", u: 0 },
  "miro.com": {
    t: "Starting February 3, 2025, we will collect AI interaction data from Free Plan users to improve Miro AI features like AI summaries, diagrams and sidekicks.",
    m: ["Free-plan admins disable AI data collection", "Admins on a free Plan can disable data collection any time."],
    a: ["free", "Admins on a free Plan can disable data collection any time."],
    b: ["yes", "AI Terms treat enterprise plans separately from free, starter and business plans", "If your use of Miro’s Service is not through a subscription to a Miro enterprise plan (e.g. if you are on a free, starter, business, or equivalent plan), and Miro seeks to use your Input and Output for improving its AI Features, including for training or fine tuning underlying models, Miro will provide you with reasonable means to object to such use.", { u: 0 }],
    u: 2,
    n: "Rated on the Free plan. PolicyPeek counts using data to improve AI features as training (ruling 29 Nov 2026); Miro's help pages say this is not training.",
  },
  "mistral.ai": {
    t: "your input and output data (such as conversations, documents, and other user-provided content) may be included in Mistral's model training programs.",
    m: ["Vibe: opt out in your settings; Teams admins can switch it off organisation-wide", "Vibe: users are not opted out by default and can opt out at any time in their settings."],
    a: ["free", "Vibe: users are not opted out by default and can opt out at any time in their settings."],
    b: ["yes", "Vibe Enterprise is opted out of training by default", "Vibe (Enterprise): customers are opted out of training by default"],
  },
  "moises.ai": { t: "MOISES DOES NOT HAVE THE RIGHT TO AND WILL NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN OR FINE-TUNE ARTIFICIAL INTELLIGENCE OR MACHINE LEARNING MODELS UNLESS YOU HAVE EXPRESSLY AUTHORIZED SUCH USE IN WRITING OR VIA AN ELECTRONIC OPT-IN MECHANISM.", u: 0 },
  "monday.com": { t: "monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so." },
  "n8n.io": { t: "We do not use any personal data, including data received through any third-party services, for developing, improving, or training AI and/or ML models." },
  "notion.com": {
    t: "By default, neither Notion nor our AI providers use your Customer Data to train any models.",
    r: ["Free, Plus and Business: the AI provider keeps data for 30 days or fewer, then deletes it", 30, "Free, Plus, and Business: AI provider retains your data for 30 days or fewer, then deletes it."],
    z: ["yes", "Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward."],
    b: ["yes", "Training is the same on every plan; AI-provider retention differs (Enterprise: mostly zero data retention)", "Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward."],
  },
  "openai.com": {
    t: "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.",
    m: ["Turn off \"Improve the model for everyone\" in Settings > Data controls, or use the Privacy Portal", "To opt out, turn off Improve the model for everyone under Settings > Data controls in ChatGPT, or select Do not train on my content in our Privacy Portal."],
    a: ["free", "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models."],
    b: ["yes", "Business, Enterprise, Edu and API inputs and outputs are not used to improve models by default", "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models."],
    u: 0,
  },
  "otter.ai": {
    t: "training our proprietary AI technology on de-identified audio recordings and on transcriptions (which may contain Personal Information)",
    m: ["Account Settings > Meetings > Feedback and Training: set Help improve Otter to Don't allow sharing", "Navigate to Account Settings > Meetings. Scroll down to Feedback and Training. Next to Help improve Otter, set your preference in the drop-down to Don't allow sharing.", { u: 1 }],
    u: 0,
  },
  "perplexity.ai": {
    t: "For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training.",
    m: ["Account settings > Preferences: switch off the AI data retention toggle", "To opt out of AI training: navigate to Account settings, go to the Preferences page, locate the AI data retention toggle (also called AI Data Usage), and toggle it off."],
    a: ["free", "For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training."],
    b: ["yes", "Enterprise data is never used for AI training", "As a Perplexity Enterprise user, your data is never used for AI training purposes."],
  },
  "photoroom.com": {
    t: "By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom's products and services.",
    m: ["In-app account settings > Data Control", "You can opt-out of this at any time by changing the settings on your account in the app under Data Control."],
    a: ["free", "We grant Free Accounts a non-exclusive, non-transferable license to access and use the Services, in accordance with the Terms, for your own personal, non commercial purposes."],
  },
  "pictory.ai": { t: "Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing." },
  "pika.art": { t: "Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models" },
  "poe.com": { t: "Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models." },
  "remove.bg": { t: "to train our algorithms, models and AI products and services using machine learning to develop, improve and provide our Service." },
  "replit.com": {
    t: "We use content you provide, including your prompts, instructions, context, and responses generated for you, to help develop and improve our models and AI features.",
    m: ["Pro plan only: Settings > Personalization, opt out of Model Improvement", "Go to [Personalization](https://replit.com/settings/personalization) in **Settings**. 2. Opt out of **Model Improvement**.", { url: "https://replit.com/settings/personalization" }],
    a: ["paid", "Pro users can opt out from their content being used to develop and improve our models. […] This control is available to Pro users."],
    b: ["yes", "Pro users can opt out. Enterprise content is not used to train Replit's models", "Pro users can opt out from their content being used to develop and improve our models. […] For Enterprise users, Replit does not use customer content to train its models."],
  },
  "runway.com": { t: "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes)." },
  "semrush.com": { t: "Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input." },
  "slack.com": {
    t: "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.",
    m: ["Workspace or org owner emails feedback@slack.com with the subject 'Slack global model opt-out request'", "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line 'Slack global model opt-out request'."],
    u: 0,
  },
  "sourcegraph.com": {
    t: "No, Cody does not train on your code unless you provide permission.",
    z: ["yes", "Sourcegraph Partner LLMs will not retain any input or output from the model, including embeddings, beyond the time it takes to generate the output"],
    n: "The Zero Retention commitment may not apply if you use your own LLM relationship with Cody.",
  },
  "stability.ai": {},
  "suno.com": { t: "to train and enhance the models that power our Services" },
  "synthesia.io": { t: "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers […] not use or process Customer Data for any purpose without Customer’s prior written instructions" },
  "tabnine.com": {
    t: "Tabnine does not train on your code.",
    z: ["yes", "Tabnine has a *no-train-no-retain* policy."],
  },
  "tldv.io": { t: "Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models" },
  "veed.io": {
    t: "Where you use our Applications under a ‘Free’ subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications).",
    u: 0,
    n: "Rated on the Free plan. Free users can object, but must then delete their account or upgrade, which PolicyPeek does not count as an opt-out.",
  },
  "venice.ai": { t: "Notwithstanding anything to the contrary, Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (“Third-Party LLM Providers”) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models.", u: 0 },
  "v0.app": {
    t: "Such content may also be used by Vercel's models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users.",
    m: ["Team Settings (Hobby and trial Pro: opt out; paid Pro: off unless you opt in)", "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription.", { url: "https://v0.app/policy" }],
    a: ["free", "If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training"],
    b: ["yes", "Paid Pro: not used unless you opt in. Enterprise: never used for Model Training", "For clarity, we do not use or share data from Enterprise plan customers for Model Training."],
    n: "Re-keyed from vercel.com on 2 Dec 2026 (PR #92): rated from v0's own AI policy on v0.app.",
  },
  "windsurf.com": {
    // Re-checked 30 Nov 2026 (data-updates/2026-11-30-windsurf-recheck): quotes and URLs as
    // in policy-facts-update.sql, held in web-evidence.json. Rated on the Free plan.
    t: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services.",
    // 12 Dec 2026: the setting is now "Allow training" (turn it off); live page re-read, web-evidence.json web-fetch-2026-12-12.
    m: ["Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin only)", "If you’re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General.", { url: null }],
    a: ["paid", "If you subscribe to a paid Service Tier, you may opt out of this use (“Opt-Out”)."],
    z: ["yes", "After you opt out, your data will not be used for training and Zero Data Retention will be enabled with our model providers."],
    b: ["yes", "Enterprise: never trained on without express prior written consent", "If you are an Enterprise customer, we will never train on your data without your express prior written consent."],
    s: "https://docs.devin.ai/admin/security",
    n: "Rated on the Free plan: the opt-out is for paid plans only (Teams: admin only). Zero Data Retention with model providers is stated to apply after you opt out.",
  },
  "writesonic.com": {
    t: "Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model",
    b: ["no", "The no-training term applies equally to trial and free tiers", "applies equally to… any Trial or free tier"],
  },
  "you.com": { t: "We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models, and our contracts with our large language model providers prohibit them from using it to train their models, except where you have separately opted in." },
  "zapier.com": {
    t: "All other customers may opt out at any time.",
    b: ["yes", "Enterprise customers are opted out automatically", "Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes."],
  },
  "zendesk.com": {
    t: "While most customers instruct Zendesk to train such functionality in order to improve the Services, Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out.",
    m: ["Account holder contacts Zendesk customer support naming the subdomains to opt out", "Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out."],
    u: 0,
  },
  "zoom.com": { t: "Zoom does not use any of your audio, video, chat, screen sharing, attachments or other communications-like Customer Content (such as poll results, whiteboard and reactions) to train Zoom or third-party artificial intelligence models.", u: 0 },
  // Wave-1 & backlog expansion (14 tools added 2026-12-23)
  "apollo.io": { t: "We may use information collected through the Services, including Contributor Database records and Usage Data, to train internal models." },
  "asana.com": {
    t: "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain’s use of Asana to train machine learning models.",
    m: ["Change settings in the Admin Console", "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console."],
  },
  "cohere.com": {
    t: "Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the performance and safety of our AI models.",
    m: ["Paid accounts only: Settings > Data Controls, set the toggle to Off", "You can opt out from your prompts and generations being used to train Cohere models in your dashboard settings at any time. […] select “Data Controls” under your Settings in the left hand menu bar of the Cohere Platform. Adjust the toggle to ‘Off’ to opt out.", { url: null }],
    a: ["paid", "Enterprise customers can access opt out toggle in the Cohere dashboard settings."],
    b: ["yes", "Paid accounts can opt out of training in the dashboard", "Enterprise Users can control how we train on their data"],
  },
  "dust.tt": { t: "Your data is never used to train models. […] Dust doesn't use your prompts or company data to train models." },
  "harvey.ai": { t: "Harvey will not train any AI models using Your Content or Customer Data." },
  "raycast.com": {
    t: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention.",
    z: ["yes", "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention."],
  },
  "read.ai": {
    t: "Provide, maintain, and improve (consistent with your account settings) our Services, including maintaining user accounts with us and using information to train and improve our models within our Services",
    r: ["Audio and video stored no longer than 2 years", 730, "We store your audio and video information, including information derived therefrom, in accordance with our internal policies, but in no case for longer than 2 years."],
  },
  "recraft.ai": {
    t: "We may use such information, including content you submit through our MCP server, to train Recraft's own proprietary AI models, but you may disallow such use of your information by opting out in your account profile settings.",
    m: ["Opt out in account profile settings", "you may disallow such use of your information by opting out in your account profile settings."],
  },
  "retool.com": { t: "With respect to Google Workspace APIs, Retool does not retain user data obtained through Google Workspace APIs to develop, improve, or train generalized AI and/or ML models." },
  "rev.com": {
    t: "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models.",
    r: ["Call recordings and transcripts kept for 12 months", 365, "We keep call recordings and transcripts for 12 months unless needed longer to resolve a dispute or comply with law."],
  },
  "spellbook.com": { t: "Email data is not used for any secondary purpose beyond provision of the Spellbook services and is not used to train generalized AI or machine learning models." },
  "supabase.com": { t: "To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase's provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer's AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer's prior written consent." },
  "tealhq.com": { t: "Teal does not use your career content, such as resumes, cover letters, and job descriptions, to train AI models." },
  "wordtune.com": { t: "developing, enhancing, training, improving and marketing new products and Services" },
  // data-updates/2026-12-25-new-dev-ai-vendors (live 25 Dec 2026)
  "groq.com": {
    t: "Groq is not permitted to use Inputs or Outputs for training or fine-tuning any AI Model Services or other models, unless explicitly granted permission or instructed by Customer.",
    r: ["Up to 30 days for reliability and abuse logs", 30, "These logs are retained for up to 30 days, unless legally required to retain longer."],
    z: ["yes", "All customers may enable Zero Data Retention (ZDR) in Data Controls settings."],
  },
  "together.ai": {
    t: "We do not use any data collected from you to train our models without your explicit opt-in and consent.",
    z: ["yes", "New organizations start with zero data retention (ZDR) on, so Together doesn’t store your prompts and model responses."],
  },
  "fireworks.ai": {
    t: "We do not use your prompts, training data, or API inputs to train or improve our AI models without your explicit opt-in.",
    r: ["Responses API: up to 30 days by default", 30, "Stored conversation data is kept for up to 30 days and is automatically deleted no later than that."],
    z: ["yes", "Fireworks does not log or store prompt or generation data for open models, without explicit user opt-in."],
  },
  "openrouter.ai": {},
  "huggingface.co": {},
  "replicate.com": {},
  "deepgram.com": {
    t: "We may use your Content to train and improve our models.",
    m: ["Add mip_opt_out=true to every API request", "Add mip_opt_out=true as a query parameter of all API requests that you want to be excluded from the Model Improvement Program.", { url: "https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program" }],
    a: ["free", "Add mip_opt_out=true as a query parameter of all API requests that you want to be excluded from the Model Improvement Program."],
  },
  "assemblyai.com": {
    t: "to train AssemblyAI’s artificial intelligence and machine learning models",
    m: ["Owner or Admin turns on the opt-out on the Data Controls page of the dashboard (paid accounts only)", "Paid customers can opt out self-serve, at no additional cost, from the Data Controls page in the AssemblyAI dashboard.", { url: "https://www.assemblyai.com/docs/faq/how-to-opt-out-of-data-sharing-for-our-model-improvement-program" }],
    a: ["paid", "Paid customers can opt out self-serve, at no additional cost, from the Data Controls page in the AssemblyAI dashboard."],
    z: ["yes", "If you are opted out of model training, we offer zero data retention of audio and transcripts for our Streaming product."],
  },
  "pinecone.io": {},
  "langchain.com": {
    t: "We do not use data that customers process or store in the LangSmith Platform to train or fine-tune our AI models unless the customer opts in through the LangSmith Platform.",
    r: ["Base traces 14 days; extended traces 180 days", null, "Base traces have a shorter retention period of 14 days. Extended traces have a longer retention period of 180 days."],
    b: ["yes", "Enterprise terms rule out training with no opt-in exception", "LangChain agrees that it will not use Customer Data to train on, develop, or otherwise improve its products, including any large language models."],
  },
  "cerebras.ai": {
    t: "For clarity, the foregoing does not grant Cerebras the right to use Service Content for the purpose of training or fine-tuning models.",
    r: ["Inputs and outputs not retained", null, "We do not retain inputs and outputs associated with our training, inference and chatbot Services."],
    z: ["yes", "We do not retain inputs and outputs associated with our training, inference and chatbot Services."],
  },
  "modal.com": {
    t: "Modal will not, except with Customer's prior written consent: (i) train any AI model using Customer Data",
    z: ["yes", "Servers, Endpoints, and Model APIs have zero data retention."],
  },
  "cartesia.ai": {
    t: "Inputs, Outputs, and user interactions with the Services may be used by Cartesia to train, enhance, evolve and improve its machine learning and artificial intelligence models and algorithms",
    m: ["Complete Cartesia's online training opt-out form", "You may request that we not use certain categories of Your Content to train our Models by completing this online form.", { url: "https://www.cartesia.ai/legal/terms" }],
    a: ["free", "You may request that we not use certain categories of Your Content to train our Models by completing this online form."],
  },
  "voyageai.com": {
    t: "to train, improve, and otherwise further develop the Service (such as by training the artificial intelligence models we use)",
    m: ["Dashboard > Terms of Service > scroll to the bottom and switch the toggle (admin, with a payment method on file)", "You will need to have a payment method on file to opt-out.", { url: "https://docs.voyageai.com/docs/faq" }],
    a: ["paid", "You will need to have a payment method on file to opt-out."],
    z: ["yes", "customers can opt-out from Voyage storing and using their data for future model training so that there is a zero-day retention of the data."],
  },
  "bfl.ai": {
    t: "to provide, develop, train and improve our technologies, products and services, including the Services",
    m: ["Email legal@blackforestlabs.ai asking to opt out of training", "you may opt out of Company using your Input and Output to train our Flux models by contacting us at legal@blackforestlabs.ai.", { url: "https://bfl.ai/legal/terms-of-service" }],
    a: ["free", "you may opt out of Company using your Input and Output to train our Flux models by contacting us at legal@blackforestlabs.ai."],
  },
  "fal.ai": {},
  "wandb.ai": {},
  "langfuse.com": {
    t: "Langfuse does not train or fine-tune ML/LLM models on customer data.",
    r: ["Kept until deleted, unless a retention policy is set", null, "Without a retention policy, Langfuse does not automatically delete event data (Traces, Observations, Scores, and Media Assets)."],
  },
  "helicone.ai": {},
  // data-updates/2026-12-25-new-enterprise-ai-vendors (live 25 Dec 2026)
  "linear.app": { t: "Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve" },
  "vercel.com": {},
  "databricks.com": {
    t: "You grant Databricks a royalty-free, perpetual, irrevocable, and worldwide license that covers any use (including relicensing and redistribution) of Your Content […] This license allows us to do things such as operate and improve the Free Edition Services and other services, develop new technologies and services, train and improve AI models, market our products and services, and customize the services for you.",
    b: ["yes", "Paid plans: customer content is not used to train generative AI models offered to third parties", "Databricks shall not use Customer Content, Inputs, or Outputs to train, re-train, or fine-tune GenAI Models that Databricks makes available for use by third parties."],
  },
  "snowflake.com": {},
  "posthog.com": {
    t: "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud.",
    m: ["Organization settings: turn off 'Enable AI training on anonymized data' (admin access required)", "You can opt out at any time via your org settings in PostHog (admin access required).", { url: null }],
    z: ["no", "We can't yet promise zero data retention (ZDR) on our AI features"],
  },
  "sentry.io": { t: "Non-identifying data […] Will this data be used for training Sentry models? […] Yes" },
  "datadoghq.com": {},
  "vapi.ai": {
    t: "Call recordings, transcripts and logs may be retained to help train and improve the AI models",
    z: ["yes", "When ZDR is enabled, we do not store any call data"],
  },
  "retellai.com": { t: "If you do not opt-out of recording, you give Retell AI permission to record calls made using the Service and process communication data (“Communications”) and User Content for offering AI-powered analytics and the development, training, and improvement of artificial intelligence and machine learning models that are included in the Service." },
  "glean.com": {},
  "qodo.ai": {},
  "hebbia.com": {
    t: "Your documents, prompts, and outputs are never used to train Hebbia's models or any model provider we work with.",
    r: ["Deleted within 30 days after termination", 30, "Hebbia will delete Customer Materials, Prompts, and Outputs within thirty (30) days after termination"],
  },
  // data-updates/2026-12-25-new-wave6-vendors (live 25 Dec 2026)
  "atlassian.com": {},
  "loom.com": {},
  "coderabbit.ai": {},
  "cognition.ai": {
    t: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services.",
    m: ["Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin only)", "If you subscribe to a paid Service Tier, you may opt out of this use […] you can opt out at any time by turning off Allow training under Data controls & privacy", { url: null }],
    a: ["paid", "If you subscribe to a paid Service Tier, you may opt out of this use"],
    z: ["yes", "Zero Data Retention will be enabled with our model providers."],
    b: ["yes", "Enterprise: never trained on without express prior written consent", "If you are an Enterprise customer, we will never train on your data without your express prior written consent."],
  },
  "augmentcode.com": { t: "No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service. […] Company will not train its Models, using the Customer Code or Output." },
  "e2b.dev": {},
  "browserbase.com": {
    t: "We do not use your browser data to train any generative artificial intelligence models without your affirmative consent.",
    z: ["yes", "ZDR is available only on Enterprise plans."],
  },
  "firecrawl.dev": {},
  "exa.ai": {
    t: "Query Data is used to improve our products and technology, including by training and fine-tuning models",
    z: ["yes", "Zero Data Retention (ZDR) is available on Growth and Enterprise plans and enabled per team."],
  },
  "tavily.com": { t: "submitted to the AI Functionality and Outputs generated by the AI Functionality for purposes of training," },
  "portkey.ai": {},
  "braintrust.dev": { t: "Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence […] or machine learning models, algorithms, or systems." },
  "arize.com": {},
  "krea.ai": {},
  "framer.com": {
    t: "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models.",
    m: ["Turn off AI model training in Workspace settings", "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer's AI models going forward.", { url: null }],
    a: ["free", "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models."],
    b: ["yes", "Enterprise: inputs and outputs not used to train Framer's AI models", "Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer's AI models."],
  },
  "clickup.com": {},
  "airtable.com": {
    t: "Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.",
    r: ["AI providers may keep inputs and outputs for up to 30 days on Free, Team, Pro and Plus plans", 30, "Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation"],
    b: ["yes", "Business and Enterprise Scale: AI providers don't keep inputs or outputs", "Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output."],
  },
  // data-updates/2026-12-25-new-wave7-vendors (live 25 Dec 2026)
  "continue.dev": {},
  "docusign.com": {
    t: "When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement. […] If your organization has consented to sharing data, the AI data controls setting is turned on by default. […] training artificial intelligence and computational algorithms, machine learning models",
    m: ["Admin > AI Control Settings > turn off AI data controls (administrators only)", "This setting can be turned off at any time by your account administrator. […] The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:", { url: "https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus" }],
    a: ["paid", "When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement. […] This setting can be turned off at any time by your account administrator."],
    b: ["yes", "eSignature alone under a Master Services Agreement: no consent to AI training", "For Docusign eSignature customers with a Master Services Agreement, when used as a standalone service, Section 4 below will not apply"],
  },
  "dropbox.com": { t: "We may build models that identify keywords and topics from a given document. […] These models may be trained on your documents and metadata, and power features within Dropbox" },
  "box.com": { t: "Box also does not train AI models based on customer data. […] Enterprise files are never used to train or improve Box or third-party AI models." },
  "gong.io": {},
  "clay.com": { t: "Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace." },
  "coda.io": {
    t: "We also use information we collect to train our AI models.",
    m: ["Turn off the AI training control in account settings", "You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.", { url: null }],
    a: ["free", "You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings."],
    b: ["yes", "Customer Business Agreement: no generative AI training without prior written consent", "will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent."],
  },
  "webflow.com": { t: "Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent." },
  "typeform.com": {},
  // data-updates/2026-12-27-wave8a-dev-infra (live 27 Dec 2026)
  "stackblitz.com": {},
  "netlify.com": { t: "We do not use your code or content to train AI models" },
  "render.com": {},
  "fly.io": { t: "Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data." },
  "railway.com": {},
  "neon.com": {},
  "turso.tech": { t: "to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service." },
  "upstash.com": {},
  "clerk.com": {},
  "auth0.com": {},
  "cloudflare.com": {},
  "litellm.ai": {},
  "llamaindex.ai": { t: "we do not use User Content to train or fine-tune any artificial intelligence" },
  "weaviate.io": {},
  "qdrant.tech": {},
  "milvus.io": {},
  "unstructured.io": {
    t: "developing, training, improving, testing, and operating Unstructured's machine learning models",
    b: ["yes", "Dedicated instances: customer data is not used to train models", "Customer data processed within a dedicated instance is not used to train models."],
  },
  "apify.com": { t: "Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed" },
  "composio.dev": { t: "Composio does not use request arguments, response data, or trigger payloads to train" },
  // data-updates/2026-12-27-wave8b-workplace-saas (live 27 Dec 2026)
  "fathom.video": {
    t: "we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models.",
    m: ["Turn it off in account settings", "You can opt out from this use of your data in your account settings.", { url: null }],
    a: ["free", "You can opt out from this use of your data in your account settings."],
  },
  "krisp.ai": { t: "customer data is not used for model training. […] Meeting content is used only to deliver the features you turned on." },
  "notta.ai": {},
  "superhuman.com": {},
  "front.com": {},
  "helpscout.com": {
    t: "Customer authorizes Help Scout to aggregate a de-identified version of Customer Data with similar de-identified data from other companies to create training datasets […] to train and develop Help Scout’s artificial intelligence offerings.",
    m: ["Email help@helpscout.com", "Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.", { url: "https://www.helpscout.com/company/legal/terms-of-service/" }],
    a: ["free", "Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com."],
  },
  "make.com": {},
  "reclaim.ai": { t: "No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent" },
  "usemotion.com": {},
  "obsidian.md": {},
  "craft.do": { t: "Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it." },
  "pipedrive.com": { t: "Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission." },
  "calendly.com": { t: "Calendly doesn't use your data to train AI models. Third-party AI companies also don't train on your data. This applies to all Calendly AI features." },
  "lucid.co": {},
  "smartsheet.com": { t: "Does Smartsheet use customer data to train AI models? […] No, we do not. […] Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers." },
  "braze.com": {},
  "klaviyo.com": { t: "To improve and train our proprietary models, Klaviyo uses aggregated or de-identified data." },
  "segment.com": {},
  "amplitude.com": { t: "Amplitude does not use your data to train AI models. […] Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents." },
  "mixpanel.com": { t: "Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer." },
  // data-updates/2026-12-27-wave8c-creative-voice-ai (live 27 Dec 2026)
  "murf.ai": {},
  "speechify.com": {},
  "d-id.com": { t: "D-ID does not train models on customer content. […] the Applicative Data is not accessed for any purpose, including not accessed for model training." },
  "kapwing.com": { t: "Kapwing does not train AI models on customer content or customer personal data." },
  "opus.pro": {
    t: "For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services.",
    b: ["yes", "Enterprise: no training on customer data", "For enterprise customers, we do not use your data to train AI models."],
  },
  "submagic.co": {},
  "hedra.com": { t: "We may use this aggregated, de-identified and/or anonymized data and share it with third parties for our lawful business purposes, including to analyze and improve the Service and promote our business and to train our AI models and for other machine learning purposes. […] improving and training any algorithmic models underpinning the Solution" },
  "minimax.io": {},
  "hailuoai.video": {},
  "civitai.com": {},
  "magnific.ai": {},
  "freepik.com": {},
  "gamma.app": {
    t: "Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models.",
    m: ["Settings > Data control > turn off AI training", "You can opt-out any time. […] select Settings, then open the Data control tab.", { url: "https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features" }],
    a: ["free", "Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models. […] You can opt-out any time."],
    b: ["yes", "Team, Business and Enterprise: never used for training", "Organizations (Enterprise, Business and Teams): always off. […] If you are on a Team or Business plan, we do not train on Your Content."],
  },
  "beautiful.ai": { t: "Anything you input into Beautiful.ai is never used to train the AI models." },
  "quillbot.com": {
    t: "Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you.",
    m: ["Browser extension only: Extension Settings > Data and Privacy > turn off training (needs an account)", "For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).", { url: "https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data" }],
    a: ["free", "For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders)."],
    b: ["yes", "Team Plan: text is not used for training", "We do not train on any text inputs from Team Plan users."],
  },
  "languagetool.org": { t: "We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models." },
  // data-updates/2026-12-27-wave9a-ai-agents-inference (live by 29 Dec 2026)
  "ollama.com": { t: "We do not use your inputs or outputs to train any AI models" },
  "lmstudio.ai": {
    t: "If you download and run models locally, none of your messages, chat histories, and documents are ever transmitted from your system […] Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose.",
    z: ["yes", "All parties involved in processing your data operate under Zero Data Retention or substantially equivalent terms."],
  },
  "greptile.com": {
    t: "Greptile may aggregate and anonymize Customer Data […] may use such data to train and improve artificial intelligence algorithms and models",
    m: ["An organization admin turns off \"Help us improve Greptile\" in Organization Settings, Data & Privacy", "an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile.", { url: null }],
    a: ["paid", "an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile. […] Then pay as you go at $1 per credit"],
  },
  "graphite.com": { t: "These features are opt-in and do not store or train on your data. […] Neither we nor our subprocessors use your code to train any AI models." },
  "mintlify.com": { t: "Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems […] we do not use customer content or user data to train large language models" },
  "gitbook.com": { t: "GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent. […] It applies whether AI features are enabled or disabled." },
  "dify.ai": { t: "We do not train AI models ourselves, and we will not use your AI interaction data for model training." },
  "crewai.com": { t: "uploaded, input or otherwise made available by or on behalf of Customer […] improve and develop products and services, including by training and developing models and/or algorithms" },
  "mastra.ai": { t: "Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider" },
  "mem0.ai": {
    t: "We use certain information from our Free Plan users' interactions with the Service to train our AI models and for other machine learning purposes.",
    m: ["Withdraw consent to training. The policy does not name a setting", "(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.", { url: null }],
    a: ["free", "(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time."],
    b: ["yes", "No training on data from paid plans", "We do not train our AI models on data from Paid Plan users."],
  },
  "getzep.com": { t: "Customer hereby grants to Zep a non-exclusive, worldwide, perpetual, irrevocable, royalty-free and fully paid-up license […] to train and improve machine learning and artificial intelligence models" },
  "baseten.co": {
    t: "Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models.",
    z: ["yes", "Model APIs and Dedicated Inference run in ZDR configurations by default."],
  },
  "anyscale.com": { t: "Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party." },
  "runpod.io": {},
  "lambda.com": {},
  "deepinfra.com": {
    t: "We will not store, sell, or train using this data unless we have your explicit consent. […] will not use Customer Data to train, fine-tune, or otherwise improve any model, except as necessary to provide the Services",
    z: ["yes", "Zero Data Retention applies to models hosted by Provider"],
  },
  "novita.ai": {
    t: "By Default, Novita AI will not use your Content to train our own models or to improve the Services.",
    z: ["yes", "Novita AI's Zero Data Retention commitment applies solely to Novita AI's own handling of your Content in connection with Novita-Hosted Models."],
  },
  "lepton.ai": {},
  // data-updates/2026-12-27-wave9b-hr-legal-finance-ai (live by 29 Dec 2026)
  "rippling.com": {},
  "deel.com": { t: "Deel does not use Clients' or Authorized Users personal data to train AI models." },
  "workday.com": {
    t: "For customers who are subject to the UMSA, Workday automatically enables data contributions for AI features in your purchased SKUs. […] Workday may use this data to train or enhance the associated AI feature.",
    m: ["Turn it off in the Data Contribution for Workday AI report", "To disable data contribution, you can use the Data Contribution for Workday AI report", { url: "https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html" }],
    a: ["business", "To disable data contribution, you can use the Data Contribution for Workday AI report"],
  },
  "bamboohr.com": { t: "No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models." },
  "greenhouse.io": { t: "Greenhouse’s internal ML and LLM models are trained using customer data solely in an anonymized and de-identified form" },
  "ashbyhq.com": { t: "Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models." },
  "brex.com": {},
  "ramp.com": {},
  "xero.com": {},
  "intuit.com": {},
  "ironcladapp.com": { t: "Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”). […] it’s entirely optional, and your protections don’t change either way." },
  "pandadoc.com": {
    t: "Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features. […] Customer hereby grants PandaDoc a perpetual, irrevocable, non-exclusive, sublicensable, worldwide, fully paid right and license, to use, host, reproduce, display, perform, and modify AI Output to create AI Improvement Data for PandaDoc’s AI Training.",
    m: ["Admin turns off AI in Settings, Data privacy settings", "It turns AI features on or off for your entire workspace.", { url: "https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings" }],
    a: ["business", "It turns AI features on or off for your entire workspace."],
  },
  "outreach.io": {},
  "salesloft.com": { t: "We use private AI models that ensure your data is never used to train models for other customers." },
  "zoominfo.com": { t: "we may also use collected information for one or more of the following purposes […] Fine-tune or train LLMs or other Artificial Intelligence models […] to fine-tune or train large language models or other AI models using aggregated, de-identified, minimized, or other appropriately handled data where suitable" },
  "freshworks.com": {
    t: "Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks […] de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.",
    m: ["Email support@freshworks.com asking to opt out of all AI Training", "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.", { url: "https://www.freshworks.com/terms/supplemental-terms/" }],
    a: ["business", "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training."],
  },
  "zoho.com": {},
  "aircall.io": { t: "Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models." },
};
