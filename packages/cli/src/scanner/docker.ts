import type { DetectionInput } from "../../../core/src/index.ts";
import { installedPackages } from "./install.ts";
import { rowsOf } from "./manifests.ts";
import { imageId, named } from "./names.ts";

const DOCKERFILE = /^(?:Dockerfile|Containerfile)(?:[.-].+)?$|\.(?:dockerfile|containerfile)$/i;
export const COMPOSE_FILE = /^(?:docker-compose[\w.-]*|compose(?:\.[\w-]+)*)\.ya?ml$/;

export const isDockerfile = (fileName: string) => DOCKERFILE.test(fileName);
export const isComposeFile = (fileName: string) => COMPOSE_FILE.test(fileName);

/** A shell word: quoted parts and escaped spaces belong to it. */
const WORD = /(?:[^\s"'\\]|\\[^]|"(?:\\[^]|[^"\\])*"|'[^']*')+/g;

/** ENV and ARG names, base images, and packages that RUN installs. The part after "=" is never kept. */
export function parseDockerfile(text: string, path: string): DetectionInput[] {
  const out: DetectionInput[] = [];
  const rows = rowsOf(text);
  for (let i = 0; i < rows.length; i++) {
    const start = /^\s*(ENV|ARG|FROM|COPY|RUN)\s+(.*)$/i.exec(rows[i]!);
    if (!start) continue;
    // Join continuation lines, remembering where each one starts.
    const line = i + 1;
    const starts: [offset: number, line: number][] = [[0, line]];
    const parts = [start[2]!];
    let length = 0;
    while (/\\\s*$/.test(parts.at(-1)!) && i + 1 < rows.length) {
      const kept = parts.pop()!.replace(/\\\s*$/, " ");
      parts.push(kept);
      length += kept.length;
      do i++;
      while (i + 1 < rows.length && /^\s*(?:#.*)?$/.test(rows[i]!));
      starts.push([length, i + 1]);
      parts.push(rows[i]!);
    }
    const body = parts.join("");

    const instruction = start[1]!.toUpperCase();
    if (instruction === "FROM" || instruction === "COPY") {
      const ref = (instruction === "FROM" ? /^(?:--\S+\s+)*([^\s-]\S*)/ : /(?:^|\s)--from=(\S+)/).exec(body)?.[1];
      const id = ref && imageId(ref);
      if (id) out.push(named("image", id, path, line));
      continue;
    }
    let part = 0; // words come in order, so this only moves forward
    const lineOf = (offset: number) => {
      while (part + 1 < starts.length && starts[part + 1]![0] <= offset) part++;
      return starts[part]![1];
    };
    if (instruction === "RUN") {
      for (const { ecosystem, name, at } of installedPackages(body)) out.push({ ecosystem, identifier: name, file_path: path, line: lineOf(at) });
      continue;
    }
    const words = [...body.matchAll(WORD)];
    // "ENV KEY some value" sets one key. Only the "=" form sets several.
    const legacy = instruction === "ENV" && !words[0]?.[0].includes("=");
    for (const word of legacy ? words.slice(0, 1) : words) {
      const name = /^["']?([A-Za-z_]\w{0,99})(?=["']?(?:=|$))/.exec(word[0])?.[1];
      if (name) out.push({ ecosystem: "env", identifier: name, file_path: path, line: lineOf(word.index) });
    }
  }
  return out;
}

const NAME = "[A-Z][A-Z0-9_]{2,99}";

/** What the line-by-line key pattern in env.ts does not see: images, {A: b} maps and ${KEY}. */
export function parseCompose(text: string, path: string): DetectionInput[] {
  return rowsOf(text).flatMap((row, i) => {
    if (/^\s*#/.test(row)) return [];
    const names = [...row.matchAll(new RegExp(`(?<!\\$)\\$\\{?(${NAME})`, "g"))];
    if (/^\s*(?:-\s*)?(?:environment|args)\s*:\s*[[{]/.test(row)) {
      names.push(...row.matchAll(new RegExp(`[[{,]\\s*["']?(${NAME})(?=["']?\\s*[:=,\\]}])`, "g")));
    }
    const found: DetectionInput[] = names.map((m) => ({ ecosystem: "env", identifier: m[1]!, file_path: path, line: i + 1 }));
    const id = imageId(/^\s*(?:-\s*)?image\s*:\s*["']?([^\s"'#]+)/.exec(row)?.[1] ?? "");
    return id ? [...found, named("image", id, path, i + 1)] : found;
  });
}
