// Prints the SQL that publishes one watcher change_log row to the public
// history. It does NOT run it: Elliot runs the printed SQL himself against
// policypeek-watcher (never policypeek-db), then re-runs export-policy-changes.mjs.
//
//   node scripts/approve-policy-change.mjs --id 12 \
//     --old "exact sentence from the previous snapshot" \
//     --new "exact sentence from the current snapshot" \
//     --before trains_opt_out --after trains_opt_out [--direction-changed]
//
// Excerpts: short (max 300 characters each), copied word for word from the
// two snapshots the watcher saved (R2). Verdicts use the watcher's direction
// names: doesnt_train, trains_opt_out, trains_no_opt_out, policy_unclear,
// company_wide, not_ai_tool.
import { parseArgs } from "node:util";
import { approveSql } from "./policy-changes-lib.mjs";

const { values } = parseArgs({ options: {
  id: { type: "string" }, old: { type: "string" }, new: { type: "string" },
  before: { type: "string" }, after: { type: "string" }, "direction-changed": { type: "boolean", default: false },
} });
try {
  process.stdout.write(approveSql({ id: Number(values.id), oldExcerpt: values.old, newExcerpt: values.new, before: values.before, after: values.after, directionChanged: values["direction-changed"] }));
  console.error("\nNot run. Review, then run against policypeek-watcher with:\n  npx wrangler d1 execute policypeek-watcher --remote --file <saved.sql>");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
