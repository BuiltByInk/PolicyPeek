# Changelog

## 0.2.0

- **One name for a vendor:** every read tool about one vendor takes it as `tool` or `domain`. Naming two different vendors is an
  error. `get_policy_changes` used to ignore `domain` and return every vendor's changes.
- **Lookups:** other addresses of the same company, such as `chatgpt.com` and `claude.ai`, find the vendor's card.
- **Check limit:** a Pro account can request 100 new checks a day. When they are used up, `submit_tool_check` says so and when
  the limit resets. It used to say that the free check had been used.
- **Dockerfiles:** `scan_local_repo` finds AI SDKs installed by `RUN` lines.
- The bundled catalog now has 235 tools.

## 0.1.0

First version.
