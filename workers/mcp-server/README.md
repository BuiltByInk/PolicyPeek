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
- `submit_tool_check` counts against the caller's one free check a day by IP address.
  Before deploying, confirm on a preview that the API sees the caller's address through
  this Worker. If it sees a shared one, all remote callers share a single daily check.
- Needs `/v2/*` live on `API_BASE_URL` first.
