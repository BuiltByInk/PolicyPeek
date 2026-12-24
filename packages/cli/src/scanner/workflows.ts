import type { DetectionInput } from "../../../core/src/index.ts";
import { rowsOf } from "./manifests.ts";

export const isWorkflow = (path: string) => /(?:^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(path);

/** Names in ${{ secrets.NAME }} and ${{ secrets['NAME'] }}. A workflow never holds the value. */
export function parseWorkflow(text: string, path: string): DetectionInput[] {
  return rowsOf(text).flatMap((row, i) => {
    if (/^\s*#/.test(row)) return [];
    return row
      .split("${{")
      .slice(1)
      .flatMap((part) => [...part.split("}}", 1)[0]!.matchAll(/(?<![\w.-])secrets\s*(?:\.\s*|\[\s*')([A-Za-z_]\w{0,99})/gi)])
      .map((m) => ({ ecosystem: "env" as const, identifier: m[1]!.toUpperCase(), file_path: path, line: i + 1 }));
  });
}
