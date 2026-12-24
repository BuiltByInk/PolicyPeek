// Read-only: lists open watched-URL alerts and URLs that are currently failing.
// Opens a LOCAL watcher database file read-only; it never connects to Cloudflare.
// Usage (from workers/):
//   node --experimental-strip-types policy-watcher/scripts/url-health.ts <db.sqlite> [--json]
//   node --experimental-strip-types policy-watcher/scripts/url-health.ts --sql   (prints the SELECTs)
import { DatabaseSync } from "node:sqlite";
import { formatUrlHealth, OPEN_ALERTS_SQL, TROUBLED_URLS_SQL, type UrlHealthSummary } from "../src/urlHealthSummary.ts";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
if (args.includes("--sql")) console.log(`${OPEN_ALERTS_SQL};\n\n${TROUBLED_URLS_SQL};`);
else if (!file) {
  console.error("Usage: url-health.ts <db.sqlite> [--json] | --sql");
  process.exitCode = 1;
} else {
  const db = new DatabaseSync(file, { readOnly: true });
  const summary = { open_alerts: db.prepare(OPEN_ALERTS_SQL).all(), troubled_urls: db.prepare(TROUBLED_URLS_SQL).all() } as unknown as UrlHealthSummary;
  db.close();
  console.log(args.includes("--json") ? JSON.stringify(summary, null, 2) : formatUrlHealth(summary));
}
