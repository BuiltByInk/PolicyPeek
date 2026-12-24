# Launch posts

Drafts for Elliot to post by hand. Nothing here has been posted.

## Before you post

**Hold the posts until the tools are live.** On 24 December 2026 the npm packages, API v2, MCP server and editor
extension were not released, and `/developers/` says so. The posts are written for the day they are.

- [ ] `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md` steps 1 to 10 are done, and the "Not released yet" notice is gone.
- [ ] `npx policypeek scan` works on a computer that has never seen this repo.
- [ ] `npx policypeek lookup deepseek.com` no longer crashes. It does in the current build (`unexpected problem: TypeError`).
- [ ] GitHub Action: `BuiltByInk/policypeek-action` is public, has a `v1` tag, and has passed on a real pull request. The r/devops
      post uses `BuiltByInk/policypeek-action@v1`, which doesn't exist until you follow
      `docs/action-repo-template/PUBLISHING.md` (added by PR 158).
- [ ] Editor extension: if it isn't in the VS Code Marketplace and Open VSX yet, delete the lines marked **[extension]**.
- [ ] Pro: if checkout isn't on, delete the lines marked **[Pro]**.
- [ ] `/privacy/` describes accounts and cookies. Today it says there are none, which stops being true once people can sign in.
- [ ] You have read each community's current rules on self-promotion. They were not checked for this draft.
- [ ] Every first-person line is true for you. They are drafts of your voice, so change any that aren't.
- [ ] The counts below still match. Refresh them from the repo root:

```bash
node -e 'const t=require("./frontend/data/tools.json"),c={};for(const x of t)c[x.compliance_status]=(c[x.compliance_status]||0)+1;console.log(t.length,c)'
```

### The numbers used here

From `frontend/data/tools.json` and the CLI's bundled catalog, 24 December 2026:

| Fact | Count |
|---|---|
| Entries in the catalog | 87 (86 AI tools and 1 site that isn't an AI tool) |
| Doesn't train on your data | 24 |
| Trains by default, you can opt out | 30 |
| Trains on your data, no opt-out | 20 |
| Policy unclear | 9 |
| Company-wide policy, so no product verdict | 3 |
| Definite training verdicts with the vendor's own words stored behind them | 73 of 74 |
| Vendors with at least one plan checked separately (business, paid or API) | 18 |
| Vendors with API terms checked separately | 4 |
| Vendors the scanner can recognise from a package, key name, API host or MCP server | 65 of 86 |

Don't use Supabase or Cohere as examples yet. Corrections to both verdicts are prepared but not applied
(`data-updates/2026-12-24-supabase-cohere-verdicts/`). The totals above stay the same when they are.

## Show HN

**Title** (keep it under 80 characters):

> Show HN: PolicyPeek – find AI vendors in a repo and what their policies say

**URL:** `https://github.com/BuiltByInk/PolicyPeek`

**First comment:**

> Hi HN. I'm Elliot. I wanted a quicker way to answer a simple question: does this AI tool train on what I send it?
> The answer is often public, but it's in a different document for each vendor, and it can depend on your plan.
>
> PolicyPeek is a CLI that looks through a repo for AI vendors (package manifests, env templates, Dockerfiles, GitHub
> workflows, Terraform, MCP configs, API hosts in source) and shows what each one's published policy says about training:
>
>     npx policypeek scan --offline
>
> With `--offline` the tool makes no network requests of its own. Without it, it sends the vendor domains it found and the plan you're
> judging them on, not your code. It never opens a real `.env`. MIT licensed.
>
> How a verdict is made: an LLM reads the policy and pulls out facts, such as "trains by default" and "has an opt-out". It
> doesn't choose the verdict. A plain function does that, with the same rules for every vendor. You can read it in
> `backend/src/rules.ts`. Some results are published automatically and others wait for me to check them.
>
> There are 86 AI tools in the catalog today. By their consumer terms, 24 say they don't train on your data, 30 train by
> default but offer an opt-out, and 20 train with no opt-out I could find. The other 12 are unclear or only have a
> company-wide policy.
>
> What it can't do:
>
> - The catalog is small, and the scanner can only recognise 65 of the 86.
> - I've checked API terms separately for only 4 vendors. For the rest it shows the consumer verdict and says so.
> - It reads what vendors publish. It can't see your contract, your settings or what a vendor really does.
> - It isn't legal advice, and passing a preset isn't a compliance finding.
>
> The CLI and public catalog are free. **[Pro]** A paid plan adds watchlists, API keys and signed reports.
>
> If you think a verdict is wrong, please tell me which one. Every tool page links to its source.

**If asked:**

| Question | Answer |
|---|---|
| Why use an LLM at all? | To find the relevant sentences in long documents. It can misread them, which is why the quote and source are shown and why a changed verdict waits for a person. |
| Isn't this just a lookup table? | Mostly, yes. The work is in the sourced table, keeping it current, and matching it to what's in your repo. |
| Will it go out of date? | It can. Each entry shows when it was last checked. The service rechecks up to 3 tools a day, starting with those last confirmed more than 30 days ago. |
| Does it prove a vendor doesn't train? | No. It shows what the vendor says. |

Don't ask anyone to upvote or comment.

## Reddit

Post on different days, stay to answer, and say you made it.

### r/devops

**Title:** I made a CI check that flags new AI vendors in a pull request (free, MIT)

> I wanted to know when a pull request adds a new AI vendor, before it's merged, so I built a CLI and a GitHub Action for it.
>
> It reads package manifests, Dockerfiles, compose files, workflow files, Terraform, env templates and MCP configs. It then
> compares the vendors it finds with a catalog of what their policies say about training on customer data. Exit code 0 is a
> pass, 1 is a fail and 2 means it couldn't run.
>
>     - uses: actions/checkout@v4
>       with:
>         fetch-depth: 0
>     - uses: BuiltByInk/policypeek-action@v1
>       with:
>         offline: true
>
> - By default it fails only on vendors that train on your data with no opt-out. There are two stricter presets.
> - It posts one comment on the pull request and updates it on each run. It can also write SARIF for code scanning.
> - `offline: true` uses the catalog bundled with the action and contacts no PolicyPeek server.
> - It never opens a real `.env`, and reads only the key names in env templates.
> - `@v1` gets updates. For a fixed version, pin a full commit SHA.
>
> Limits: 86 AI tools in the catalog, and it can recognise 65 of them in a repo. It finds vendors named in files, not ones
> someone uses in a browser.
>
> Which files would you want it to read that it doesn't?

### r/cybersecurity

**Title:** I built an open-source scanner that lists the AI vendors in a repo, with the policy quote behind each one

> I made this, so treat it as self-promotion. The CLI is free and MIT licensed.
>
> It answers two inventory questions: which AI vendors does this codebase reference, and what do they say about training on
> customer data? Results come out as text, JSON, SARIF or an AI-PBOM, which is my name for a JSON list of the AI vendors in
> a project.
>
> Design choices you may want to pick apart:
>
> - The scan runs locally. With `--offline` the tool makes no network calls. By default it sends vendor domains and the plan name.
> - Real `.env` files are never opened. It doesn't follow symlinks or read `.tfvars` or Terraform state.
> - An LLM extracts facts from policies, but fixed rules set the verdict.
> - **[Pro]** Reports can be signed with Ed25519. Before signing, the server recalculates every vendor fact from its own
>   catalog and refuses if they don't match. The signature doesn't prove the scan found everything.
>
> What it isn't: a DLP tool, a shadow-IT monitor or an assessment of a vendor's security. It reports what vendors publish.
>
> I'd value criticism of the threat model: https://github.com/BuiltByInk/PolicyPeek

### r/SaaS

**Title:** I catalogued what 86 AI tools say about training on your data. Here's the split

> I'm building PolicyPeek, which records what AI tools' own policies say about training on customer data. The split so far,
> on consumer terms:
>
> - 24 say they don't train on your data
> - 30 train by default, but you can opt out
> - 20 train, and I found no opt-out
> - 9 are unclear
> - 3 only have a company-wide policy, so I don't rate the product
>
> This is the set of tools I've looked at, not a sample of the whole market, so please don't quote it as one.
>
> The plan matters too. OpenAI, for example, says individual ChatGPT content may be used for
> training, but Business, Enterprise, Edu and API content isn't by default.
>
> If you sell software, it's worth checking that your own policy answers this clearly. Nine didn't.
>
> The list is free, with a source for each tool: https://getpolicypeek.com/tools/ (not legal advice)
>
> How do you answer customers who ask which AI vendors see their data?

## Product Hunt

Check the current length limits in the form.

**Name:** PolicyPeek

**Tagline:** See which AI vendors in your repo train on your data

**Description:**

> Scan a repo for AI vendors and see what each one's published policy says about training on your data, with sources. Free
> CLI, GitHub Action and public catalog. Scans run on your machine. Not legal advice.

**Maker comment:**

> Hi, I'm Elliot, and I build PolicyPeek on my own.
>
> AI tools publish whether they train on your data, but finding the answer takes time, and it can differ between the free
> plan and the API. PolicyPeek puts those answers in one place and checks your code against them.
>
> **Free:** the CLI, the GitHub Action, the MCP server and a catalog of 86 AI tools.
> **[extension]** There's also an extension for VS Code, Cursor and Windsurf that underlines AI SDKs as you add them.
> **[Pro]** **Pro, $89 a month:** watchlists for up to 75 tools, email and Slack alerts when a verdict changes, API keys and
> signed reports.
>
> It's early. The catalog is small, and API terms have been checked separately for only 4 vendors. When a plan hasn't been
> checked, the result says so.
>
> Which tool should I add next?

## LinkedIn

> Does the AI tool your team added last week train on your data?
>
> The vendor has probably published the answer. It may also be different for the free plan, the business plan and the API.
>
> I built PolicyPeek to make that quicker to check. You run one command in a repo. It lists the AI vendors it finds and what
> each one's policy says about training, with a link to the source.
>
> Of the 86 AI tools in the catalog today, on consumer terms:
> • 24 say they don't train on your data
> • 30 train by default, but you can opt out
> • 20 train, with no opt-out I could find
> • 12 are unclear or only have a company-wide policy
>
> The scan runs on your machine, and offline mode sends us nothing. The CLI and catalog are free.
>
> It reports what vendors publish. It can't see your contract, and it isn't legal advice.
>
> If your team keeps a list of AI vendors by hand, I'd like to hear how: https://getpolicypeek.com/developers/

## X thread

Each post is under 280 characters.

**1**

> Does that AI SDK train on your data?
>
> I built a free CLI that finds the AI vendors in your repo and shows what each one's published policy says.
>
> npx policypeek scan --offline

**2**

> The catalog has 86 AI tools today. On consumer terms:
>
> 24 say they don't train on your data
> 30 train by default, with an opt-out
> 20 train, with no opt-out I could find
> 12 are unclear or company-wide only

**3**

> The plan matters.
>
> OpenAI says content from individual ChatGPT plans may be used for training. For ChatGPT Business, Enterprise, Edu and the API, it says it isn't by default.
>
> PolicyPeek shows both, with the source.

**4**

> The scan runs on your machine. It never opens a real .env file.
>
> By default it sends the vendor domains it found and your plan type. With --offline it sends us nothing.

**5**

> An AI model pulls facts out of the policy. It doesn't pick the verdict. Fixed rules do that, the same way for every vendor.
>
> The code is open, so you can read the rules.

**6**

> Limits: it's a small catalog, and I've checked API terms separately for only 4 vendors so far. The rest show the consumer verdict and say so.
>
> It isn't legal advice.

**7**

> Try it, and tell me what's wrong or missing:
> https://getpolicypeek.com/developers/

## Rules for any edit

- Use the site's labels: "Doesn't train on your data", not "compliant" or "safe".
- Say "their policy says", not "they do".
- No user numbers, customers, ratings or time saved. There are none to cite.
- Don't say every verdict is checked by a person.
