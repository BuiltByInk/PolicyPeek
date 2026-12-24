# Outbound templates

Short sequences for three kinds of buyer. Nothing here has been sent.

## Before you send

- [ ] The tools are live: see "Before you post" in `launch-posts.md`. Until then these emails point at commands that don't run.
- [ ] **Fix the privacy notice first.** `/privacy/` says PolicyPeek emails only role addresses, never a named person's own
      address, and that its emails "are enquiries, not marketing". It is describing the policy enquiry emails, but sales
      email to a named CTO would sit badly beside it. Add a section on sales email.
- [ ] Check the rules on marketing email where each recipient is. They differ by country and type of business, and this
      file doesn't cover them.
- [ ] Pro checkout works. If it doesn't, stop at the free tool.

## How to use them

- Write to one person at a time, with a real reason. If you can't fill in the brackets truthfully, don't send it.
- Two emails, or one connection note and one message. Then stop.
- If someone says stop, reply once to confirm, and don't contact them again on any channel.
- No tracking pixels or link tracking. A privacy product shouldn't use them.
- **Opener from a public repo:** use it only after running the scan yourself. Say "references", not "uses". Never write to
  someone about a possible weakness as a sales hook.

## What you can offer

| | What it is | Price |
|---|---|---|
| **Free** | CLI, GitHub Action, MCP server, public catalog. Editor extension once it's published | $0, no account |
| **Pro** | Watchlists for up to 75 tools across 25 workspaces, email and Slack alerts, up to 5 API keys, signed AI-PBOMs | $89 a month, or $854 a year |

**Be exact about these.** The code does less than the pricing page suggests:

| Say | Don't say |
|---|---|
| "An alert when a tool's published verdict changes" | "An alert for any policy edit" or "with exact clause diffs" |
| "A monthly summary of recorded verdict changes" | "Proof that nothing changed" |
| "Up to 3 tools are rechecked a day, longest overdue first" | "Your stack is checked every night" |
| "You can save a private DPA link with a tool" | "We monitor your private DPA" |
| "A signed list of the AI vendors found, with their published terms" | "A compliance certificate" |

An **AI-PBOM** is a JSON list of the AI vendors in a project. Explain it the first time you use the term.

---

## A. Startup CTO or VP of Engineering

**What they care about:** answering customer questions quickly, without slowing the team down.

### Email 1

**Subject:** AI vendors in your repo

> Hi [first name],
>
> [One true sentence on why them, such as: I saw you shipped an AI feature in [product] last month.]
>
> When a customer asks which AI vendors see their data, and whether those vendors train on it, how do you answer today?
>
> I built a free command-line tool for that. Run this in a repo:
>
>     npx policypeek scan --offline
>
> It lists the AI vendors it finds and what each one's published policy says about training, with sources. It runs on your
> machine, and with `--offline` it sends us nothing.
>
> If it misses a vendor you use, I'd like to know.
>
> Elliot
> PolicyPeek, https://getpolicypeek.com
>
> Not relevant? Reply "stop" and I won't write again.

### Email 2, a week later

**Subject:** Re: AI vendors in your repo

> Hi [first name],
>
> One follow-up, then I'll leave it.
>
> If the scan was useful, `npx policypeek report --out AI-PRIVACY.md` turns it into a page you can commit or send to a
> customer. The GitHub Action can also flag a new AI vendor in a pull request. Both are free.
>
> If customers want something they can check themselves, Pro ($89 a month) signs the list, so they can see it came from
> PolicyPeek and hasn't been changed. It also alerts you when a vendor's verdict changes.
>
> Would a 10-minute look at it on your own stack help?
>
> Elliot

### LinkedIn

**Connection note:**

> Hi [first name], I build a free CLI that lists the AI vendors in a repo and what their policies say about training on your data. I'd value a CTO's view on it.

**Message, once they accept:**

> Thanks for connecting. The command is `npx policypeek scan --offline`. It runs locally and sends us nothing. How do you keep
> track of AI vendors today: a spreadsheet, a review step, or not yet?

---

## B. CISO or Security Engineer

**What they care about:** an accurate inventory, and not adding another risky tool.

### Email 1

**Subject:** An inventory of AI vendors from code

> Hi [first name],
>
> [One true sentence on why them.]
>
> I've built an open-source scanner that lists the AI vendors a repo references, from manifests, Dockerfiles, workflows,
> Terraform and MCP configs, with what each vendor's policy says about training on customer data.
>
> You'll want to know what it does with your code:
>
> - The scan is local. With `--offline`, the tool makes no network calls.
> - By default it sends only vendor domains and the plan type.
> - It never opens a real `.env` file.
> - It writes SARIF, so results can go into GitHub code scanning.
>
> The source is at https://github.com/BuiltByInk/PolicyPeek. It covers 86 AI tools and can recognise 65 of them in code,
> so it won't replace your vendor list. It may show you what's missing from it.
>
> Is that a gap for you, or already covered?
>
> Elliot
>
> Not relevant? Reply "stop" and I won't write again.

### Email 2, a week later

**Subject:** Re: An inventory of AI vendors from code

> Hi [first name],
>
> Last note from me. If you try it on one repo, `--preset api-zero-training` is the useful one. It fails on any vendor that
> trains by default, even if there's an opt-out.
>
> Teams that need a record can use Pro ($89 a month). It signs the vendor list with Ed25519, and anyone can check the
> signature with the free CLI. Signing does send the list to us, including file paths and package names. The signature covers
> the vendor facts. It doesn't prove the scan found everything.
>
> I can send a one-page summary of how we handle data. Would that help?
>
> Elliot

### LinkedIn

**Connection note:**

> Hi [first name], I built an open-source scanner that lists the AI vendors referenced in a repo. It runs locally. I'd like a security engineer's criticism of it.

**Message, once they accept:**

> Thanks for connecting. The part I'd most like challenged is what leaves the machine: vendor domains and the plan type by
> default, and nothing with `--offline`. Would that pass your review, or is something missing?

---

## C. Data privacy, DPO or legal

**What they care about:** the source, the date and the exact wording. They may not run a CLI, so lead with the catalog.

### Email 1

**Subject:** What AI vendors' policies say about training

> Hi [first name],
>
> [One true sentence on why them.]
>
> I run PolicyPeek, a free catalog of what AI tools' own policies say about training on customer data. Each of the 86 tools
> has a link to its source and the date we last checked. No account is needed: https://getpolicypeek.com/tools/
>
> There's also a free command your engineers can run to list the AI vendors in your code, which you could compare with your
> own register: `npx policypeek report --offline`
>
> It reports what vendors publish. It isn't legal advice, and it doesn't replace reading the contract.
>
> Is there a vendor you'd expect to see that isn't there?
>
> Elliot
>
> Not relevant? Reply "stop" and I won't write again.

### Email 2, a week later

**Subject:** Re: What AI vendors' policies say about training

> Hi [first name],
>
> One follow-up, then I'll stop.
>
> If you'd rather not recheck vendors by hand, Pro ($89 a month) watches a list of up to 75 tools. It emails you when one's
> published verdict changes, sends a monthly summary, and exports the list as CSV.
>
> Two limits to know first. It follows training terms on published pages, not your signed agreements. And we've recorded
> whether a DPA is offered for only a few vendors so far. The rest say "not on file".
>
> Would it help if I set up a list for five of your vendors, so you can see what it shows?
>
> Elliot

### LinkedIn

**Connection note:**

> Hi [first name], I keep a free, sourced catalog of what AI tools' policies say about training on customer data. I'd value a privacy professional's view.

**Message, once they accept:**

> Thanks for connecting. This is the catalog: https://getpolicypeek.com/tools/. If you see an entry you'd read differently,
> please tell me. Those corrections help most.

---

## From free to Pro

Wait for one of these before you mention Pro in a conversation:

| They say | You say |
|---|---|
| "A customer wants proof" | Pro signs the list. Your customer can check it with the free CLI or on our website. |
| "How would we know if a vendor changes its terms?" | Put them on a watchlist. You get an alert when the published verdict changes. |
| "We want signed reports from CI" | You need a Pro API key for that. The scan itself stays free. |
| "We look after several clients" | Pro has 25 workspaces, with 75 tools in total. |
| None of these | Leave them on the free tool, and ask what's missing. |

## Common replies

| Reply | Answer |
|---|---|
| "Are you SOC 2 certified?" | No. Offline mode sends us nothing, which may make the question simpler. Send the one-pager. |
| "Does passing mean we're GDPR compliant?" | No. `strict-gdpr` is the name of a strict preset, not a legal finding. |
| "Who else uses it?" | It's new, and I don't have customers I can name. [Update when that changes, with their permission.] |
| "Your verdict on us is wrong" | Thank them, ask for the page that shows it, and recheck the source. Never offer a better verdict for payment. |
