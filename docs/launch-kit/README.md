# Launch kit

Drafts for Elliot to submit by hand. Nothing here has been submitted.

**Don't submit the MCP or Action listings yet.** The npm packages, the MCP server and API v2 are not live.
First finish `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md` steps 1 to 10. The browser extension is separate (step 11).

| Order | Where | File | Before you submit |
|---|---|---|---|
| 1 | Official MCP Registry | `server.json` | Runbook step 9 (npm) and step 7 (remote server) |
| 2 | Glama, Smithery, PulseMCP | `mcp-directories.md` | The registry entry is live |
| 3 | Cursor | `cursor.md`, `cursor-plugin/` | The npm package is live |
| 4 | GitHub Marketplace | `github-marketplace.md` | **Blocked:** needs its own repository |
| 5 | Chrome Web Store, Firefox Add-ons | `extension-privacy.md` | A sentence on the privacy page (see the file) |

## Official MCP Registry

The registry checks that npm's `mcpName` matches the name in `server.json`. It is now set in
`packages/mcp/package.json`. It has to be there when `v0.1.0` is published, because an npm version can't be changed.

```bash
cd docs/launch-kit
mcp-publisher validate
mcp-publisher login github      # as BuiltByInk
mcp-publisher publish           # public
```

Raise `version` in both places in `server.json` with every npm release.

## What was checked, and what wasn't

The vendors' documentation sites were blocked in the build session. Rules marked "docs" came from search results
quoting the official pages on 24 December 2026. Open each form before you rely on the rest.

| Point | Basis |
|---|---|
| `mcpName` must match; the npm package must exist first; GitHub login gives `io.github.<username>/*` | docs |
| `server.json` schema version 2025-12-11 | a Glama article and third-party guides |
| Description limit of 100 characters (ours is 93) | third-party only |
| `headers` format for the remote server; whether capitals in `BuiltByInk` matter | **not confirmed**: `mcp-publisher validate` and `publish` will tell you |
| Marketplace needs `action.yml` at the repository root | docs |
| Cursor link format | docs, with user reports of it breaking |
| Smithery, PulseMCP | third-party only |
| Firefox consent key and data types | docs |
| Chrome form labels | **not confirmed**; the policy rules are from the docs |

Repository facts are pinned by `scripts/tests/launch-kit.test.mjs`.

## Rules for any edit

- No user numbers, ratings, awards or "trusted by". There are none to cite.
- Never say "GDPR compliant", "certified" or "legal advice". PolicyPeek reports what policies say.
- Don't say every verdict is checked by a person. Some are published automatically.
- Don't call the project open source yet. The packages say MIT, but the repository has no `LICENSE` file.
