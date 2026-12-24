# PolicyPeek AI vendor check

[![Release](https://img.shields.io/github/v/release/BuiltByInk/policypeek-action)](https://github.com/BuiltByInk/policypeek-action/releases)
[![GitHub Marketplace](https://img.shields.io/badge/GitHub-Marketplace-2ea44f?logo=github)](https://github.com/marketplace/actions/policypeek-ai-vendor-check)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Finds the AI vendors a repo uses, marks the ones a pull request adds, and fails the build when a vendor's
published data policy breaks your rules.

> **The hosted PolicyPeek API is not live yet.** Keep `offline: true`, as in the examples below, to use the catalog
> bundled with the action. Without it, the step fails when it finds a vendor to look up.

## Quick start: check pull requests

Save this as `.github/workflows/policypeek.yml`:

```yaml
name: PolicyPeek
on: pull_request
permissions:
  contents: read
  pull-requests: write # for the comment
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # lets the action compare with the base branch
      - uses: BuiltByInk/policypeek-action@v1
        with:
          offline: true
```

You get one pull request comment, updated on each run, and the same result in the job summary. With no other settings
the rules are `startup-default`: fail on vendors that train on your data with no opt-out, and warn when there is one.

## Show results in the Security tab

This also uploads the results to GitHub code scanning. It runs on pushes to `main` too, because the Security tab
shows the default branch.

```yaml
name: PolicyPeek
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
  pull-requests: write
  security-events: write # for the upload
  actions: read # for the upload, in private repos
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: BuiltByInk/policypeek-action@v1
        id: policypeek
        with:
          offline: true
      - uses: github/codeql-action/upload-sarif@v4
        # Upload even when the check fails. That is when the results matter most.
        if: ${{ !cancelled() && steps.policypeek.outputs.sarif-path }}
        with:
          sarif_file: ${{ steps.policypeek.outputs.sarif-path }}
          category: policypeek
```

Code scanning is free for public repos. Private repos need an organization with GitHub Advanced Security.

## Set your own rules

Add `policypeek.json` to the top of your repo. The action finds it by itself, so the workflow stays the same.

```json
{
  "version": "1",
  "context": "business_team",
  "preset": "api-zero-training",
  "rules": {
    "allow_domains": ["openai.com"],
    "deny_domains": ["blocked-vendor.example"],
    "fail_on_unknown": true
  },
  "ignore_paths": ["examples/"],
  "custom_mappings": { "@acme/llm-proxy": "openai.com" }
}
```

To keep the file somewhere else, point to it:

```yaml
      - uses: BuiltByInk/policypeek-action@v1
        with:
          offline: true
          config: .github/policypeek.json
```

| Preset | Fails on |
|---|---|
| `startup-default` | Vendors that train on your data with no opt-out |
| `api-zero-training` | Any vendor that trains by default, even with an opt-out |
| `strict-gdpr` | Also unclear, unrated or unverified vendors, no DPA, or over 30 days' retention |
| `dpa-required` | Any default training, or no verified DPA on `business_team` and `api_sdk` |
| `enterprise-audit` | Any default training, plan terms not verified, or vendors not rated yet |

`context` is the plan you use: `api_sdk`, `business_team`, `paid_personal` or `consumer_free`. When a vendor's terms for
that plan have not been checked separately, the result says so and shows the consumer verdict.

Preset names describe strictness. Passing one is not a legal finding.

## Inputs

| Input | Default | |
|---|---|---|
| `path` | `.` | Directory to scan |
| `config` | `policypeek.json` | Policy file. Optional |
| `context` | policy file, else `api_sdk` | Plan you use |
| `preset` | policy file, else `startup-default` | `startup-default`, `api-zero-training`, `strict-gdpr`, `dpa-required` or `enterprise-audit` |
| `fail-on-violation` | `true` | Set `false` to report without failing |
| `comment-on-pr` | `true` | One comment, updated on each run |
| `sarif-file` | `policypeek.sarif` | Empty for none |
| `pbom-file` | `ai-pbom.json` | AI-PBOM, a list of the AI vendors in the project. Empty for none |
| `offline` | `false` | Bundled catalog, no PolicyPeek server |
| `api-base` | `https://api.getpolicypeek.com` | PolicyPeek API address |
| `api-key` | | Pro key, only for `sign-pbom` |
| `sign-pbom` | `false` | Have PolicyPeek sign the AI-PBOM. Needs the hosted API |
| `github-token` | `${{ github.token }}` | For the comment |

## Outputs

| Output | |
|---|---|
| `passed` | `true` or `false` |
| `vendor-count` | Number of AI vendors found |
| `violation-count` | Number of violations that fail the check |
| `sarif-path` | Path of the SARIF file, or empty |
| `pbom-path` | Path of the AI-PBOM, or empty |
| `new-vendors-json` | JSON array of vendor domains the pull request adds. Empty when it could not be compared |

## Good to know

- **What leaves the runner.** With `offline: true`, nothing goes to PolicyPeek. Otherwise it gets vendor domains and the
  plan, plus the AI-PBOM (file paths included) if you sign it. The comment goes to GitHub.
- **Secrets.** `.env` is never opened, and values are never read from other env files.
- **Loosened rules.** A pull request can edit `policypeek.json` and weaken its own check. The comment says when that
  happens. To prevent it, require review of the file with CODEOWNERS.
- **Forks.** Pull requests from forks get a read-only token, so no comment is posted. The result is in the job summary,
  and the check still counts.
- **Versions.** `@v1` gets updates, including newer bundled catalogs. For a fixed version, use a full commit SHA.
- **Runners.** It runs on Node 24, which GitHub-hosted runners include. Keep self-hosted runners up to date.

Results come from what vendors publish. Informational only, not legal advice.

This repo holds released builds. The source and the issue tracker are at
[BuiltByInk/PolicyPeek](https://github.com/BuiltByInk/PolicyPeek).

[MIT licence](LICENSE)
