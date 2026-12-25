# PolicyPeek for VS Code, Cursor and Windsurf

See whether the AI services your project uses train on your data, on the line where you add them.

- **Underlines** each AI SDK, API key name and MCP server: error, warning or info, depending on your policy.
- **Hover cards** compare the consumer plan with your plan: training, DPA, retention, the date we last checked, and
  links to the vendor's own policy and opt-out page.
- **Quick fixes** open the opt-out page, open our evidence, or allow a vendor in `policypeek.json`.
- **Status bar:** `PolicyPeek: 3 AI vendors · Pass`
- **Sidebar:** the AI Stack Explorer, described below

## AI Stack Explorer

The PolicyPeek icon in the Activity Bar lists every AI vendor found, in four groups: Errors / Policy Violations,
Warnings / Caveats, Compliant / Allowed, and Unknown Vendors. The groups follow your policy. "Compliant" means the vendor
says it doesn't train on your data on that plan. It isn't a legal finding.

Open a vendor to see the verdict for your plan, whether it trains by default, its opt-out, whether it offers a DPA, and
each place it's used. Click a place to go to that line.

Until you press Refresh, the list comes from manifests and configs only. Refresh also scans source files. Those results
stay until the next full scan.

## Commands

| Command | What it does |
|---|---|
| `PolicyPeek: Audit Workspace` | Lists every AI vendor found, and whether your policy passes |
| `PolicyPeek: Generate AI-PRIVACY.md` | Writes a summary you can commit. Asks before replacing a file |
| `PolicyPeek: Generate Executive HTML Report` | Writes `AI-PRIVACY.html`, the same page as `policypeek report --format html`. Asks before replacing a file |
| `PolicyPeek: Refresh Scan` | Scans the folder again, including source files |
| `PolicyPeek: Open or Create policypeek.json` | Opens your policy, or creates one with the default settings |
| `PolicyPeek: Open Vendor Policy / Opt-Out Page` | Opens a vendor's own page in your browser. `https://` links only |

The last four are also buttons at the top of the sidebar.

## What it reads

As you work, it reads only these files in the open folder:

- `package.json`, `requirements*.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`
- `.env.example`, `.env.template`, `.env.sample`, `wrangler.toml`
- `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`
- `policypeek.json` and `.gitignore`

It skips anything in `.gitignore`. Audit, Refresh and the two reports run the same scan as the `policypeek` command-line tool. That scan
also reads source files, to find AI vendors' API addresses, plus a few more manifest and config files.

**It never opens a real `.env` file.** From env templates and configs it uses the names of keys, not their values.

## Privacy

- No telemetry, no account, no code upload.
- **No network use by default.** Verdicts come from a catalog bundled with the extension.
- If you set `policypeek.catalogRefresh` to `daily`, it downloads one public file at most once a day:
  `https://getpolicypeek.com/data/policypeek.json`. The request is the same for everyone and contains nothing about you
  or your code. As with any download, our host sees your IP address.
- Links open in your browser only when you click them.

## Your policy

Without a `policypeek.json`, the extension uses the `startup-default` preset on API terms, the same as the command-line
tool. A vendor that trains on your data with no opt-out is an error. One that trains by default but lets you opt out is a
warning. For a stricter check, add `policypeek.json` to the top of the folder:

```json
{
  "version": "1",
  "context": "api_sdk",
  "preset": "strict-gdpr",
  "rules": { "allow_domains": ["example.com"] }
}
```

- `context`: `api_sdk`, `business_team`, `paid_personal` or `consumer_free`
- `preset`: `startup-default`, `api-zero-training`, `strict-gdpr`, `dpa-required` or `enterprise-audit`

The command-line tool and the PolicyPeek GitHub Action read the same file, and also use `startup-default` when `preset` is
missing.

## Limits

- It finds services named in your files. It can't see how they are configured, or what contract you have.
- "Not on file" means we have no sourced answer. It doesn't mean the vendor has none.
- Many vendors' API terms haven't been checked separately. The card says so, and the consumer verdict is used.
- It needs a folder on disk, so browser-only editors such as vscode.dev aren't supported.

Based on what vendors publish. Informational only, not legal advice.
[How we rate tools](https://getpolicypeek.com/about/)
