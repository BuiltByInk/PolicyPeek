# AI Coding Assistants Privacy Comparison (2026)

*Published 25 December 2026 · Based on PolicyPeek's catalog as of 30 December 2026*

Of the eight AI coding assistants compared here, Cursor, Tabnine and Sourcegraph Cody say they don't train on your code. GitHub Copilot and JetBrains AI Assistant train by default on their individual or free plans, with an opt-out. Windsurf and Replit AI train on their free plans with no opt-out. Amazon Q Developer only has a company-wide policy.

For teams the picture changes, so this page compares plan by plan. For how to opt out of each tool, and for app builders such as Lovable and Bolt.new, see [Which AI coding tools train on your code?](https://getpolicypeek.com/guides/which-ai-coding-tools-train-on-your-code/) This is not legal advice.

## Side by side, by plan

"Not checked separately" means PolicyPeek has no separate finding for that plan. The first verdict is the one on the tool's badge.

| Assistant | Badge (consumer / free) | Paid personal | Business / team | Last verified |
|---|---|---|---|---|
| [Tabnine](https://getpolicypeek.com/tools/tabnine.com/) | **Doesn't train on your data** | Not checked separately | Doesn't train on your data | 2026-10-24 |
| [Sourcegraph Cody](https://getpolicypeek.com/tools/sourcegraph.com/) | **Doesn't train on your data** | Not checked separately | Doesn't train on your data | 2026-11-30 |
| [JetBrains AI Assistant](https://getpolicypeek.com/tools/jetbrains.com/) | **Trains by default, you can opt out** | Doesn't train on your data | Doesn't train on your data | 2026-12-30 |
| [GitHub Copilot](https://getpolicypeek.com/tools/github.com/) | **Trains by default, you can opt out** | Trains by default, you can opt out | Doesn't train on your data | 2026-12-30 |
| [Windsurf (now Devin Desktop)](https://getpolicypeek.com/tools/windsurf.com/) | **Trains on your data, no opt-out** | Trains by default, you can opt out | Trains by default, you can opt out | 2026-12-12 |
| [Cursor (now the Grok Build desktop app)](https://getpolicypeek.com/tools/cursor.com/) | **Doesn't train on your data** | Not checked separately | Doesn't train on your data | 2026-12-30 |
| [Replit AI](https://getpolicypeek.com/tools/replit.com/) | **Trains on your data, no opt-out** | Trains on your data, no opt-out | Trains by default, you can opt out | 2026-12-27 |
| [Amazon Q Developer](https://getpolicypeek.com/tools/amazon.com/) | **Company-wide policy** | Not checked separately | Not checked separately | 2026-11-21 |

## Assistants that say they don't train on your code

**Tabnine** says: "Tabnine does not train on your code." ([Tabnine](https://getpolicypeek.com/tools/tabnine.com/))

**Sourcegraph Cody** says: "No, Cody does not train on your code unless you provide permission." The notice PolicyPeek recorded names Cody Enterprise and Cody Pro teams, so check the terms if you use another plan. ([Sourcegraph Cody](https://getpolicypeek.com/tools/sourcegraph.com/))

## Assistants where the plan decides

**Cursor.** Its terms cover every plan: "ANYSPHERE WILL NOT USE CONTENT TO TRAIN, OR ALLOW ANY THIRD PARTY TO TRAIN, ANY AI MODELS, UNLESS YOU’VE EXPLICITLY AGREED TO THE USE OF CONTENT FOR TRAINING." Check the setting as well. For business teams, "Privacy Mode is enabled by default for all team members." With Privacy Mode off, Cursor's data-use page says it may use code to train its models, and no page we read says whether it starts on for individual accounts. ([Cursor](https://getpolicypeek.com/tools/cursor.com/))

**JetBrains AI Assistant.** The training default PolicyPeek recorded is for the free Non-commercial licence, which has an opt-out in the product settings. For companies, JetBrains says collecting detailed code-related data "is disallowed by default and can only be enabled by a company admin." ([JetBrains AI Assistant](https://getpolicypeek.com/tools/jetbrains.com/))

**GitHub Copilot.** The badge covers Copilot Free, Pro, Pro+ and Max, which GitHub can use for training unless you turn that off in Copilot settings. GitHub also says: "GitHub does not use Copilot Business or Copilot Enterprise customer data to train AI models." GitHub's Copilot terms say prompts on the business plans are deleted once suggestions are generated "and are not used for any other purpose", so PolicyPeek rates those plans Doesn't train on your data. ([GitHub Copilot](https://getpolicypeek.com/tools/github.com/))

**Windsurf.** The Free plan has no opt-out. Paid plans also start with training on, but can turn it off, and on Teams only an administrator can. For Enterprise, the vendor says: "we will never train on your data without your express prior written consent." ([Windsurf](https://getpolicypeek.com/tools/windsurf.com/))

**Replit AI.** The badge covers the free plan. Replit's model improvement page says: "We use content you provide, including your prompts, instructions, context, and responses generated for you, to help develop and improve our models and AI features." It offers the opt-out to Pro users only. The [agreement PolicyPeek checked for its business plan](https://replit.com/pro-agreement) also has training on by default, and says "Customers can opt out of the use of Customer Content to develop, train, and improve models and AI Features through the settings page." ([Replit AI](https://getpolicypeek.com/tools/replit.com/))

## An assistant without a product-specific answer

**Amazon Q Developer** is rated Company-wide policy. The policy text is shared across Amazon products, so PolicyPeek doesn't give this product a training verdict. ([Amazon Q Developer](https://getpolicypeek.com/tools/amazon.com/))

## Questions to ask before you choose

1. **Which plan will developers really use?** A business plan doesn't cover a personal account on the same laptop.
2. **Is training off by default, or does someone have to turn it off?** On Windsurf Teams, an admin has to turn it off.
3. **Can an admin enforce the setting?** Check this before you rely on a per-user switch.
4. **What does the vendor say about retention and DPAs?** PolicyPeek doesn't have these for most coding assistants. Ask for them in writing.

You can compare your own set of tools on business or API terms with the free [stack checker](https://getpolicypeek.com/stack/).

## FAQ

### Which AI coding assistants don't train on your code?

Cursor, Tabnine and Sourcegraph Cody say they don't. For Cursor, that is unless you explicitly agree. For Cody, the notice PolicyPeek recorded covers Cody Enterprise and Cody Pro teams.

### Is Cursor safe for company code?

PolicyPeek doesn't rate safety. On training, Cursor says Privacy Mode is on by default for teams and keeps code out of training. Its terms rule out training on any account unless you explicitly agree. For individual accounts Privacy Mode's starting setting isn't stated, so check it yourself.

### Does GitHub Copilot Business train on our code?

GitHub says it doesn't use Copilot Business or Copilot Enterprise customer data to train AI models. Its Copilot terms say prompts are used only to generate suggestions, so PolicyPeek rates the business plans Doesn't train on your data.

### Does Windsurf train on code on paid plans?

Yes by default, but paid plans can opt out. On Teams only an administrator can do it. Enterprise customers are not trained on without their express prior written consent.

## Related

- [Consumer vs business vs API plans](https://getpolicypeek.com/guides/consumer-vs-business-vs-api-ai-plans/)
- [How to answer AI security questionnaires with an AI-PBOM](https://getpolicypeek.com/guides/how-to-answer-ai-security-questionnaires-ai-pbom/)
- [All AI coding tools](https://getpolicypeek.com/categories/coding/)
