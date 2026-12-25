# Consumer vs Business vs API AI Plans: How Upgrading Changes Data Training Rules

*Published 25 December 2026 · Based on PolicyPeek's catalog as of 23 December 2026*

The same AI tool can have different training rules on different plans. ChatGPT and Claude both train on personal accounts by default unless you opt out, and both say they don't train on business or API content by default. But paying doesn't always change the rule: ChatGPT Plus and Pro follow the same rule as Free, and some team plans still train until an admin opts out.

This guide uses only what PolicyPeek has checked in each vendor's own published terms. It is not legal advice.

## Four kinds of plan

- **Consumer / free:** a personal account with no contract beyond the standard terms. This is what most PolicyPeek badges rate.
- **Paid personal:** one person paying for a better version, such as ChatGPT Plus.
- **Business / team:** a workspace the company buys and an admin controls.
- **API / SDK:** your own software calling the vendor's model.

"Paid" and "business" are not the same thing. That is the mistake that catches most buyers.

## Verdicts by plan

"Not checked separately" means PolicyPeek has no separate finding for that plan. It does not mean the plan is safe or unsafe.

| Tool | Consumer / free | Paid personal | Business / team | API / SDK |
|---|---|---|---|---|
| [ChatGPT](https://getpolicypeek.com/tools/openai.com/) | **Trains by default, you can opt out** | Not checked separately | Doesn't train on your data | Doesn't train on your data |
| [Claude](https://getpolicypeek.com/tools/claude.com/) | **Trains by default, you can opt out** | Not checked separately | Doesn't train on your data | Doesn't train on your data |
| [Recraft](https://getpolicypeek.com/tools/recraft.ai/) | **Trains by default, you can opt out** | Not checked separately | Doesn't train on your data | Doesn't train on your data |
| [Perplexity AI](https://getpolicypeek.com/tools/perplexity.ai/) | **Trains by default, you can opt out** | Not checked separately | Doesn't train on your data | Not checked separately |
| [DeepL](https://getpolicypeek.com/tools/deepl.com/) | **Trains on your data, no opt-out** | Not checked separately | Doesn't train on your data | Not checked separately |
| [JetBrains AI Assistant](https://getpolicypeek.com/tools/jetbrains.com/) | **Trains by default, you can opt out** | Doesn't train on your data | Doesn't train on your data | Not checked separately |
| [v0](https://getpolicypeek.com/tools/v0.app/) | **Trains by default, you can opt out** | Doesn't train on your data | Not checked separately | Not checked separately |
| [Windsurf](https://getpolicypeek.com/tools/windsurf.com/) | **Trains on your data, no opt-out** | Trains by default, you can opt out | Trains by default, you can opt out | Not checked separately |
| [Grammarly](https://getpolicypeek.com/tools/grammarly.com/) | **Trains by default, you can opt out** | Not checked separately | Trains by default, you can opt out | Not checked separately |
| [Notion AI](https://getpolicypeek.com/tools/notion.com/) | **Doesn't train on your data** | Not checked separately | Doesn't train on your data | Not checked separately |

## Pattern 1: business and API plans drop training

**ChatGPT.** OpenAI says: "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models." For work plans it says: "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models." So moving from Free to Plus doesn't change the default, and the consumer badge covers all three. Moving to Business does. ([ChatGPT](https://getpolicypeek.com/tools/openai.com/))

**Claude.** On personal accounts, Anthropic may train on your inputs and outputs unless you opt out in your account settings. Its commercial terms say: "Anthropic may not train models on Customer Content from Services." ([Claude](https://getpolicypeek.com/tools/claude.com/))

**Perplexity.** The training setting is on by default for Free, Pro and Max users, who can switch it off. For its Enterprise plan it says: "As a Perplexity Enterprise user, your data is never used for AI training purposes." ([Perplexity AI](https://getpolicypeek.com/tools/perplexity.ai/))

## Pattern 2: a paid personal plan changes the default

**v0** trains on Hobby and trial Pro accounts unless you opt out. On a paid Pro plan, training is off unless you opt in. ([v0](https://getpolicypeek.com/tools/v0.app/))

**JetBrains AI Assistant** says: "We do not collect Detailed code-related data from our commercial users unless explicit, informed consent has been obtained in advance." The default collection PolicyPeek recorded is for the free Non-commercial licence. ([JetBrains AI Assistant](https://getpolicypeek.com/tools/jetbrains.com/))

## Pattern 3: upgrading only buys the opt-out

**Windsurf** (now Devin Desktop) has no opt-out on its Free plan. On paid plans training still starts on, but you can turn it off. On Teams, "only an administrator can exercise the opt-out." If nobody does, the default stays. Enterprise customers are not trained on without express prior written consent. ([Windsurf](https://getpolicypeek.com/tools/windsurf.com/))

## Pattern 4: the team plan still trains by default

**Grammarly** says: "For multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on, and an admin can opt out for their entire organization." ([Grammarly](https://getpolicypeek.com/tools/grammarly.com/))

**Zapier** splits its paying customers: "Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes. All other customers may opt out at any time." ([Zapier](https://getpolicypeek.com/tools/zapier.com/))

## Pattern 5: the plan makes no difference

**Notion AI** says: "By default, neither Notion nor our AI providers use your Customer Data to train any models." PolicyPeek's notes record that training is the same on every plan. ([Notion AI](https://getpolicypeek.com/tools/notion.com/))

## What to check before you upgrade

1. **Find the exact plan name in the vendor's terms.** "Pro", "Team" and "Enterprise" can each have their own rule.
2. **Ask what the default is.** "You can opt out" means training is on until someone acts.
3. **Find out who can opt out.** On some team plans only an admin can.
4. **Look for staff on personal accounts.** A business plan doesn't cover a personal login used for work.
5. **Treat the API as its own plan.** Your product may use the API while your staff use the chat app.
6. **Keep the source link and the date.** Terms change, so record what you read and when.

You can judge your whole stack on consumer, business or API terms with the free [stack checker](https://getpolicypeek.com/stack/). If PolicyPeek hasn't checked a plan separately, the result says so.

## FAQ

### Does paying for an AI tool stop it training on my data?

Not always. ChatGPT Plus and Pro follow the same training default as ChatGPT Free. On v0, a paid Pro plan is off unless you opt in. On Windsurf, paying gives you an opt-out, but training still starts on.

### Do business AI plans train on company data?

It depends on the vendor. ChatGPT Business, Claude under Anthropic's commercial terms, and Perplexity Enterprise say they don't by default. Grammarly team accounts and Windsurf Teams start with training on, and an admin has to opt out.

### Is API data used for training?

OpenAI says it doesn't use API inputs or outputs to improve its models by default. Anthropic's commercial terms say it may not train on Customer Content. For most other tools PolicyPeek has not checked API terms separately, so read the vendor's API terms.

### What does "Not checked separately" mean?

PolicyPeek hasn't recorded a separate finding for that plan. It is a gap in our data, not a verdict. Ask the vendor or read its terms for that plan.

## Related

- [How to answer AI security questionnaires with an AI-PBOM](https://getpolicypeek.com/guides/how-to-answer-ai-security-questionnaires-ai-pbom/)
- [AI coding assistants privacy comparison](https://getpolicypeek.com/guides/ai-coding-assistants-privacy-comparison/)
- [How verdicts are made](https://getpolicypeek.com/methodology/)
