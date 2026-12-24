// Finds AI vendors in a dropped or pasted project file for /stack/. Runs in the
// browser only. Reuses the CLI's parsers, so both give the same answer.
import { matchDetections, type DetectedVendor, type DetectionInput } from "../../../packages/core/src/index.ts";
import { CATALOG_REGISTRY } from "../../../packages/core/src/registry/index.ts";
import { isDockerfile, parseDockerfile } from "../../../packages/cli/src/scanner/docker.ts";
import { parseEnvNames } from "../../../packages/cli/src/scanner/env.ts";
import { parseManifest } from "../../../packages/cli/src/scanner/manifests.ts";
import { withLocalNames } from "../../../packages/cli/src/scanner/names.ts";

export const MAX_FILE_BYTES = 256 * 1024;
export const TOO_LARGE = "Too large. The limit is 256 KB.";
export const SUPPORTED = "package.json, requirements.txt, pyproject.toml, go.mod, Cargo.toml, .env.example, Dockerfile, .mcp.json or ai-pbom.json";
export const ENV_REFUSED = "Refused and not opened. Files like .env can hold real passwords and API keys. Use .env.example instead, which lists only the key names.";
export const SECRETS_REFUSED = "That looks like it holds real passwords or API keys, so it was not scanned. Take the values out first, or paste .env.example, which lists only the key names.";

export type ManifestKind = "package.json" | "requirements.txt" | "pyproject.toml" | "go.mod" | "Cargo.toml" | ".env.example" | "Dockerfile";

export const isTooLarge = (text: string) => text.length > MAX_FILE_BYTES || new TextEncoder().encode(text).length > MAX_FILE_BYTES;

/** Safe to show: no control, bidi or zero-width characters, and not endless. Not HTML-escaped: use textContent. */
export const cleanText = (s: string, max = 100) => s.slice(0, max * 2).replace(/[\p{Cc}\p{Cf}]/gu, "").slice(0, max);

const ENV_TEMPLATE = /^(?:\.?env\.(?:example|template|sample)|(?:example|template|sample)\.env)$/i;
// Browsers may drop the leading dot of a downloaded file, so "env" and "env.local" count too.
const ENV_FILE = /^\.env|^[._]?env(?![a-z])|\.env(?![a-z])|^\.dev\.vars/i;

/** True for .env, .env.local, prod.env and similar. Ask before opening a file. */
export const isSecretEnvName = (name: string) => {
  const n = cleanText(name, 300).trim();
  return ENV_FILE.test(n) && !ENV_TEMPLATE.test(n);
};

export function kindFromName(name: string): ManifestKind | null {
  if (isSecretEnvName(name)) return null;
  if (ENV_TEMPLATE.test(name)) return ".env.example";
  if (/^requirements[\w.-]*\.txt$/i.test(name)) return "requirements.txt";
  if (isDockerfile(name) || /^dockerfile$/i.test(name)) return "Dockerfile";
  return (["package.json", "pyproject.toml", "go.mod", "Cargo.toml"] as const).find((k) => k.toLowerCase() === name.toLowerCase()) ?? null;
}

/**
 * Runs of blanks become one space, line numbers stay. Some of the shared patterns
 * take seconds on a line with thousands of blanks, which would freeze the tab.
 */
const squeeze = (text: string) => text.replace(/^\uFEFF/, "").replace(/[^\S\n]+/g, " ");

const REQUIREMENT = /^ ?[A-Za-z0-9][\w.-]* ?(?:\[[^\]]*\])? ?(?:[=<>!~;@#].*)?$/;

/** Works out what pasted text is. JSON is handled by stackImport.ts. */
export function kindFromContent(raw: string): ManifestKind | null {
  const text = squeeze(raw);
  const rows = text.split("\n").filter((r) => r.trim() && !/^ ?#/.test(r));
  const first = rows[0];
  if (!first) return null;
  if (/^ ?\[\[? ?(?:project|build-system|dependency-groups|tool\.)/m.test(text)) return "pyproject.toml";
  if (/^ ?\[\[? ?(?:package|workspace|target\.|(?:dev-|build-)?dependencies)/m.test(text)) return "Cargo.toml";
  if (rows.some((r) => /^ ?module \S/.test(r)) || /^ ?require (?:\(|\S+ v\d)/.test(first)) return "go.mod";
  if (/^ ?(?:FROM|ARG) \S/i.test(first) && rows.some((r) => /^ ?FROM \S/i.test(r))) return "Dockerfile";
  if (/^ ?(?:export )?[A-Za-z_]\w* ?=(?!=)/.test(first)) return ".env.example";
  const options = /^ ?(?:-|git\+|https?:|\.{0,2}\/)/;
  if (rows.every((r) => options.test(r) || REQUIREMENT.test(r)) && rows.some((r) => REQUIREMENT.test(r))) return "requirements.txt";
  return null;
}

const PLACEHOLDER = /your|example|change|replace|placeholder|insert|dummy|todo|xxx|\*\*\*|\.\.\.|[<{]/i;

const SECRET_NAME = /(?:key|token|secret|pass|password|passwd|passphrase|pwd|credential|authorization)s?(?:$|[\d_.-])/i;
// Key formats that give themselves away without a name in front of them.
const KNOWN_KEY = /(?<![\w-])(?:sk-|[sr]k_live_|gh[pousr]_|github_pat_|glpat-|xox[abprs]-|hf_|AKIA|AIza)[\w-]{16,}/g;

const looksRandom = (v: string) => v.length >= 16 && /\d/.test(v) && /[a-z]/i.test(v) && !PLACEHOLDER.test(v);

function isSecretPair(name: string, value: string): boolean {
  if (PLACEHOLDER.test(value)) return false;
  if (/^[a-z][\w+.-]*:\/\/[^/@:]*:[^/@]+@/i.test(value)) return true;
  // apiKeyId reads as api_Key_Id, so camelCase names match too.
  return SECRET_NAME.test(name.replace(/([a-z\d])([A-Z])/g, "$1_$2")) && looksRandom(value);
}

/** A guess, for text that came without a file name: does it hold real secret values? */
export function hasSecretValues(raw: string): boolean {
  if (/-----BEGIN [A-Z ]*PRIVATE KEY/.test(raw)) return true;
  const text = squeeze(raw);
  for (const [key] of text.matchAll(KNOWN_KEY)) if (looksRandom(key)) return true;
  // "NAME": "value" anywhere, because JSON can be all on one line. Package specs have a ":" or "@", keys don't.
  for (const [, name, value] of text.replace(/\s+/g, " ").matchAll(/"([\w.-]{1,100})" ?: ?(?="(?:Bearer |Basic )?([^"\s]{1,4000})")/g)) {
    if (isSecretPair(name!, value!) && (value!.includes("://") || !/[:@]/.test(value!))) return true;
  }
  // NAME=value and NAME: value, also commented out, in a YAML list or in a Dockerfile.
  return text.split("\n").some((row) => {
    const m = /^ ?(?:[#-] ?)?(?:(?:export|ENV|ARG) )?([A-Za-z_][\w.-]*) ?[:=](?!=) ?["']?(?:Bearer |Basic )?([^\s"'#]+)/.exec(row);
    return m !== null && isSecretPair(m[1]!, m[2]!);
  });
}

const REGISTRY = withLocalNames(CATALOG_REGISTRY);
const GO_MODULES = new Set(REGISTRY.entries.flatMap((e) => e.go ?? []).map((m) => m.toLowerCase()));

/** Same matching as the CLI. Only names already in the registry come out. */
export function matchVendors(detections: DetectionInput[]): DetectedVendor[] {
  // First mention only: matching compares each repeat with every earlier one.
  const seen = new Map<string, DetectionInput>();
  for (const d of detections) {
    // A new major version of a Go module has a new path: .../foo/v3 is still foo.
    const major = d.ecosystem === "go" && !GO_MODULES.has(d.identifier.toLowerCase());
    const identifier = major ? d.identifier.replace(/\/v\d+$/, "") : d.identifier;
    const key = `${d.ecosystem}:${identifier}`;
    if (!seen.has(key)) seen.set(key, { ...d, identifier });
  }
  return matchDetections([...seen.values()], REGISTRY);
}

export function scanManifest(kind: ManifestKind, raw: string): DetectedVendor[] {
  if (kind === "package.json") return matchVendors(parseManifest(kind, raw, kind));
  const text = squeeze(raw);
  if (kind === "Dockerfile") return matchVendors(parseDockerfile(text, kind));
  if (kind === ".env.example") return matchVendors(parseEnvNames(kind, text, kind));
  return matchVendors(parseManifest(kind, text, kind));
}

/** Adds what a new file showed to what earlier files showed. */
export function mergeVendors(before: DetectedVendor[], next: DetectedVendor[]): DetectedVendor[] {
  const out = new Map(before.map((v) => [v.domain, v]));
  for (const v of next) {
    const old = out.get(v.domain);
    const sources = new Map([...(old?.sources ?? []), ...v.sources].map((s) => [JSON.stringify([s.ecosystem, s.identifier, s.file_path, s.line]), s]));
    out.set(v.domain, { ...v, sources: [...sources.values()] });
  }
  return [...out.values()];
}
