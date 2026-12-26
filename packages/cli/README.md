# policypeek

Finds the AI vendors a repo uses and checks what each one's published policy says
about training on your data.

```sh
npx policypeek scan
```

It reads dependency manifests, env templates, Dockerfiles, compose files, GitHub Actions
workflows, Terraform, MCP and AI editor configs, and source files. It matches them against
a list of known vendors and judges the result against your policy.
Exit code 0 is passed, 1 is failed, 2 means it could not run.

| Command | What it does |
|---|---|
| `policypeek scan [dir]` | Check a repo. `--format pretty\|json\|pbom\|sarif\|markdown` |
| `policypeek fix [dir]` | Ways to resolve each failing or warning vendor. `--json`, `--markdown` |
| `policypeek init [dir]` | Create `policypeek.json`. `--agent-rules` and `--pre-commit` are described below |
| `policypeek lookup <vendor>` | One vendor, by domain, package name or env key name |
| `policypeek report [dir]` | Write an `AI-PRIVACY.md` disclosure. `--check` fails when it is stale. `--format html` writes an executive report |
| `policypeek diff <base-ref>` | AI vendors added since a branch, tag or commit |
| `policypeek verify <pbom.json>` | Check the signature on an AI-PBOM |

Run `policypeek --help` for every option.

## Fix a failing vendor

```sh
npx policypeek fix
```

For every vendor that fails or warns, it lists what the bundled catalog has evidence for:

- **Upgrade plan:** a higher plan verified as not training by default, with the quote and its source.
- **Opt out:** the vendor's opt-out link and method. Left out when the catalog says there is no opt-out.
- **Alternatives:** up to three tools in the same category that don't train by default.
- **Documented exception:** the `allow_domains` snippet for `policypeek.json`.

It works offline, changes no files and exits 0 even when vendors fail. Use `scan` to gate CI.

## AI coding agents

```sh
npx policypeek init --agent-rules                  # POLICYPEEK_AGENT_RULES.md
npx policypeek init --agent-rules --target claude  # a block in CLAUDE.md
npx policypeek init --agent-rules --target cursor  # a block in .cursorrules
```

Tells agents to check PolicyPeek, and your `policypeek.json`, before they add an AI SDK, API key
or MCP server. Only the text between `<!-- policypeek:start -->` and `<!-- policypeek:end -->`
is ever replaced. The rest of the file is kept as it is.

## Pre-commit hook

```sh
npx policypeek init --pre-commit
```

Prints a `.pre-commit-config.yaml` entry and a plain git hook that run
`policypeek diff HEAD --offline`. It writes nothing, so you choose which to install.

## Executive report

```sh
npx policypeek report --format html --out ai-privacy-report.html
```

One self-contained HTML page for customers and auditors. Open it in a browser and choose
Print, then Save as PDF. It shows a pass, warning or fail result, each vendor's plan tier,
verdict, training, opt-out and DPA status, source links and the date each was last checked.
File paths are left out. Approved exceptions (`allow_domains`) are marked, and turn a
clean pass into a pass with warnings.

## Vendors added on a branch

```sh
npx policypeek diff main
```

Looks at the files changed since your branch left `main`, including uncommitted and new
files, and lists the AI vendors the project did not use before. If a changed file has a
vendor that wasn't in it before, the unchanged files are checked too, so that a vendor
you already use isn't called new. Only new vendors are judged: exit code 1 means one
of them fails your policy. `--format json` gives the same as data. In GitHub Actions, give
`actions/checkout` `fetch-depth: 0`.

## GitHub code scanning

```yaml
permissions:
  contents: read
  security-events: write
steps:
  - uses: actions/checkout@v4
  - run: npx policypeek scan --format sarif --out policypeek.sarif --no-fail
  - uses: github/codeql-action/upload-sarif@v3
    with:
      sarif_file: policypeek.sarif
```

Run it from the repo root, so that file paths match. Each vendor and check is one rule,
such as `policypeek/status-not_compliant/example.com`, and links to the vendor's PolicyPeek page.

| Level | Meaning |
|---|---|
| `error` | Fails your policy |
| `warning` | Your policy warns about what the vendor states |
| `note` | A warning because PolicyPeek has no answer: not rated, unclear, or a company-wide policy |

## What the scanner looks for

| Files | What is read |
|---|---|
| `Dockerfile*`, `*.dockerfile` | `ENV` and `ARG` names, known AI base images, package names in `RUN` lines that use pip, uv, npm, pnpm or yarn |
| `docker-compose*.yml`, `compose*.yml` | Variable names, known AI images |
| `.github/workflows/*.yml` | Names in `${{ secrets.NAME }}` |
| `*.tf` | Provider, resource and variable names. Not `.tfvars` or state files |
| `.cursor/mcp.json`, `.claude/settings.json`, `.continue/config.json`, `.cline/mcp_settings.json` | Server and provider names, hosts, variable names |

Amazon Bedrock, Vertex AI and Azure OpenAI are listed under Amazon, Google and Microsoft,
whose entries say "Company-wide policy". That is not a verdict on those services.

## What leaves your machine

- **By default:** the domain names of the vendors found, and the plan you judge them on.
- **With `--offline`:** nothing. It uses the catalog bundled with the release.
- **With `--sign`:** the AI-PBOM itself, which lists project name, file paths and package names.

Source code is never sent. Real `.env` files are never opened. In every other file only
well-known names are kept, never values. A remote MCP server or model address that isn't
in the catalog is reported locally by host name as not rated, and is not sent.

## policypeek.json

```json
{
  "version": "1",
  "context": "api_sdk",
  "preset": "startup-default",
  "rules": { "allow_domains": ["example.com"] },
  "ignore_paths": ["examples/"],
  "custom_mappings": { "@acme/llm-proxy": "openai.com" }
}
```

| Preset | Fails on |
|---|---|
| `startup-default` | Vendors that train on your data with no opt-out |
| `api-zero-training` | Any vendor that trains by default, even with an opt-out |
| `strict-gdpr` | Also unclear, unrated or unverified vendors, no DPA, or over 30 days' retention |
| `dpa-required` | Any default training, or no verified DPA on `business_team` and `api_sdk` |
| `enterprise-audit` | Any default training, plan terms not verified, or vendors not rated yet |

`dpa-required` and `strict-gdpr` are different. `dpa-required` only warns about unclear and
unrated vendors, and has no retention limit. A DPA offered on enterprise plans only counts as
available in both. PolicyPeek has verified few DPAs so far, so expect `dpa-required` to
fail for many vendors until you check them and add them to `allow_domains`.

`context` is the plan you use: `api_sdk`, `business_team`, `paid_personal` or
`consumer_free`. When a vendor's terms for that plan have not been checked separately,
the result says so and shows the consumer verdict.

**Presets are PolicyPeek training-policy guardrails, not legal certification.** Their names
describe strictness. Passing one does not mean a vendor, or your use of it, complies with
GDPR or any other law. Results come from what vendors publish, and are not legal advice.
