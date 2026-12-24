# GitHub Marketplace

## Blocked: the action needs its own repository

GitHub only lists an action whose `action.yml` is at the root of a public repository. Ours is in `action/`, so it can't
be listed from here. It still works as `BuiltByInk/PolicyPeek/action@<ref>`.

**Suggested fix, for Elliot to decide:** a public repository, for example `BuiltByInk/policypeek-action`, that holds only
`action.yml`, `dist/`, `README.md` and a licence, copied from `action/` at each release.

## Branding check

| Field | Value | Result |
|---|---|---|
| `icon` | `eye` | A Feather icon. Confirm it in the release form |
| `color` | `green` | On GitHub's list of allowed colours |
| `name` | `PolicyPeek AI vendor check` | Must be unique. The release form checks this |
| `description` | Finds the AI vendors in a repo and fails the build when their published data policy breaks your rules. | Accurate |

No change to `action/action.yml` is needed.

## Listing copy

**Primary category:** Security. **Second:** Code quality.

> Finds the AI vendors a repo uses, marks the ones a pull request adds, and fails the build when a vendor's published
> data policy breaks your rules.
>
> - Reads package manifests, env templates (names only), MCP configs and API hosts. Never opens `.env`.
> - Posts one pull request comment, and writes SARIF and an AI-PBOM (a list of the AI vendors in the project).
> - Sends vendor domains and the plan to PolicyPeek. With `offline: true` it contacts no PolicyPeek server.
> - Signing the AI-PBOM is optional, needs a Pro key, and sends that document, file paths included.
>
> Based on what vendors publish. Informational only, not legal advice.

## Release steps, once the repository exists

1. In `README.md`, replace `BuiltByInk/PolicyPeek/action@main` with the new name and a version tag. Remove the notice
   that the v2 API is not live.
2. Draft a release `v0.1.0` and tick "Publish this Action to the GitHub Marketplace". It needs two-factor sign-in, and
   GitHub publishes it at once, without a review.
