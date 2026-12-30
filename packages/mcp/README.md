# @policypeek/mcp

An MCP server that tells coding agents what AI vendors' published policies say about
training on your data, with quotes and sources.

```json
{
  "mcpServers": {
    "policypeek": { "command": "npx", "args": ["-y", "@policypeek/mcp"] }
  }
}
```

Or connect to the hosted server at `https://mcp.getpolicypeek.com/mcp` (Streamable HTTP). It
can't scan local files. [Setup for each client](https://getpolicypeek.com/developers/#mcp).

| Tool | What it does |
|---|---|
| `lookup_tool` | One vendor, by domain, product, package, key name or MCP server |
| `audit_stack` | A list of vendors against a policy, plus an AI-PBOM |
| `compare_tools` | 2 to 6 vendors side by side |
| `get_opt_out_guide` | Opt-out steps and the vendor's link |
| `search_safe_alternatives` | Vendors in the same category that say they don't train on your data |
| `find_compliant_alternatives` | Same, but only vendors whose terms for your plan (`tier`, default `api_sdk`) were checked, with DPA status |
| `compare_plans` | One vendor's free, paid personal, business and API plans side by side. Unchecked plans say so |
| `get_policy_changes` | Recent published changes |
| `scan_local_repo` | AI vendors in a local repo. This server only, never the remote one |
| `submit_tool_check` | Ask for an unrated vendor to be checked (the remote server needs a Pro key) |
| `issue_pbom_attestation` | A signed AI-PBOM. Needs a Pro API key |

Every read tool about one vendor takes it as either `tool` or `domain`.

Resources: `policypeek://catalog/summary`, `policypeek://tool/{domain}`,
`policypeek://registry/fingerprints`. Prompts: `audit-before-installing`,
`generate-ai-privacy-disclosure`.

| Option | Effect |
|---|---|
| `--offline` | Uses the bundled catalog, no network |
| `--read-only` | Leaves out `submit_tool_check` and `issue_pbom_attestation` |
| `--api-base <url>` | Another PolicyPeek API |
| `POLICYPEEK_API_KEY` | Pro key, sent only when signing or submitting a check |

`scan_local_repo` sends only vendor domain names. It never opens `.env`, and never
returns or sends source code or the value of a variable. `issue_pbom_attestation` sends
the document you give it, file paths included.

Results come from what vendors publish. Informational only, not legal advice.
