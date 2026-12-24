-- Links api_keys to users so Pro customers can manage their own keys (24 Dec 2026).
-- NOT APPLIED. Elliot applies it by hand, AFTER 2026-12-22-add-billing-and-watchlists.sql
-- (it creates users) and BEFORE deploying the backend that reads these columns.
--
--   * Additive: existing keys keep user_id NULL and work exactly as before.
--   * Customer keys are stored with tier = 'free'. What they unlock is decided on
--     every request from the owner's subscription (src/auth.ts), so an older
--     backend, or a rolled-back one, treats them as free. They never fail open.
--   * key_prefix is the only readable part of a key. The key itself is never stored.
--   * revoked_at is set together with the existing revoked flag.
-- Rollback: backend/rollbacks/2026-12-24-link-api-keys-to-users.rollback.sql
ALTER TABLE api_keys ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE api_keys ADD COLUMN key_prefix TEXT CHECK (key_prefix IS NULL OR length(key_prefix) = 12);
ALTER TABLE api_keys ADD COLUMN last_used_at TEXT;
ALTER TABLE api_keys ADD COLUMN revoked_at TEXT;
CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys (user_id);
