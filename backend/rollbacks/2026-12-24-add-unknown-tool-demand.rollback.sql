-- Reverts 2026-12-24-add-unknown-tool-demand.sql. Deletes every count; no other
-- table is touched. Safe with the backend still deployed: counting just stops.
DROP TABLE IF EXISTS unknown_tool_demand;
