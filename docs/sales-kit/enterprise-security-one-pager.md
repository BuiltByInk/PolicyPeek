> **Internal: delete this box before you send it.** Written from the code on 24 December 2026.
>
> - Send it only when the tools are live (runbook steps 1 to 10) and the extension is published. Until then, remove what isn't.
> - `/privacy/` must describe accounts first. It still says "There are no accounts" and "sets no cookies".
> - The row on domains that aren't in our catalog describes PR 154 and matches the `/privacy/` text in PR 157. Check that both are
>   live, and change this row if either changes.
> - Confirm the "What we don't have" list. It is based on finding no record of these in the repo.
> - "Zero telemetry" is true of the CLI, the Action, the MCP server and the editor extension. The website counts page views,
>   so don't use the phrase for PolicyPeek as a whole.

# How does PolicyPeek handle our code and data?

**Your code is scanned on your own machine and is never sent to us.** By default we receive the domain names of the AI
vendors found and the plan you're judging them on. In offline mode we receive nothing.

## What PolicyPeek does

It finds the AI vendors a repo references and shows what each one's published policy says about training on your data.
The catalog covers 86 AI tools.

## What leaves your machine

| You use | What is sent to PolicyPeek |
|---|---|
| CLI, GitHub Action or local MCP server, **offline** | Nothing |
| CLI, GitHub Action or local MCP server, default | Vendor domains and the plan type, such as `api_sdk` |
| VS Code, Cursor or Windsurf extension | Nothing. An optional daily update downloads one public file |
| Remote MCP server | What your agent asks about, such as vendor domains. It can't scan local files |
| Asking us to check a new tool | That tool's domain and policy address |
| Signing an AI-PBOM (optional, Pro) | The whole list: project name, repository, file paths, package names and vendor facts |

As with any web request, our host, Cloudflare, sees the sender's IP address and may keep it briefly in security logs. The Action also posts results to your own GitHub pull request.

## What is never sent

- **Source code.** Source files are read locally to find known AI API addresses.
- **Secret values.** Real `.env` files are never opened. In templates such as `.env.example`, only well-known key names are
  kept. `.tfvars` and Terraform state files are not read.
- **Telemetry.** The CLI, Action, MCP server and editor extension contain no usage tracking.

You can check this. The client code is open source (MIT): https://github.com/BuiltByInk/PolicyPeek. Or
install it with `npm install -g policypeek`, turn the network off, and run `policypeek scan --offline`.

## How verdicts are made

1. **An AI model extracts facts** from the vendor's published policy. It only sees public policy text, never your data, and it
   doesn't choose the verdict.
2. **Fixed rules set the verdict.** The same facts always give the same result.
3. **A person reviews the cases that need it,** such as a changed verdict or a good verdict for a new tool. Others publish
   automatically.

**Evidence:** every entry links to its source and shows when it was last checked. Of the 74 definite training verdicts, 73
have the vendor's own words stored behind them. The other 13 entries say the policy is unclear, is company-wide, or isn't
for an AI tool.

## Signed AI-PBOMs

An AI-PBOM is a JSON list of the AI vendors in a project. With Pro, PolicyPeek can sign it using Ed25519.

- **Before signing,** our server recalculates every vendor fact from its own catalog. If they differ, it refuses.
- **Anyone can verify it** with `npx policypeek verify`, using our published public key. A changed document fails.
- **It proves** that PolicyPeek signed those vendor facts, and that the document hasn't changed since.
- **It doesn't prove** that the scan found every vendor, or that anyone complies with a law.

## What we store

| Data | When | Kept |
|---|---|---|
| Lookups of vendors in our catalog, and scan results | Never. They are answered from the catalog and not saved | – |
| Lookups of domains that aren't in our catalog | Counted, so we know which tools to add next: the main domain (`example.com`, not `app.example.com`), how many times it was asked about, and the first and last dates. No IP address, account or key, and no record of who asked | About 14 days if asked about once, otherwise about 90 days after the last request |
| AI-PBOMs sent for signing | Never. The signed document is returned to you | – |
| IP address (for IPv6, the network part) and date, in our database | Only when someone asks for a new tool to be checked for free | Deleted early the next day (UTC) |
| Email, sign-in sessions, watchlists, alert settings, billing IDs | Paid accounts | [Retention period: Elliot to decide] |
| API keys | Pro | As a SHA-256 hash. The key itself is shown once. You can revoke it at any time |

**Providers:** Cloudflare (hosting), Anthropic (reads public policy text only), Proton (our mailbox). For paid accounts,
Stripe (payments) and Resend (email).

## What we don't have

- SOC 2 or ISO 27001 certification
- An independent penetration test
- Single sign-on or an uptime commitment

PolicyPeek is run by one person in the UK. If that rules out the hosted service, the free tools still work offline.

## Limits of the results

- Results describe what vendors publish. They can't see your contract, your settings or a vendor's actual practice.
- API terms have been checked separately for 4 vendors, and at least one paid, business or API plan for 18. Otherwise the
  result shows the consumer verdict and says so.
- The scanner recognises 65 of the 86 AI tools in code. It can't see tools people use only in a browser.
- This is information, not legal advice or a certificate of compliance.

**Questions or security reports:** hello@getpolicypeek.com. We aim to acknowledge security reports within 72 hours.
