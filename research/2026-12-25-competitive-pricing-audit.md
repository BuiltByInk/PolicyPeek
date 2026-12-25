# Competitive pricing audit

25 December 2026, for the 4 January 2027 launch. Research and recommendations only. No price, page or code has changed.

## The answer

1. **Position:** a feeder into Vanta or Drata, not a replacement. For a small company that can't justify an AI governance suite, it is a lightweight standalone answer to one question: *do our AI vendors train on our data, and on which plan?* It is not a cheaper version of those suites, because it doesn't see what employees do.
2. **Price: keep $29 and $89 for launch.** Both fit a company card, and both match the market. Don't raise Pro until its signed features are live.
3. **The real price competition is not Vanta.** At least four small policy-monitoring tools sell at $25–$29 a month, and some offer more vendors than Starter's 15. This is the most important finding here.
4. **Before 4 January:** correct four claims on the pricing page, and consider raising Starter from 15 to 25 tools.

## How far to trust the numbers

Vendor sites were blocked from the research environment, so **I read search extracts, not the pages themselves**. Open any figure before quoting it on a call.

| Mark | Meaning |
|---|---|
| **A** | From the vendor's own site or its AWS Marketplace listing, by search extract |
| **B** | Third-party report or buyer data |
| **C** | Weak, conflicting or a single unconfirmed estimate |

Prices are USD list prices. AWS listings are often negotiated.

## What we sell today

| | Free | Starter | Pro / Agency |
|---|---|---|---|
| Monthly | $0 | $29 | $89 |
| Annual | – | $278 ($23 a month) | $854 ($71 a month) |
| Monitored tools | 0 | 15 | 75 |
| Watchlists | 0 | 1 | 25 |
| Verdict-change alerts, monthly summary, CSV/PDF export | No | Yes | Yes |
| API keys, signed AI-PBOM, verified report, unlimited new checks | No | No | **At launch, not live** |

Price is flat per company, with no seats. The catalog has 86 AI tools, and 18 of them have at least one plan checked separately. API terms have been checked separately for 4.

## 1. GRC and trust platforms

**Buyer:** a founder, CTO or compliance lead who needs SOC 2 or ISO 27001 to close deals. **Sale:** demo and annual contract.

| Vendor | Price | Mark | Do they check vendors' AI training terms? |
|---|---|---|---|
| **Vanta** | AWS list, 1–20 staff: Essentials $14,000, Plus $21,500, Professional $23,000 a year [1]. Vendor risk add-on: $13,600 for up to 50 vendors [2]. Median paid: about $21,000 [3] | A; add-on and median B | **Partly.** It has an AI assessment questionnaire [4], and its guide tells buyers to ask about training and opt-outs [5]. Its agent gathers vendor evidence |
| **Drata** | AWS list: Foundation $15,000 a year for 1–50 staff [6]. Median paid: about $25,000 [7] | A; median B | **Partly.** Its docs use "discloses whether customer data is used for AI model training" as an example criterion for its vendor-risk agent [8] |
| **Secureframe** | AWS list: $7,500 platform plus $7,500 first framework, up to 100 staff [9]. Median paid: about $20,000 [10] | A; median B | Not found |
| **SafeBase** (owned by Drata) | Median about $14,400 a year, from a 2025 snapshot [11] | B | Different job: it publishes *your* security documents to customers |
| **OneTrust** | Reported floor about $10,000 a year; AI governance about $50,000 and up [12] | C | Not established |

**The gap:** I found no published, ready-made comparison of a vendor's free, business and API terms in any of these. That means "not found", not "doesn't exist". **Don't say "Vanta doesn't check AI training".** Say they help you run the review, and we give you a sourced starting answer.

## 2. AI governance and shadow-AI suites

**Buyer:** CISO, security or AI governance lead, usually in a larger company. **Sale:** demo, then a quote or private offer.

| Vendor | Price | Mark | What it does that we don't |
|---|---|---|---|
| **Harmonic Security** | $163 per user a year, 200-user minimum: **$32,600 a year** [13] | A | Sees real employee AI use. **Its tool profiles also show whether the vendor trains on inputs** [14] |
| **WitnessAI** | $180 per user a year, 1,000-user minimum: **$180,000 a year** [15] | A | Network-level visibility and controls |
| **Lasso Security** | $20,000 a year for employees, $50,000 for its LLM gateway [16] | C | Employee and LLM app protection |
| **Credo AI** | Quote only. One guide says $30,000–$150,000, unconfirmed [17] | C | Governance workflow. **Also publishes free AI vendor risk profiles** [18] |
| **Holistic AI** | Quote only [19] | B | Finds AI across cloud, code and SaaS |
| **Prompt Security** (owned by SentinelOne) | Quote only [20] | B | Live prompt and agent controls |

**The gap:** the minimums exclude small companies. A 20-person startup would pay Harmonic's 200-user floor, or about $1,630 per actual employee. PolicyPeek Pro is $1,068 a year for the whole company.

**The limit on our side:** we can't see ChatGPT in a browser, block a prompt or inventory staff use. If a prospect needs that, we are the wrong product.

## 3. Developer tools with self-serve pricing

**Buyer:** a developer or engineering lead who starts free and pays by card. This is the closest model to ours.

| Vendor | Free | Paid entry | Next step | Unit | Mark |
|---|---|---|---|---|---|
| **Socket** | Yes | Team $25 | Business $50 | Developer seat; 20% off annually [21] | A |
| **Snyk** | Yes, with test limits | Team from $25; 5-developer minimum reported [22] | Quote | Contributing developer | A; minimum B |
| **FOSSA** | 5 projects | Business $20, billed annually, up to 10 projects [23] | Quote | Project | A, but an older page conflicts |
| **Semgrep** | Up to 10 contributors | Teams $30 [24] | Quote | Contributor | A |

**What a five-developer team pays at list price:** Socket Team $125 a month and Snyk Team $125. A ten-project FOSSA plan is $200. Semgrep is free at that size.

**What to copy:** a useful free tier, a published price and card checkout. We have the first two.
**What not to copy:** per-seat pricing. Our value grows with vendors and clients, not developers, and flat pricing is an easy line on a call.

## 4. The competitors Grok's list missed

These sell nearly the same promise as Starter: *tell me when a vendor's terms change.*

| Tool | Entry | Higher tier | Mark |
|---|---|---|---|
| **PolicyWatch** [25] | $29: 25 vendors, email alerts, diffs, export | $79: unlimited vendors, Slack, API. 14-day trial | A |
| **TermsWatch** [26] | Free: 5 AI vendors. $29: instant alerts, unlimited vendors | $79: API, 5 seats. Says it checks daily | A |
| **TermDrift** [27] | $25: 40 documents | $50: 100 documents | A |
| **Venpo** [28] | $29, billed annually: 10 vendors | $99, billed annually: 100 vendors | A, about 10 months old |

I haven't tested their quality, coverage or customer numbers.

**Where they beat us:** vendor count, trials, and stated check frequency at TermsWatch.
**Where we can win:** a fixed-rule verdict, the vendor's exact words, separate answers by plan where checked, a code scanner once released, and 25 client watchlists.

So **don't sell "we monitor policy changes" on its own.** Sell the sourced answer, with monitoring to keep it current.

## Are our prices right?

| Plan | Verdict | Why |
|---|---|---|
| **Free** | Right | It is the growth loop, and rivals have free tiers too. Keep it |
| **Starter, $29** | Right price, **thin allowance** | It matches PolicyWatch and TermsWatch, but with 15 vendors against 25 or unlimited |
| **Pro, $89** | Right for launch | Close to rivals' $79–$99 tiers. About $3.56 per client if an agency fills all 25 watchlists |

**Too cheap?** Against Vanta, yes, but that isn't the comparison a buyer will make. The product has no customers yet, a small catalog and unreleased Pro features. A higher price would test trust we haven't earned.

**Too high?** No. Neither plan needs a budget line at most companies.

### The company-card test

There is no universal limit. Published policy templates vary:

- One treats software under **$200 a month** as fine, and asks for a request above **$500** [29].
- One sends purchases under **$500** to a direct supervisor, and requires a purchase order from **$5,000** [30].
- One wants approval for **any** new software subscription, whatever the price [31].

| Charge | Under $200 | Under $500 | Under $1,000 |
|---|---|---|---|
| Starter monthly, $29 | Yes | Yes | Yes |
| Pro monthly, $89 | Yes | Yes | Yes |
| Starter annual, $278 | No | Yes | Yes |
| **Pro annual, $854** | No | **No** | Yes |

**On calls, lead with monthly for Pro.** Annual turns an easy $89 charge into an $854 one that may need approval. Price is also not the only gate: security review can apply at any price, and we have no SOC 2. Offline mode is the best answer to that, once the CLI is released.

**Annual discount:** keep 20%. It matches Socket. A deeper discount would give away cash before we know whether customers stay.

## Packaging changes

### Before 4 January

**1. Correct four claims on the pricing page.** I checked them against the code. This matters more than any price change, because our buyers check claims for a living.

| The page says | What the code does | Suggested wording |
|---|---|---|
| "Priority rechecks when you need a fresh review fast" | I found no priority queue. Rechecks run oldest first for everyone | Remove it, or "Email us to request a recheck" if you will do it by hand |
| "Archived policy snapshots & dated CSV/PDF audit packs" | The CSV holds verdict, check date and links. It has no quotes or archived policy text. The PDF is the browser's print view | "Dated CSV and printable watchlist export" |
| "Monthly 'All-Clear' attestation" | It means *no verdict change was recorded*. It is sent even if a tool wasn't rechecked that month | "Monthly summary of recorded verdict changes" |
| "Audit-ready evidence packs" | Same export as above | "Dated records to support your vendor review" |

The sales kit already avoids most of these. The page, its meta description and the monthly email's wording should match it.

**2. Consider raising Starter from 15 to 25 tools.** This matches PolicyWatch. Monitoring reads a shared catalog, so extra tools add almost no cost. Pro still has 75 tools, 25 watchlists and the signing features. It needs a change to the backend limit, the page and the tests, so it is your call. If it risks the date, do it in the first week.

**3. Settle recheck capacity before adding vendors.** The job rechecks at most 3 tools a day.

| Catalog size | Best-case full cycle |
|---|---|
| 87 entries today | 29 days |
| 144, if all 57 held new vendors go live | **48 days** |

The larger catalog would break the 30-day target. A changed verdict also waits for your review before an alert goes out. Raise capacity, prioritise watched tools, or state the real cycle. TermsWatch advertises daily checks, so expect the question.

**4. Decide what Pro means if the developer tools slip.** Four Pro rows are still tagged "At launch". If they aren't live, sell Pro only to agencies and larger stacks, for the 75 tools and 25 watchlists. Don't sell signing.

**5. Check the basics.** Test live checkout end to end. The fallback asks people to email. `/privacy/` still says there are no accounts and no cookies.

### In the first month

- **Reduce first-purchase risk.** PolicyWatch offers a 14-day trial, and we have none. The simplest version is a stated 30-day refund, which needs no code.
- **Define "founding pricing".** The checkout fallback uses the phrase without saying what it means. Checkout already accepts promotion codes, so either offer something specific, such as "$89 locked for 12 months for the first 20 customers", or remove it.
- **Ask every buyer** what they compared us with, and whether they needed approval.

### Test later

**Pro at $129–$149 for new customers**, once all of these are true:

- [ ] Signing, API keys and the verified report are live.
- [ ] At least 10 customers pay $89, and few object to the price.
- [ ] The export includes the vendor's quote and source.

Those thresholds are my judgement, not a benchmark. $149 a month stays under the $200 line. $149 a month on annual billing with 20% off would be about $1,430, so expect approvals.

### Don't do

- Per-seat pricing.
- An enterprise tier. We have no SSO, SOC 2 or uptime commitment to put in it.
- A paywall on the catalog or on checking a new tool.

## Lines for sales calls

**Against Vanta or Drata:**

> "Keep Vanta or Drata for running your compliance programme; PolicyPeek gives you a sourced answer on whether your AI vendors say they train on your data, by plan where we've checked it, that you can attach to your vendor review."

**Against shadow-AI suites:**

> "Those suites watch what your employees do with AI, often with minimums above $30,000 a year; PolicyPeek tells a small team what its AI vendors' own terms say about training, from $29 a month."

**Against the $29 policy monitors, which will come up:**

> "They tell you a page changed; we tell you what the vendor's terms mean for training on your data, with the exact words behind it."

Check that last line against each rival first. Some also offer AI summaries or risk scores.

| If they say | Answer |
|---|---|
| "Vanta already does this" | "It can help you ask the question. Do you have the answer for each AI vendor today, with the source? If so, you may not need us." |
| "Do you integrate with Vanta?" | "No. You export a CSV or print a report and attach it." |
| "Why not just read the policies?" | "You can. We save you doing it for each vendor, and doing it again when they change." |
| "Can you see which AI tools staff use?" | "No. If that's the main problem, look at a shadow-AI tool." |

## What would change this advice

- Opening the vendor pages and finding different prices, especially the four in section 4.
- Three or more early buyers saying $89 is trivial, or that they needed approval for it.
- Evidence that Vanta or Drata ships ready-made AI vendor verdicts by plan. That would weaken the feeder position quickly.

## Sources

Search extracts read on 25 December 2026.

1. [Vanta on AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-5ophamrbfxt44)
2. [StackScout, Vanta pricing](https://www.stackscout.net/articles/cc_20261027_172108.html). I didn't find this add-on in the AWS extract itself
3. Vendr data, cited in third-party guides such as [LeadWave](https://getleadwave.io/dossier/vanta-pricing) that came up in the same search; the exact page wasn't confirmed
4. [Vanta AI security assessment](https://www.vanta.com/resources/introducing-vantas-ai-security-assessment)
5. [Vanta, questions to ask AI vendors](https://www.vanta.com/resources/questions-to-ask-ai-vendors)
6. [Drata on AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-3xw4sjqv2pb22). A second Drata listing shows a $25,000 platform fee for 100 staff, plus $7,500 per framework
7. Vendr data, cited in third-party comparisons such as [ComplianceAIScout](https://www.complianceaiscout.com/best/trust-center)
8. [Drata TPRM agent criteria](https://help.drata.com/en/articles/14446788-legacy-tprm-agent-create-a-criteria), marked legacy
9. [Secureframe on AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-7cpg4l6nufwgq)
10. [Vendr, Secureframe](https://vendr.com/marketplace/secureframe)
11. [Scrutineer, SafeBase pricing](https://scrutineer.ai/blog/safebase-pricing)
12. Several third-party guides, including [Enzuzo](https://www.enzuzo.com/blog/onetrust-pricing-for-compliance) and [FeeGuides](https://feeguides.com/software-pricing/onetrust-pricing/). OneTrust hasn't confirmed the floor
13. [Harmonic Explore on AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-rdb3b4ogktlu2)
14. [Harmonic Explore](https://www.harmonic.security/products/explore)
15. [WitnessAI on AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-kkjvkdaqt256q)
16. [Mintive, Lasso pricing](https://www.mintive.com/blog/lasso-security-pricing) and similar guides
17. [LegalizeAI, Credo AI pricing](https://legalizeai.com/blog/credo-ai-pricing) and similar guides; the exact page for the range wasn't confirmed
18. [Credo AI vendor directory](https://www.credo.ai/ai-vendor-directory)
19. [AI Compliance Vendors, Credo AI vs Holistic AI](https://aicompliancevendors.com/compare/credo-ai-vs-holistic-ai)
20. [AppSec Santa, Prompt Security](https://appsecsanta.com/prompt-security)
21. [Socket pricing](https://socket.dev/pricing). Third parties disagree on whether there is a seat minimum
22. [Snyk plans](https://snyk.io/plans/). The minimum comes from [third-party guides](https://nexusvoidai.com/blog/snyk-pricing)
23. [FOSSA pricing](https://fossa.com/pricing/)
24. [Semgrep pricing](https://semgrep.dev/pricing/)
25. [PolicyWatch](https://policywatchhq.com/)
26. [TermsWatch](https://termswatch.getingeniousai.com/)
27. [TermDrift pricing](https://www.termdrift.com/pricing)
28. [Venpo](https://venpo.com/)
29. [Ken From Finance, card policy](https://www.kenfromfinance.com/blog/corporate-card-policy)
30. [Lattice, sample purchasing policy](https://lattice.com/templates/sample-corporate-purchasing-policy)
31. [Rho, card controls](https://www.rho.co/blog/corporate-card-controls)

**From this repo:** `frontend/src/pages/pricing.astro`, `docs/sales-kit/`, `frontend/src/lib/auditPack.ts`, `backend/src/cron.ts` (recheck limits), `backend/src/watchlistAlerts.ts` (monthly email), `backend/src/customerAuth.ts` (plan limits), `backend/src/billing.ts` (promotion codes), and the four `data-updates/2026-12-25-new-*` packages (19, 12, 17 and 9 new vendors).
