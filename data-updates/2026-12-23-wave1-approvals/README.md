# 23 Dec 2026: Wave-1 / Backlog Tool Approvals (8 tools)

Applied and synced in commit `279c9eb` (`feat(catalog): publish 14 new Wave-1/backlog tools (73 -> 87 live)`).

## Scope

Publishes 8 reviewed clear-verdict tools from `pending_checks` into `tools` (with `verified = 1`, `auto_published = 0`) and marks their `pending_checks` rows `approved`:

| `pending_checks.id` | Tool | Domain | Verdict |
|---:|---|---|---|
| `264` | Raycast AI | `raycast.com` | `compliant` |
| `265` | Cohere | `cohere.com` | `compliant` |
| `273` | Recraft | `recraft.ai` | `compliant_with_caveats` |
| `280` | Rev | `rev.com` | `compliant` |
| `283` | Teal | `tealhq.com` | `compliant` |
| `286` | Asana AI | `asana.com` | `compliant_with_caveats` |
| `309` | Retool AI | `retool.com` | `compliant` |
| `311` | Spellbook | `spellbook.com` | `compliant` |

*(The remaining 6 tools in the 73 -> 87 catalog expansion — `apollo.io`, `dust.tt`, `harvey.ai`, `read.ai`, `supabase.com`, `wordtune.com` — were auto-published separately.)*

## Files in This Package

- `apply.sql` — Idempotent `INSERT INTO tools ... WHERE NOT EXISTS` for all 8 domains plus `UPDATE pending_checks SET status = 'approved'`.
- `verify.sql` — Read-only verification of total tool count, the 8 `tools` rows, and `pending_checks` status.
- `rollback.sql` — Removes the 8 `tools` rows (and linked `compliance_changelog` / `tool_policy_facts` rows) and resets `pending_checks.status` back to `'extracted'`.
- `README.md` — Package summary and verification record.
