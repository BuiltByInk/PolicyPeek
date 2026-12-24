import { rmSync } from "node:fs";
import { build } from "esbuild";

rmSync(new URL("./dist", import.meta.url), { recursive: true, force: true });
await build({
  absWorkingDir: import.meta.dirname,
  entryPoints: ["src/extension.ts"],
  outfile: "dist/extension.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  external: ["vscode"],
  // jsonc-parser's UMD build hides its requires from the bundler.
  mainFields: ["module", "main"],
  legalComments: "eof",
});
