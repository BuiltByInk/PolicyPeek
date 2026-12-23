-- Rollback for backend/migrations/2026-12-23-add-two-tier-tables-and-views.sql
-- Drops the three two-tier read views and two linked tables in reverse
-- dependency order. Existing tools, pending_checks, and compliance_changelog
-- tables are untouched.

DROP VIEW IF EXISTS v_dataset_additions;
DROP VIEW IF EXISTS v_card_ui;
DROP VIEW IF EXISTS v_tool_tiers;
DROP TABLE IF EXISTS tool_tier_metadata;
DROP TABLE IF EXISTS tool_plan_facts;
