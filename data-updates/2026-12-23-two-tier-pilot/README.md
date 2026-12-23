# Two-Tier Pilot Data Package (2026-12-23) — HELD

**Status:** Prepared and verified locally in SQLite. **NOT applied to live D1.**

This package seeds the 3 pilot tools from PR #113 (`openai.com`, `v0.app`, `writesonic.com`) into `tool_plan_facts` and `tool_tier_metadata` so `scripts/generate-tiers-json.mjs` can export `frontend/data/tiers.json` once Elliot approves.

## Included tools & verdicts

| Tool | `tier_relation` | Personal (`consumer`) | Business & API (`business`) | Proof label |
|---|---|---|---|---|
| ChatGPT (`openai.com`) | `different` | `compliant_with_caveats` (`Free, Plus, Pro`) | `compliant` (`Business, Enterprise, Edu, API`) | Vendor policy |
| v0 (`v0.app`) | `different` | `compliant_with_caveats` (`Hobby, trial Pro; paid Pro`, varies) | `compliant` (`Enterprise`) | Vendor policy |
| Writesonic (`writesonic.com`) | `same_policy` | `compliant` (`All plans` -> Every plan) | *(same policy)* | Vendor policy |

## Commands (run only after Elliot's explicit approval)

1. Take a pre-release remote D1 backup:
   ```bash
   npx wrangler d1 export policypeek-db --remote -c backend/wrangler.toml --output=backups/policypeek-pre-two-tier-$(date -u +%Y%m%d-%H%M%S).sql
   ```
2. Apply the additive schema migration:
   ```bash
   npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=backend/migrations/2026-12-23-add-two-tier-tables-and-views.sql
   ```
3. Apply and verify this pilot data package:
   ```bash
   npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=data-updates/2026-12-23-two-tier-pilot/apply.sql
   npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=data-updates/2026-12-23-two-tier-pilot/verify.sql
   ```
4. Export and review `tiers.json` before turning on `TWO_TIER_UI=on`:
   ```bash
   node scripts/generate-tiers-json.mjs
   ```

## Rollback

```bash
npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=data-updates/2026-12-23-two-tier-pilot/rollback.sql
npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=backend/rollbacks/2026-12-23-add-two-tier-tables-and-views.rollback.sql
```
