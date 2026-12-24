// Fills a checkout of BuiltByInk/policypeek-action from this template and the built bundle.
// It copies and checks files. It never commits, tags or pushes.
//
//   node docs/action-repo-template/sync-from-monorepo.mjs ../policypeek-action
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { builtinModules } from "node:module";
import { fileURLToPath } from "node:url";

const TEMPLATE = dirname(fileURLToPath(import.meta.url));
const MONOREPO = resolve(TEMPLATE, "../..");

/** Published path to source path in the monorepo. Nothing else is published. */
export const FILES = {
  "action.yml": "docs/action-repo-template/action.yml",
  "README.md": "docs/action-repo-template/README.md",
  LICENSE: "docs/action-repo-template/LICENSE",
  "package.json": "docs/action-repo-template/package.json",
  "dist/index.js": "action/dist/index.js",
};
const RUNTIMES = ["node20", "node24"];
const COLORS = ["white", "black", "yellow", "blue", "green", "orange", "red", "purple", "gray-dark"];

const read = (...path) => readFileSync(join(...path), "utf8").replace(/\r\n/g, "\n");
const inside = (root, path) => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};
/** Everything above `runs:`, which is what users and the Marketplace see. */
const publicPart = (actionYml) => actionYml.split(/^runs:/m)[0];

/** Names under a top-level key of action.yml, such as every input. */
export function names(actionYml, key) {
  const block = actionYml.match(new RegExp(`^${key}:\\n((?:(?: .*)?\\n)*)`, "m"))?.[1] ?? "";
  return [...block.matchAll(/^ {2}([\w-]+):/gm)].map((m) => m[1]);
}

/** Module specifiers in static imports, re-exports, import(), require() and new URL(…, import.meta.url). */
export function moduleSpecifiers(js) {
  const patterns = [
    /^\s*(?:import|export)\s[^;"'`]*?\bfrom\s*["']([^"'\n]+)["']/gm,
    /^\s*import\s*["']([^"'\n]+)["']/gm,
    /\b(?:import|require)\(\s*["'`]([^"'`\n]+)["'`]\s*\)/g,
    /\bnew URL\(\s*["'`]([^"'`\n]+)["'`]\s*,\s*import\.meta\.url/g,
  ];
  return [...new Set(patterns.flatMap((p) => [...js.matchAll(p)].map((m) => m[1])))];
}

/** Problems that would stop the folder working as a repository of its own. Empty when it is fine. */
export function validateRepo(dir) {
  const missing = Object.keys(FILES).filter((f) => !existsSync(join(dir, f)));
  if (missing.length) return missing.map((f) => `Missing ${f}`);
  const problems = [];
  const yml = read(dir, "action.yml");
  const value = (pattern) => yml.match(pattern)?.[1].trim();

  for (const key of ["name", "description"]) if (!value(new RegExp(`^${key}: (.+)$`, "m"))) problems.push(`action.yml has no ${key}`);
  if (!value(/^ {2}icon: (.+)$/m)) problems.push("action.yml has no branding icon");
  if (!COLORS.includes(value(/^ {2}color: (.+)$/m))) problems.push("action.yml has no branding color that GitHub allows");
  const using = value(/^ {2}using: (.+)$/m);
  if (!RUNTIMES.includes(using)) problems.push(`GitHub's runner does not support "using: ${using}". Use ${RUNTIMES.join(" or ")}`);
  if (value(/^ {2}main: (.+)$/m) !== "dist/index.js") problems.push("action.yml must run dist/index.js");

  // Without this, Node may read the bundle as CommonJS and stop at its first import.
  if (JSON.parse(read(dir, "package.json")).type !== "module") problems.push('package.json needs "type": "module"');

  // Users get this repo and nothing else: no node_modules and no monorepo folders.
  const bundle = join(dir, "dist/index.js");
  for (const spec of moduleSpecifiers(read(bundle))) {
    if (spec.startsWith("node:") || builtinModules.includes(spec)) continue;
    const target = resolve(dirname(bundle), spec);
    if (!spec.startsWith(".")) problems.push(`dist/index.js imports the package "${spec}", which would not be installed`);
    else if (!inside(dir, target) || !existsSync(target)) problems.push(`dist/index.js has a broken relative import: ${spec}`);
  }

  const readme = read(dir, "README.md");
  for (const [, link] of readme.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)) {
    if (!inside(dir, resolve(dir, link)) || !existsSync(join(dir, link))) problems.push(`README.md has a broken link: ${link}`);
  }
  return problems;
}

/** Copies the published files into `target` and returns their names. Throws before copying when the sources disagree. */
export function sync(target, monorepo = MONOREPO) {
  const missing = Object.values(FILES).filter((f) => !existsSync(join(monorepo, f)));
  if (missing.length) throw new Error(`Not found in the monorepo: ${missing.join(", ")}`);
  if (publicPart(read(monorepo, FILES["action.yml"])) !== publicPart(read(monorepo, "action/action.yml"))) {
    throw new Error("The template's action.yml differs from action/action.yml above `runs:`. Copy the change across, and update README.md.");
  }
  if (read(monorepo, FILES.LICENSE) !== read(monorepo, "LICENSE")) throw new Error("The template's LICENSE differs from the monorepo's");

  if (inside(resolve(monorepo), resolve(target))) throw new Error("The target must be outside the monorepo");
  mkdirSync(target, { recursive: true });
  const root = realpathSync(target);
  for (const [to, from] of Object.entries(FILES)) {
    mkdirSync(dirname(join(root, to)), { recursive: true });
    copyFileSync(join(monorepo, from), join(root, to));
  }
  const problems = validateRepo(root);
  if (problems.length) throw new Error(`Copied, but not ready to publish:\n- ${problems.join("\n- ")}`);
  return Object.keys(FILES);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [target, ...rest] = process.argv.slice(2);
  if (!target || target.startsWith("-") || rest.length) {
    console.error("Usage: node docs/action-repo-template/sync-from-monorepo.mjs <path to the policypeek-action checkout>");
    process.exit(2);
  }
  try {
    const files = sync(resolve(target));
    console.log(`Copied and checked ${files.length} files in ${resolve(target)}:\n${files.map((f) => `  ${f}`).join("\n")}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
