# policypeek

Finds the AI vendors a repo uses and checks what each one's published policy says
about training on your data.

```sh
npx policypeek scan
```

It reads dependency manifests, env templates, MCP configs and source files, matches
them against a list of known vendors, and judges the result against your policy.
Exit code 0 is passed, 1 is failed, 2 means it could not run.

| Command | What it does |
|---|---|
| `policypeek scan [dir]` | Check a repo. `--format pretty\|json\|pbom\|sarif\|markdown` |
| `policypeek init [dir]` | Create `policypeek.json` |
| `policypeek lookup <vendor>` | One vendor, by domain, package name or env key name |
| `policypeek report [dir]` | Write an `AI-PRIVACY.md` disclosure. `--check` fails when it is stale |
| `policypeek verify <pbom.json>` | Check the signature on an AI-PBOM |

Run `policypeek --help` for every option.

## What leaves your machine

- **By default:** the domain names of the vendors found, and the plan you judge them on.
- **With `--offline`:** nothing. It uses the catalog bundled with the release.
- **With `--sign`:** the AI-PBOM itself, which lists project name, file paths and package names.

Source code is never sent. `.env` is never opened. In `.env.example`, compose and
wrangler files only well-known variable names are kept, never values. A remote MCP
server that isn't in the catalog is reported locally as not rated, and its address is
not sent.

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

`context` is the plan you use: `api_sdk`, `business_team`, `paid_personal` or
`consumer_free`. When a vendor's terms for that plan have not been checked separately,
the result says so and shows the consumer verdict.

Preset names describe strictness. Passing one is not a legal finding: results come
from what vendors publish, and are not legal advice.
