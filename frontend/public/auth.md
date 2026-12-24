# PolicyPeek auth.md

Audience: AI agents and automated clients.

## Summary

- PolicyPeek's public lookup API is read-only and needs **no authentication and no registration**.
- There is **no OAuth**, no agent registration and no provisioning endpoint. No credentials, API keys or tokens are issued to agents.
- Admin and internal endpoints are not available to agents. Do not attempt to access them.

## Public endpoints (no auth)

- `GET https://api.getpolicypeek.com/v1/lookup?domain=<domain>`: the AI-training verdict for a tool's domain.
- `GET /v2/lookup`, `POST /v2/audit`, `GET /v2/registry`, `GET /v2/changes` and `GET /.well-known/policypeek-jwks.json` on the same host: verdicts by plan, with evidence. The OpenAPI spec marks each one `unreleased` until it is live.
- `GET https://api.getpolicypeek.com/health`: service health.
- Website pages, as HTML or as Markdown (send `Accept: text/markdown`).

One API endpoint needs a key: `POST /v2/attestations/sign` takes a Pro customer's API key in `X-Api-Key`. The remote MCP server also needs one for `submit_tool_check`. Use one only when your user gives it to you for this.

Machine-readable descriptions:

- API catalog (RFC 9727): https://getpolicypeek.com/.well-known/api-catalog
- OpenAPI 3.1 spec: https://getpolicypeek.com/openapi.json
- MCP manifest: https://getpolicypeek.com/.well-known/mcp.json
- Developer docs: https://getpolicypeek.com/developers/
- Site summary: https://getpolicypeek.com/llms.txt

## Fair use

Requests may be rate limited. Keep volume reasonable, cache results (verdicts change rarely; each has a `last_checked_at`), and identify your client in the User-Agent.

## Content preferences

Search engines, AI search/answer agents, and link-preview bots are welcome. GPTBot and ClaudeBot are intentionally allowed. A listed set of scrapers is blocked in `robots.txt`.

## Contact

Questions: inkllm@mail.grokbot.com
