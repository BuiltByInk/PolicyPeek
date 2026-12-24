# PolicyPeek for VS Code, Cursor and Windsurf

See whether the AI services your project uses train on your data, on the line where you add them.

- **Underlines** each AI SDK, API key name and MCP server: error, warning or info, depending on your policy.
- **Hover cards** compare the consumer plan with your plan: training, DPA, retention, the date we last checked, and
  links to the vendor's own policy and opt-out page.
- **Quick fixes** open the opt-out page, open our evidence, or allow a vendor in `policypeek.json`.
- **Status bar:** `PolicyPeek: 3 AI vendors · Pass`

## Commands

| Command | What it does |
|---|---|
| `PolicyPeek: Audit Workspace` | Lists every AI vendor found, and whether your policy passes |
| `PolicyPeek: Generate AI-PRIVACY.md` | Writes a summary you can commit. Asks before replacing a file |

## What it reads

As you work, it reads only these files in the open folder:

- `package.json`, `requirements*.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`
- `.env.example`, `.env.template`, `.env.sample`, `wrangler.toml`
- `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`
- `policypeek.json` and `.gitignore`

It skips anything in `.gitignore`. The two commands run the same scan as the `policypeek` command-line tool. That scan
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
- `preset`: `strict-gdpr`, `api-zero-training` or `startup-default`

The command-line tool reads the same file, and also uses `startup-default` when `preset` is missing. The PolicyPeek GitHub
Action is stricter: without a preset it uses `api-zero-training`. Set `preset` in this file if you want the editor and the
Action to agree.

## Limits

- It finds services named in your files. It can't see how they are configured, or what contract you have.
- "Not on file" means we have no sourced answer. It doesn't mean the vendor has none.
- Many vendors' API terms haven't been checked separately. The card says so, and the consumer verdict is used.
- It needs a folder on disk, so browser-only editors such as vscode.dev aren't supported.

Based on what vendors publish. Informational only, not legal advice.
[How we rate tools](https://getpolicypeek.com/about/)
