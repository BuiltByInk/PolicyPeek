import { rmSync } from "node:fs";
import { build } from "esbuild";

rmSync(new URL("./dist", import.meta.url), { recursive: true, force: true });
const shared = {
  absWorkingDir: import.meta.dirname,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  legalComments: "eof",
  // Some bundled dependencies are CommonJS and call require() for Node built-ins.
  banner: { js: 'import { createRequire as __pp } from "node:module"; const require = __pp(import.meta.url);' },
};
await build({ ...shared, entryPoints: ["src/cli.ts"], outfile: "dist/cli.js", banner: { js: `#!/usr/bin/env node\n${shared.banner.js}` } });
await build({ ...shared, entryPoints: ["src/index.ts"], outfile: "dist/index.js" });
