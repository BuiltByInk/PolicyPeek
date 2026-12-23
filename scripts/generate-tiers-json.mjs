// Writes frontend/data/tiers.generated.json from D1 (read-only SELECT on v_card_ui).
// Needs the two-tier migration. Diff it, then copy it over frontend/data/tiers.json.
// Run from the repo root: node scripts/generate-tiers-json.mjs [outputPath]
import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TIERS_SELECT_SQL, rowsToTierCards } from "./tiers-json-rows.mjs";
import { escapeNonAscii } from "./tools-json-rows.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2] ?? join(REPO, "frontend/data/tiers.generated.json");
const raw = execSync(`npx wrangler d1 execute policypeek-db --remote --json --command "${TIERS_SELECT_SQL}"`,
  { cwd: join(REPO, "backend"), encoding: "utf8", maxBuffer: 50_000_000, stdio: ["ignore", "pipe", "inherit"] });
const cards = rowsToTierCards(JSON.parse(raw)[0].results);
writeFileSync(out, escapeNonAscii(JSON.stringify(cards, null, 2)) + "\n");
console.log(`Wrote ${cards.length} approved two-tier card(s) to ${out}`);
