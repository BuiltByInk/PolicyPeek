-- Reverts 2026-12-24-link-api-keys-to-users.sql. Roll the backend back first.
-- Customer-made keys are revoked, because nothing would link them to an owner.
-- Keys added by hand (user_id NULL) are not changed.
UPDATE api_keys SET revoked = 1 WHERE user_id IS NOT NULL;
DROP INDEX IF EXISTS idx_api_keys_user_id;
ALTER TABLE api_keys DROP COLUMN revoked_at;
ALTER TABLE api_keys DROP COLUMN last_used_at;
ALTER TABLE api_keys DROP COLUMN key_prefix;
ALTER TABLE api_keys DROP COLUMN user_id;
