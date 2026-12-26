# policypeek-mcp-server

The remote PolicyPeek MCP server: stateless Streamable HTTP on `POST /mcp`, plus
`/health` and `/.well-known/mcp.json`. The tools live in `packages/mcp`; this Worker
adds HTTP, a body cap, CORS and edge caching. **Not deployed yet.**

```sh
(cd ../../packages/mcp && npm ci)   # the MCP SDK is resolved from there
npm ci
npm test
npm run dev                         # local only
```

- `scan_local_repo` is never offered here. It exists only in the stdio server.
- `X-Api-Key` or `Authorization: Bearer` is passed to the API for signing and check
  submissions, then dropped. Answers fetched with a key are never cached.
- `submit_tool_check` needs a Pro key here. The Worker sends `X-Require-Pro: 1`, and the API
  refuses a key that is not an active Pro key before it touches any daily limit. A Pro account gets 100 checks a day. The
  local server still offers it without a key.
- `POST /mcp` allows about 60 requests a minute per IP address (`RL_MCP` in `wrangler.jsonc`), then answers `429`.
- API calls go to `policypeek-backend` through the `BACKEND` Service Binding, not over the public address. The caller's IP
  goes along in `X-PP-Client-IP`, so the backend's own limits count each caller separately. The backend believes it only
  with `INTERNAL_MCP_SECRET`, which Elliot sets on both Workers. Cloudflare's docs (24 Dec 2026) don't say whether
  `CF-Connecting-IP` survives a Service Binding, so nothing relies on it.
- `npm run dev` alone has no backend. Run both: `npx wrangler dev -c wrangler.jsonc -c ../../backend/wrangler.toml`.
- Needs a backend with `/v2/*` deployed first.
