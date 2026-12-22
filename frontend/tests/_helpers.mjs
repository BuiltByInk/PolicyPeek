import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const FRONTEND_DIR = fileURLToPath(new URL("..", import.meta.url));
export const ASTRO_BIN = join(FRONTEND_DIR, "node_modules/astro/bin/astro.mjs");

export function runAstroBuild(outDir, { cwd = FRONTEND_DIR, env = process.env, stdio = "pipe" } = {}) {
  const buildEnv = { ...env, ASTRO_TELEMETRY_DISABLED: "1" };
  return execFileSync(process.execPath, [ASTRO_BIN, "build", "--outDir", outDir], { cwd, env: buildEnv, stdio });
}

export function toFileUrl(p) {
  return pathToFileURL(p).href;
}
