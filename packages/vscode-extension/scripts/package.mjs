// Builds the .vsix and checks what is in it. Never publishes.
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createVSIX, listFiles } from "@vscode/vsce";

const cwd = join(import.meta.dirname, "..");
const EXPECTED = ["CHANGELOG.md", "LICENSE", "README.md", "dist/extension.cjs", "icon.png", "media/sidebar.svg", "package.json"];
/** Mostly the bundled catalog (235 tools: 158 kB), so it grows with it. A jump past this means something else got in. */
const MAX_KB = 200;
const SECRET = /-----BEGIN [A-Z ]*PRIVATE KEY|sk-ant-[\w-]{8}|npm_[A-Za-z0-9]{30}|ghp_[A-Za-z0-9]{30}/;

execFileSync(process.execPath, ["build.mjs"], { cwd, stdio: "inherit" });
const files = (await listFiles({ cwd, dependencies: false })).map((f) => f.replaceAll("\\", "/")).sort();
if (JSON.stringify(files) !== JSON.stringify(EXPECTED)) {
  console.error(`Unexpected package contents:\n  ${files.join("\n  ")}`);
  process.exit(1);
}
for (const file of files) {
  if (SECRET.test(readFileSync(join(cwd, file), "latin1"))) {
    console.error(`${file} looks like it holds a secret`);
    process.exit(1);
  }
}
const { name, version } = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
const packagePath = join(cwd, "dist", `${name}-${version}.vsix`);
await createVSIX({ cwd, dependencies: false, packagePath });
const kb = Math.round(statSync(packagePath).size / 1024);
if (kb > MAX_KB) {
  console.error(`${packagePath} is ${kb} kB, over the ${MAX_KB} kB limit`);
  process.exit(1);
}
console.log(`Dry run only, nothing published.\n${packagePath} (${kb} kB)`);
