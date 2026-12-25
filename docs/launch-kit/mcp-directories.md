# Glama, Smithery and PulseMCP

Publish to the official registry first. Glama says servers published there need no separate submission.

## Shared copy

**Name:** PolicyPeek

**One line:** What AI vendors' published policies say about training on your data, with quotes and sources.

**Description:**

> PolicyPeek lets a coding agent check what an AI vendor's published policy says about training on user data, before
> it adds that vendor's SDK, API or MCP server. Answers come with the vendor's own words, a link to the source and the
> date it was checked.
>
> A plan that hasn't been checked separately is marked as such, and a vendor that isn't in the catalog gets no verdict.
> Based on what vendors publish. Informational only, not legal advice.

**Categories:** developer tools, security, compliance (pick the closest on offer)

**Links:** https://getpolicypeek.com/developers/ · https://github.com/BuiltByInk/PolicyPeek · https://getpolicypeek.com/privacy/

**Install (local):** `npx -y @policypeek/mcp` (Node 22 or newer)

**Remote (Streamable HTTP):** `https://mcp.getpolicypeek.com/mcp`

| Tool | What it does | Key |
|---|---|---|
| `lookup_tool` | One vendor's verdict, quotes, opt-out and sources | No |
| `audit_stack` | Checks a list of vendors against a policy | No |
| `compare_tools` | Compares 2 to 6 vendors on one plan | No |
| `get_opt_out_guide` | Opt-out steps and the vendor's link | No |
| `search_safe_alternatives` | Vendors in the same category that say they don't train on your data | No |
| `find_compliant_alternatives` | Same, but only vendors whose terms for your plan were checked, with DPA status | No |
| `compare_plans` | One vendor's free, paid personal, business and API plans side by side | No |
| `get_policy_changes` | Recent published changes | No |
| `submit_tool_check` | Asks for an unrated vendor to be checked | Pro key on the remote server only |
| `issue_pbom_attestation` | Signs a list of the AI vendors in a project (AI-PBOM) | Pro key |
| `scan_local_repo` | Finds AI vendors in a local repo | No. Local server only |

**If asked about data:**

> Lookups send vendor domains and the plan. `scan_local_repo` runs on your machine, never opens `.env`, and never sends
> source code or secret values. Submitting a check sends the vendor's domain and policy address. Signing sends the whole
> AI-PBOM, file paths included. The remote server passes your API key to the PolicyPeek API and doesn't store it.

**If asked about limits:** the remote server allows about 60 requests a minute per IP address.

## Glama

Glama usually picks the server up from the registry. To claim it, sign in with GitHub as BuiltByInk. A `glama.json`
file is only needed for repositories owned by an organisation, and this one belongs to a user account.

## Smithery

Reported route: sign in at smithery.ai/new and enter the remote address. Smithery then reads the tool list from the
server. No key is needed for that.

## PulseMCP

Its submission form was reported closed in September 2026, with a pointer to the official registry. Check
pulsemcp.com/submit a week or two after publishing there.
