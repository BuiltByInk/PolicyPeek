import { applyEdits, modify, parseTree, findNodeAtLocation } from "jsonc-parser";
import { DEFAULT_CONFIG } from "./findings.ts";

/**
 * What a new policypeek.json holds: the policy already in use, spelled out. No
 * "$schema", because the editor would download that address on its own.
 */
export const NEW_CONFIG = `${JSON.stringify({ ...DEFAULT_CONFIG, rules: {}, ignore_paths: [], custom_mappings: {} }, null, 2)}\n`;

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** policypeek.json with one more allowed domain. Keeps comments and formatting. */
export function allowDomain(current: string | null, domain: string): string {
  if (!DOMAIN.test(domain)) throw new Error("Not a domain");
  if (current === null) return `${JSON.stringify({ ...DEFAULT_CONFIG, rules: { allow_domains: [domain] } }, null, 2)}\n`;
  const formattingOptions = { insertSpaces: !/^\t/m.test(current), tabSize: 2, eol: current.includes("\r\n") ? "\r\n" : "\n" };
  const tree = parseTree(current, [], { allowTrailingComma: true });
  const list = tree && findNodeAtLocation(tree, ["rules", "allow_domains"]);
  if (list?.children?.some((n) => String(n.value).toLowerCase() === domain)) return current;
  const edits = list
    ? modify(current, ["rules", "allow_domains", list.children?.length ?? 0], domain, { formattingOptions, isArrayInsertion: true })
    : modify(current, ["rules", "allow_domains"], [domain], { formattingOptions });
  return applyEdits(current, edits);
}
