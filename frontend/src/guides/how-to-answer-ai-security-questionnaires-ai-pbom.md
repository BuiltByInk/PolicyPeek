# How to Answer Enterprise AI Security Questionnaires (Using an AI-PBOM)

*Published 25 December 2026 · Based on PolicyPeek's catalog as of 23 December 2026*

To answer the AI section of a security questionnaire, list every AI vendor you use, note which plan you are on, and give a source and date for each answer. An AI-PBOM puts that list in one file. You can build an unsigned one for free in your browser with PolicyPeek's [stack checker](https://getpolicypeek.com/stack/).

This is a practical walkthrough, not legal advice. Your own team stays responsible for the answers you send.

## What an AI-PBOM is

An AI-PBOM is a bill of materials for the AI vendors behind a project: a JSON file that lists each vendor, with its verdict and sources. PolicyPeek's version records, for each vendor:

- its name and domain
- whether it trains on your data by default, and whether there is an opt-out
- whether that finding is for the plan you chose, or falls back to the consumer plan
- whether a data processing agreement (DPA) is on file, plus retention and EU data residency where we have them
- source links and the date they were last checked

It describes what vendors publish. It doesn't certify that a vendor, or your company, complies with any law.

## Step 1: list your AI vendors

Open the [stack checker](https://getpolicypeek.com/stack/) and pick the tools your team uses. If you have code, drop in a project file such as `package.json`, `requirements.txt` or `.env.example`. It is read in your browser and not uploaded. Never use a real `.env` file.

A project file only shows what the code uses. Ask your teams about chat apps, note-takers and design tools too.

## Step 2: choose the plan you are really on

Terms can differ by plan, so choose consumer, business or API before you copy any answer. For example, PolicyPeek rates [Claude](https://getpolicypeek.com/tools/claude.com/) "Trains by default, you can opt out" on personal accounts and "Doesn't train on your data" on business and API terms.

An asterisk means that plan wasn't checked separately and the consumer verdict is shown. Don't send that as your answer for a business plan. Check the vendor's terms first. Our guide to [consumer, business and API plans](https://getpolicypeek.com/guides/consumer-vs-business-vs-api-ai-plans/) explains the common patterns.

## Step 3: match the answers to the questions

Questionnaires word these differently, but they usually come down to the same few points.

| If they ask | Where to look | If it's missing |
|---|---|---|
| Which AI vendors do you use? | The vendor list in your stack | Ask each team, then submit missing tools to the [free checker](https://getpolicypeek.com/tools/) |
| Do they train on customer data? | The verdict for your plan | Read the vendor's terms for that plan |
| Can training be turned off? | The opt-out on the tool's page | Ask the vendor, and record who switched it off |
| Is there a DPA? | The DPA column in the Trust Report | "Not on file" means we have no sourced answer. Ask the vendor |
| How long is data kept? | The retention column in the Trust Report | Ask the vendor |
| Where is the evidence? | The source link and date on each row | Save the page you relied on |

DPA and retention details are missing for many vendors. Say what you don't know. A gap you name is easier to deal with than an answer you can't support.

## Step 4: write answers you can back up

Keep each answer to four parts: the vendor, the plan, what the vendor says, and the source with its date. For example:

> We use Claude under Anthropic's commercial terms. Those terms say: "Anthropic may not train models on Customer Content from Services." Source: anthropic.com/legal/commercial-terms, checked 18 November 2026.

Only write that if it is the plan you are on. Avoid "our AI vendors never train on data" unless every row supports it.

## Step 5: export the evidence

From the [stack checker](https://getpolicypeek.com/stack/) you can, for free:

- open the **Trust Report** and print it, save it as a PDF or share a link
- copy a short summary for an email or ticket
- export the **AI-PBOM** as an unsigned JSON file

Unsigned means nothing in the file proves it wasn't edited later. Say so if the customer asks.

## What about signed AI-PBOMs and automation?

**Not released yet.** PolicyPeek's signed AI-PBOMs, Verified Trust Report and command-line scanner aren't available today. Signing is planned for the Pro plan. The [pricing page](https://getpolicypeek.com/pricing/) marks each of these "At launch", and the [developer page](https://getpolicypeek.com/developers/) previews the tools. Don't run the commands there until its "not released" notice is gone.

When signing is available, a signature will show that PolicyPeek issued the record and that nobody has changed it since. It won't show that a vendor complies with the law.

## Keep the answers current

An answer is only as good as its date. Before you reuse one, check the tool's page and the public [policy changes](https://getpolicypeek.com/changes/) log. Paid [monitoring plans](https://getpolicypeek.com/pricing/) send an alert when a tool's published verdict changes.

## FAQ

### What is an AI-PBOM?

It is a bill of materials for AI vendors: a JSON file that lists each AI vendor in a project, with its data-training verdict, sources and check dates.

### Is an AI-PBOM a compliance certificate?

No. It summarises what vendors publish. It doesn't certify that a vendor or your company complies with GDPR or any other law.

### Can I make an AI-PBOM for free?

Yes. The stack checker exports an unsigned AI-PBOM in your browser, with no account. Signed ones are not released yet.

### What if a vendor's answer is unclear?

Say it is unclear and ask the vendor. PolicyPeek uses "Policy unclear" when a published policy doesn't clearly say whether it trains on your data, and "Not on file" when we have no sourced answer.

### Does scanning my project file upload my code?

No. The stack checker reads the file in your browser and doesn't upload it. It refuses to open real .env files.
