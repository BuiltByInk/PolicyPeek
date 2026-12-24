import type { DetectionInput } from "../../../core/src/index.ts";
import { rowsOf } from "./manifests.ts";
import { named, providerId } from "./names.ts";

/** Not .tfvars or .tfstate: those hold values. */
export const isTerraform = (fileName: string) => /\.tf$/.test(fileName);

const RESOURCES: [RegExp, string][] = [
  [/^aws_bedrock/, "bedrock"],
  [/^google_vertex_ai_/, "vertex"],
];

/** "replicate" and "vertex" are ordinary words, so they need a word that fits an API next to them. */
const VARIABLE =
  /(?:^|[_-])(?:(azure[_-]?openai|openai|anthropic|claude|cohere|mistral(?:ai)?|deepseek|elevenlabs|perplexity|gemini|bedrock|hugging[_-]?face|vertex[_-]?ai)(?=[_-]|$)|(replicate|vertex)[_-](?:api[_-]?)?(?:key|token|secret|project|location|model)$)/;

function variableVendor(name: string): string | null {
  const m = VARIABLE.exec(name.toLowerCase());
  if (m) return providerId(m[1] ?? m[2]!);
  return /^hf_(?:api_)?token$/i.test(name) ? "huggingface" : null;
}

/** Provider, resource and variable names. Defaults and arguments are never kept. */
export function parseTerraform(text: string, path: string): DetectionInput[] {
  const out: DetectionInput[] = [];
  let heredoc: string | null = null;
  let comment = false;
  let depth = 0; // inside required_providers
  rowsOf(text).forEach((raw, i) => {
    if (heredoc !== null) {
      if (raw.trim() === heredoc) heredoc = null;
      return;
    }
    // Comments go, strings stay.
    let row = "";
    for (const m of raw.matchAll(/"(?:\\.|[^"\\])*"|\/\*|\*\/|\/\/|#|[^]/g)) {
      if (comment) comment = m[0] !== "*/";
      else if (m[0] === "/*") comment = true;
      else if (m[0] === "//" || m[0] === "#") break;
      else row += m[0];
    }
    const bare = row.replace(/"(?:\\.|[^"\\])*"/g, '""');
    heredoc = /<<[-~]?\s*(\w+)\s*$/.exec(bare)?.[1] ?? null;
    const add = (id: string | null) => void (id && out.push(named("terraform", id, path, i + 1)));

    if (depth === 0) {
      const block = /^\s*(provider|variable|resource|data|ephemeral)\s+"?([\w-]{1,200})"?/.exec(row);
      if (block) {
        const [, kind, name] = block as unknown as [string, string, string];
        if (kind === "provider") add(providerId(name));
        else if (kind === "variable") {
          const id = variableVendor(name);
          if (id) add(id);
          else out.push({ ecosystem: "env", identifier: name.toUpperCase(), file_path: path, line: i + 1 });
        } else add(RESOURCES.find(([re]) => re.test(name))?.[1] ?? providerId(name.split("_", 1)[0]!));
        return;
      }
    }
    const opening = depth === 0 ? /^\s*required_providers\s*\{/.exec(row) : null;
    if (depth === 0 && !opening) return;
    const inside = opening ? row.slice(opening[0].length) : row;
    if (opening || depth === 1) add(providerId(/^\s*([\w-]+)\s*=/.exec(inside)?.[1] ?? ""));
    add(providerId(/(?:^|[\s{,])source\s*=\s*"[^"]*\/([\w-]+)"/.exec(inside)?.[1] ?? ""));
    depth += (bare.match(/\{/g) ?? []).length - (bare.match(/\}/g) ?? []).length;
    if (depth < 0) depth = 0;
  });
  return out;
}
