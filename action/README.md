# PolicyPeek GitHub Action

Finds the AI vendors a repo uses, marks the ones a pull request adds, and fails the
build when a vendor's published data policy breaks your rules.

> The hosted v2 API is not live yet. Until it is, set `offline: true` to use the
> catalog bundled with the action.

## Quick start

```yaml
name: PolicyPeek
on: pull_request
permissions:
  contents: read
  pull-requests: write
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # lets the action compare with the base branch
      - uses: BuiltByInk/PolicyPeek/action@main
```

For a fixed version, use a commit SHA in place of `main`.

With no `policypeek.json` it uses `startup-default`, the same as the CLI and the editor extension: it
fails on vendors that train on your data with no opt-out, and warns when there is one. To fail on
those too, set `preset: api-zero-training`.

## Strict rules with code scanning

```yaml
permissions:
  contents: read
  pull-requests: write
  security-events: write
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: BuiltByInk/PolicyPeek/action@main
        id: policypeek
        with:
          preset: strict-gdpr
      - uses: github/codeql-action/upload-sarif@v3
        if: ${{ !cancelled() && steps.policypeek.outputs.sarif-path }}
        with:
          sarif_file: ${{ steps.policypeek.outputs.sarif-path }}
```

## Signed AI-PBOM

Needs a Pro API key and the hosted API.

```yaml
      - uses: BuiltByInk/PolicyPeek/action@main
        id: policypeek
        with:
          sign-pbom: true
          api-key: ${{ secrets.POLICYPEEK_API_KEY }}
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() && steps.policypeek.outputs.pbom-path }}
        with:
          name: ai-pbom
          path: ${{ steps.policypeek.outputs.pbom-path }}
```

Check it later with `npx policypeek verify ai-pbom.json`.

## Inputs

| Input | Default | |
|---|---|---|
| `path` | `.` | Directory to scan |
| `config` | `policypeek.json` | Policy file. Optional |
| `context` | policy file, else `api_sdk` | Plan you use |
| `preset` | policy file, else `startup-default` | `startup-default`, `api-zero-training`, `strict-gdpr`, `dpa-required` or `enterprise-audit` |
| `fail-on-violation` | `true` | |
| `comment-on-pr` | `true` | One comment, updated on each run |
| `sarif-file` | `policypeek.sarif` | Empty for none |
| `pbom-file` | `ai-pbom.json` | Empty for none |
| `offline` | `false` | Bundled catalog, no PolicyPeek server |
| `api-base` | `https://api.getpolicypeek.com` | |
| `api-key` | | Pro key, only for signing |
| `sign-pbom` | `false` | |
| `github-token` | `${{ github.token }}` | For the comment |

Outputs: `passed`, `vendor-count`, `violation-count`, `sarif-path`, `pbom-path`,
`new-vendors-json`.

## Good to know

- Only vendor domains and the plan go to PolicyPeek, plus the AI-PBOM if you sign it.
  `.env` is never opened, and values are never read from other env files.
- A pull request can edit `policypeek.json` and loosen its own check. The comment says
  when that happens. To fix the rules in place, set `preset` in the workflow, or
  require review of the file with CODEOWNERS.
- Pull requests from forks get a read-only token, so no comment is posted. The result is
  in the job summary, and the check still counts.
- If the API cannot be reached the step fails. It does not pass unchecked.

Results come from what vendors publish. Informational only, not legal advice.

## Working on it

`npm ci && npm run build && npm test`. Commit `dist/index.js` with your change; CI fails
when it does not match the source.
