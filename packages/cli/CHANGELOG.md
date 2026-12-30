# Changelog

## 0.2.0

- **Dockerfiles:** `scan` finds AI SDKs that `RUN` lines install with pip, uv, npm, pnpm or yarn. Only package names are read.
  Heredocs and `sh -c "..."` are not covered. **A scan that passed before can now fail** on a vendor it used to miss.
- **Lookups:** `lookup` accepts other addresses of the same company, such as `chatgpt.com` and `claude.ai`, and short names such
  as `otter`.
- **Security:** `diff` refuses a folder that only contains a repository's files, because its config could run commands. This
  needs git 2.38 or later; older versions ignore the setting.
- A failed `verify` suggests `--jwks`. It used to suggest an `--offline` option that `verify` doesn't have.
- The bundled catalog now has 235 tools.

## 0.1.0

First version.
