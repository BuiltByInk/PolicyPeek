// Bundles the action. dist/index.js is committed, because GitHub runs it as is.
// --check fails when the committed bundle does not match the source.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";

const outfile = join(import.meta.dirname, "dist/index.js");
const check = process.argv.includes("--check");
const result = await build({
  absWorkingDir: import.meta.dirname,
  entryPoints: ["src/index.ts"],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  legalComments: "none",
  write: !check,
});
if (check && (!existsSync(outfile) || readFileSync(outfile, "utf8") !== result.outputFiles[0].text)) {
  console.error("action/dist/index.js is out of date. Run: npm run build (in action/)");
  process.exit(1);
}
