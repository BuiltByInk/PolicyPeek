/** The subset of .gitignore that matters for a scan: *, **, ?, [..], !, / and nested files. */

const ALWAYS = new Set([
  "node_modules", ".git", "dist", "build", "vendor", ".venv", "venv", "__pycache__",
  ".next", ".astro", ".turbo", ".wrangler", "target", "coverage", ".tox", ".terraform",
]);

interface Rule {
  re: RegExp;
  negate: boolean;
  dirOnly: boolean;
}

export function isAlwaysIgnored(dirName: string): boolean {
  return ALWAYS.has(dirName);
}

/** `base` is the directory holding the file, relative to the scan root ("" for the root). */
export function parseIgnore(text: string, base = ""): Rule[] {
  const rules: Rule[] = [];
  for (const raw of text.split(/\r?\n/)) {
    let p = raw.replace(/(?<!\\)\s+$/, "");
    if (!p || p.startsWith("#")) continue;
    const negate = p.startsWith("!");
    if (negate) p = p.slice(1);
    const dirOnly = p.endsWith("/");
    if (dirOnly) p = p.slice(0, -1);
    const anchored = p.includes("/");
    p = p.replace(/^\//, "");
    // Scans run on untrusted pull requests. Many wildcards in one pattern make
    // the regex slow and never occur in a real ignore file.
    if (!p || p.length > 500 || (p.match(/\*+/g) ?? []).length > 8) continue;
    const prefix = base ? `${escape(base)}/` : "";
    try {
      rules.push({ re: new RegExp(`^${prefix}${anchored ? "" : "(?:.*/)?"}${toRegex(p)}$`), negate, dirOnly });
    } catch {
      // Not a pattern we can read, so nothing is hidden by it.
    }
  }
  return rules;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function toRegex(pattern: string): string {
  let out = "";
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!;
    if (pattern.startsWith("**/", i)) {
      out += "(?:.*/)?";
      i += 2;
    } else if (pattern.startsWith("**", i)) {
      out += ".*";
      i += 1;
    } else if (c === "*") out += "[^/]*";
    else if (c === "?") out += "[^/]";
    else if (c === "[" && pattern.indexOf("]", i + 2) !== -1) {
      const end = pattern.indexOf("]", i + 2);
      out += `[${pattern.slice(i + 1, end).replace(/^!/, "^").replace(/\\/g, "\\\\")}]`;
      i = end;
    } else if (c === "\\" && i + 1 < pattern.length) out += escape(pattern[++i]!);
    else out += escape(c);
  }
  return out;
}

/** Last matching rule wins, as in git. */
export function isIgnored(rules: Rule[], path: string, isDir: boolean): boolean {
  let ignored = false;
  for (const r of rules) {
    if ((!r.dirOnly || isDir) && r.re.test(path)) ignored = !r.negate;
  }
  return ignored;
}

export type { Rule as IgnoreRule };
