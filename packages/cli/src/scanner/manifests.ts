import type { DetectionInput, FingerprintEcosystem } from "../../../core/src/index.ts";

/** A package name with the 1-based line it is declared on. */
type Found = { name: string; line: number };

/** Longer lines are generated or hostile, never a dependency declaration. */
export const rowsOf = (text: string) => text.split(/\r?\n/).map((row) => (row.length > 4000 ? "" : row));

/** Line starts of the last text asked about: a file is looked up many times in a row. */
let indexed: { text: string; starts: number[] } = { text: "", starts: [0] };

/** 1-based line of an offset. Binary search, so a hostile file with many keys stays fast. */
export function lineAt(text: string, index: number): number {
  if (indexed.text !== text) {
    const starts = [0];
    for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1)) starts.push(at + 1);
    indexed = { text, starts };
  }
  let low = 0;
  let high = indexed.starts.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (indexed.starts[mid]! <= index) low = mid + 1;
    else high = mid;
  }
  return low;
}

/**
 * Blanks out // and block comments and trailing commas outside strings, keeping
 * offsets. One pass, so a hostile file cannot make it slow.
 */
export function stripJsonComments(text: string): string {
  const out = [...text];
  const blank = (from: number, to: number) => {
    for (let i = from; i < to && i < out.length; i++) if (out[i] !== "\n") out[i] = " ";
  };
  let comma = -1; // last comma with nothing but blanks and comments after it
  for (let i = 0; i < out.length; i++) {
    const c = out[i]!;
    if (c === '"') {
      for (i++; i < out.length && out[i] !== '"'; i++) if (out[i] === "\\") i++;
      comma = -1;
    } else if (c === "/" && (out[i + 1] === "/" || out[i + 1] === "*")) {
      const start = i;
      if (out[i + 1] === "/") while (i < out.length && out[i] !== "\n") i++;
      else for (i += 2; i < out.length && !(out[i - 1] === "*" && out[i] === "/" && i > start + 2); ) i++;
      blank(start, i + 1);
    } else if (c === ",") comma = i;
    else if ((c === "}" || c === "]") && comma !== -1) {
      out[comma] = " ";
      comma = -1;
    } else if (!/\s/.test(c)) comma = -1;
  }
  return out.join("");
}

export function parseJsonc(text: string): unknown {
  return JSON.parse(stripJsonComments(text.replace(/^\uFEFF/, "")));
}

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Line of a JSON key, looked for after `section` so a script with the same name is not picked. */
function keyLine(text: string, section: string, key: string): number {
  const start = Math.max(0, text.indexOf(`"${section}"`));
  const at = text.indexOf(`${JSON.stringify(key)}`, start + section.length);
  return lineAt(text, at === -1 ? start : at);
}

function jsonSections(text: string, sections: string[]): (Found & { value: unknown })[] {
  const doc = parseJsonc(text);
  if (!isRecord(doc)) return [];
  const out: (Found & { value: unknown })[] = [];
  for (const section of sections) {
    const deps = doc[section];
    if (!isRecord(deps)) continue;
    for (const [name, value] of Object.entries(deps)) out.push({ name, value, line: keyLine(text, section, name) });
  }
  return out;
}

export function parsePackageJson(text: string): Found[] {
  const sections = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  return jsonSections(text, sections).map(({ name, value, line }) => {
    // "llm": "npm:openai@^4" installs openai under another name.
    const alias = typeof value === "string" ? /^npm:((?:@[^/]+\/)?[^@]+)/.exec(value) : null;
    return { name: alias?.[1] ?? name, line };
  });
}

export const parseComposerJson = (text: string): Found[] =>
  jsonSections(text, ["require", "require-dev"]).map(({ name, line }) => ({ name, line }));

const PY_NAME = /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)/;

export function parseRequirementsTxt(text: string): Found[] {
  return rowsOf(text).flatMap((row, i) => {
    const m = PY_NAME.exec(row);
    return m ? [{ name: m[1]!, line: i + 1 }] : [];
  });
}

/** Cuts a TOML comment, leaving # inside strings alone. */
const cutComment = (row: string) => row.replace(/("(?:\\.|[^"\\])*"|'[^']*')|#.*$/g, (_, str?: string) => str ?? "");
const strings = (row: string) => [...row.matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'/g)].map((m) => m[1] ?? m[2] ?? "");
const withoutStrings = (row: string) => row.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, "");

function* tomlRows(text: string): Generator<{ section: string; row: string; line: number }> {
  let section = "";
  const rows = rowsOf(text);
  for (let i = 0; i < rows.length; i++) {
    const row = cutComment(rows[i]!);
    const header = /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*$/.exec(row);
    if (header && !/^\s*\[\s*["']/.test(row)) section = header[1]!;
    yield { section: header ? `[${section}` : section, row, line: i + 1 };
  }
}

export function parsePyprojectToml(text: string): Found[] {
  const out: Found[] = [];
  let depth = 0; // inside a dependency array
  const readArray = (part: string, line: number) => {
    for (const s of strings(part)) {
      const m = PY_NAME.exec(s);
      if (m) out.push({ name: m[1]!, line });
    }
    const bare = withoutStrings(part);
    depth += (bare.match(/\[/g) ?? []).length - (bare.match(/\]/g) ?? []).length;
  };
  for (const { section, row, line } of tomlRows(text)) {
    if (depth > 0) {
      readArray(row, line);
      continue;
    }
    const kv = /^\s*["']?([A-Za-z0-9._-]+)["']?\s*=\s*(.*)$/.exec(row);
    if (!kv) continue;
    const [, key, value] = kv as unknown as [string, string, string];
    const isArray =
      (section === "project" && key === "dependencies") ||
      section === "project.optional-dependencies" ||
      section === "dependency-groups" ||
      (section === "tool.uv" && key === "dev-dependencies");
    if (isArray) readArray(value, line);
    else if (/^tool\.poetry\.(?:group\.[^.]+\.)?(?:dev-)?dependencies$/.test(section) && key !== "python") {
      out.push({ name: key, line });
    }
  }
  return out;
}

export function parseCargoToml(text: string): Found[] {
  const out: Found[] = [];
  for (const { section, row, line } of tomlRows(text)) {
    const header = /^\[(?:.*\.)?(?:dev-|build-)?dependencies\.["']?([A-Za-z0-9_-]+)["']?$/.exec(section);
    if (header) out.push({ name: header[1]!, line });
    const renamed = /(?:^|[{,\s])package\s*=\s*"([^"]+)"/.exec(row)?.[1];
    if (/^(?:.*\.)?(?:dev-|build-)?dependencies$/.test(section)) {
      const key = /^\s*["']?([A-Za-z0-9_-]+)["']?\s*(?:=|\.)/.exec(row);
      if (key) out.push({ name: renamed ?? key[1]!, line });
    } else if (renamed && /(?:^|\.)(?:dev-|build-)?dependencies\./.test(section)) out.push({ name: renamed, line });
  }
  return out;
}

/** Direct requirements only: "// indirect" lines are someone else's choice. */
export function parseGoMod(text: string): Found[] {
  const out: Found[] = [];
  let block = false;
  rowsOf(text).forEach((row, i) => {
    if (/^\s*require\s*\(/.test(row)) block = true;
    else if (block && /^\s*\)/.test(row)) block = false;
    else if (!/\/\/\s*indirect/.test(row)) {
      const m = (block ? /^\s*([^\s/][^\s]*)\s+v\S+/ : /^\s*require\s+(\S+)\s+v\S+/).exec(row);
      if (m) out.push({ name: m[1]!, line: i + 1 });
    }
  });
  return out;
}

export function parseGemfile(text: string): Found[] {
  return rowsOf(text).flatMap((row, i) => {
    const m = /^\s*gem[\s(]+["']([^"']+)["']/.exec(row);
    return m ? [{ name: m[1]!, line: i + 1 }] : [];
  });
}

const PARSERS: [RegExp, FingerprintEcosystem, (text: string) => Found[]][] = [
  [/^package\.json$/, "npm", parsePackageJson],
  [/^requirements[\w.-]*\.txt$/, "pypi", parseRequirementsTxt],
  [/^pyproject\.toml$/, "pypi", parsePyprojectToml],
  [/^go\.mod$/, "go", parseGoMod],
  [/^Cargo\.toml$/, "cargo", parseCargoToml],
  [/^Gemfile$/, "rubygems", parseGemfile],
  [/^composer\.json$/, "composer", parseComposerJson],
];

export const isManifest = (fileName: string) => PARSERS.some(([re]) => re.test(fileName));

export function parseManifest(fileName: string, text: string, path: string): DetectionInput[] {
  const parser = PARSERS.find(([re]) => re.test(fileName));
  if (!parser) return [];
  const [, ecosystem, parse] = parser;
  return parse(text).map(({ name, line }) => ({ ecosystem, identifier: name, file_path: path, line }));
}
