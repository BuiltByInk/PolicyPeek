# Recheck of three published verdicts, 24 December 2026

Prompted by tier facts wave 2. All pages were read live on 24 December 2026. The basis
is the free plan, per the 18 August 2026 ruling recorded in
`research/deep_dive_amazonq_speechify_deepl.md`. **Nothing has been changed on the
site or in D1.** Each change needs Elliot's approval.

| Tool | Published | Facts found | `computeVerdict()` gives | Recommendation |
|---|---|---|---|---|
| Supabase | `not_compliant` | does not train without written consent | `compliant` | Change |
| Cohere | `compliant` | free trial data improves its models, no opt-out stated | `not_compliant` | Change |
| Bolt.new | `compliant_with_caveats` | trains by default, opt-out on any plan | `compliant_with_caveats` | Keep |

## Supabase: the red verdict is wrong

The published quote is from the privacy notice and only says Supabase collects AI tool
queries. The same section says they are used "to assess the performance of the chatbot
tool and improve the Service". It does not mention training.

The terms do (https://supabase.com/terms, section 8b):

> To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase's provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer's AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer's prior written consent.

The clause has no plan limit. The pricing page lists Free, Pro, Team and Enterprise.
The rest of the terms and the supplemental terms were read and contain no exception.
`research/tool_sources.json` already named this clause on 21 December, but the entry was
auto-published from the privacy notice alone.

Also affected: `frontend/src/guides/which-ai-coding-tools-train-on-your-code.md` says in
seven places that Supabase trains with no opt-out (lines 5, 17, 39, 67, 78, 92 and 128;
line 67 is the dated update note).

## Cohere: the green verdict covers the wrong product

The published quote is about private and third-party cloud deployments, where Cohere never
sees the data. For free trial accounts the same page (https://cohere.com/privacy) says:

> We may use this input and output data to conduct research and development. This includes analyzing usage trends and using inputs/outputs to improve the performance and safety of Cohere Products.

Its legal bases table (section 10.2) is more explicit:

> Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the performance and safety of our AI models.

No opt-out for trial accounts was found. The opt-out toggle is described for "Enterprise
customers", meaning accounts with a payment card on file.

**Judgement call:** on the free plan rule this is `not_compliant`. Two points against:
the page says "improve ... our AI models", not "train", and Cohere says its products are
not for personal use. Rating the paid platform instead would give
`compliant_with_caveats`. Neither reading supports `compliant`.

## Bolt.new: no change

The published summary already says EEA, UK and Swiss accounts are excluded from
training. The wave 2 note was wrong to list this one for a recheck. One gap: the
structured facts have no opt-out method. The policy gives one: account settings, or
privacy@stackblitz.com (https://stackblitz.com/privacy-policy, section 5C).
