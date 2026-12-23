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
    t: "We may use your User Data to train, fine-tune or otherwise adjust the parameters of our artificial intelligence and machine-learning models.",
    m: ["No setting; the vendor says deleting the data or closing the account stops this use", "You can stop this use by deleting the relevant User Data or closing your account"],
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
  },
  "kagi.com": {
    t: "When using third party AI model providers, we are using privacy-respecting services that do not save the data or use it for training, whenever possible.",
    r: ["Kagi Assistant threads are deleted after one day by default", 1, "By default and unless otherwise stated, Kagi Assistant automatically deletes conversation threads after one day."],
  },
  "kimi.com": {
    t: "the platform may use users' input data, instructions, and generated responses for model training.",
    m: ["Email support@moonshot.cn; registered within 5-7 working days", "If you do not want your conversation data to be used for training, you can contact customer support at support@moonshot.cn and submit a request."],
    b: ["yes", "Kimi Business (enterprise) data does not enter the training pipeline", "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated."],
  },
  "kling.ai": {
    t: "(f) create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services.",
    m: ["Email support@kling.ai to revoke the authorisation", "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai."],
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
  },
  "pictory.ai": { t: "Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing." },
  "pika.art": { t: "Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models" },
  "poe.com": { t: "Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models." },
  "remove.bg": { t: "to train our algorithms, models and AI products and services using machine learning to develop, improve and provide our Service." },
  "replit.com": {},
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
  "synthesia.io": { n: "Added 2 Dec 2026 (PR #93). Unclear: silent on inputs/outputs training." },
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
  "cohere.com": { t: "Cohere does not have access to data processed in connection with the use of Cohere models or products in Private Deployments or Deployments on Third-Party Managed AI services (e.g. on AWS, Azure, or GCP). The data remains within the enterprise customer's or the third-party cloud provider's controlled environment and is never accessible to or used by Cohere (for example, we do not train our models on it)." },
  "dust.tt": { t: "\"Internal Development\" means when Dust improves and better develops the Platform including testing, research, reporting, benchmarking, machine learning, performance analyses, predictions and trend analysis." },
  "harvey.ai": { t: "We use publicly available information (for example, judgments, decisions, public filings, etc.,) to develop, train, and improve our AI platform (“ Publicly Available Information ”)." },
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
    t: "We do not permit our AI and communications service providers to use your call recordings, transcripts, or messages to train their own models or for any purpose other than providing services to Rev.",
    r: ["Call recordings and transcripts kept for 12 months", 365, "We keep call recordings and transcripts for 12 months unless needed longer to resolve a dispute or comply with law."],
  },
  "spellbook.com": { t: "Email data is not used for any secondary purpose beyond provision of the Spellbook services and is not used to train generalized AI or machine learning models." },
  "supabase.com": { t: "When you submit a query through our Supabase AI tool, we will collect the content of your query (i.e. your inputs or prompts), and the corresponding generated output." },
  "tealhq.com": { t: "Teal does not use your career content, such as resumes, cover letters, and job descriptions, to train AI models." },
  "wordtune.com": { t: "developing, enhancing, training, improving and marketing new products and Services" },
};
