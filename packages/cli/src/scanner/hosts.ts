import type { DetectionInput, RegistryDocument } from "../../../core/src/index.ts";

const SOURCE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|py|go|rs|rb|php)$/;
export const isSourceFile = (fileName: string) => SOURCE.test(fileName);

/** Finds known vendor API hosts. Returns only host names already in the registry. */
export function hostMatcher(registry: RegistryDocument): (text: string, path: string) => DetectionInput[] {
  const hosts = registry.entries.flatMap((e) => e.api_hosts ?? []);
  if (hosts.length === 0) return () => [];
  const alternatives = hosts.sort((a, b) => b.length - a.length).map((h) => h.replaceAll(".", "\\."));
  const re = new RegExp(`(?<![\\w.-])(?:${alternatives.join("|")})(?![\\w-]|\\.\\w)`, "gi");
  return (text, path) => {
    const out: DetectionInput[] = [];
    let line = 1;
    let last = 0;
    for (const m of text.matchAll(re)) {
      for (let i = last; i < m.index; i++) if (text.charCodeAt(i) === 10) line++;
      last = m.index;
      out.push({ ecosystem: "host", identifier: m[0].toLowerCase(), file_path: path, line });
    }
    return out;
  };
}
