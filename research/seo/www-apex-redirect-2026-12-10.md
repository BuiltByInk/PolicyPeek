# www → apex redirect: already in place (checked 10 Dec 2026)

**Status: done. No manual Cloudflare step is needed.**

Elliot checked live on 10 Dec 2026 at about 22:50 UK with `curl -sI`:
`https://www.getpolicypeek.com/`, `/llms.txt` and `/data/policypeek.json` all return `HTTP/2 301` to the same path on `https://getpolicypeek.com`.

The redirect lives at the Cloudflare zone, before Pages, so it covers every path: HTML, `/llms.txt`, the `.md` twins, `/data/*.json|csv`, feeds and assets. Zone config (read via the Cloudflare API, read-only, 10 Dec 2026), Redirect Rules on getpolicypeek.com:

- Rule "Redirect from WWW to root [Template]", enabled, last updated 24 Oct 2026.
- Match: `http.request.full_uri wildcard "https://www.getpolicypeek.com/*"`.
- Target: `wildcard_replace(http.request.full_uri, "https://www.getpolicypeek.com/*", "https://getpolicypeek.com/${1}")`.
- Status 301, `preserve_query_string: true`.

Canonical tags, the sitemap and llms.txt all use `https://getpolicypeek.com`. A Pages Functions backstop was considered and left out: the zone rule answers first on every path, so a second redirect in `functions/_middleware.js` would never run.

## Verification list

Run these after any DNS or Redirect Rules change:

```
curl -sI https://www.getpolicypeek.com/
curl -sI https://www.getpolicypeek.com/llms.txt
curl -sI https://www.getpolicypeek.com/data/policypeek.json
curl -sI https://www.getpolicypeek.com/tools/openai.com.md
curl -sI "https://www.getpolicypeek.com/tools/?q=cursor"
```

Each should show `HTTP/2 301` and `location: https://getpolicypeek.com/<same path>`.

For the last one, the `location` should be exactly `https://getpolicypeek.com/tools/?q=cursor`. The rule is set to keep the query string. Not yet checked live: Claude's workspace can't reach getpolicypeek.com. Because the target is built from the full URI (which already includes `?q=cursor`) and "preserve query string" is also on, check that the query isn't doubled (`?q=cursor?q=cursor` or `?q=cursor&q=cursor`). If it is, turn off "Preserve query string" on that rule.
