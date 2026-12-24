import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { painter, type Paint } from "./formatters/pretty.ts";
import { CliError } from "./errors.ts";

export const VERSION = "0.1.0";

/** Everything a command touches outside its arguments, so tests can watch it. */
export interface Io {
  cwd: string;
  env: Record<string, string | undefined>;
  fetch: typeof fetch;
  paint: Paint;
  /** Asks a question. Null when nobody is there to answer. */
  ask: ((question: string) => Promise<string>) | null;
  out(text: string): void;
  err(text: string): void;
  /** To a file when `path` is given, else to stdout. */
  write(text: string, path?: string): void;
}

export function processIo(): Io {
  const io: Io = {
    cwd: process.cwd(),
    env: process.env,
    fetch: (...a) => fetch(...a),
    paint: painter(Boolean(process.stdout.isTTY) && !process.env.NO_COLOR),
    ask: null,
    out: (text) => void process.stdout.write(text),
    err: (text) => void process.stderr.write(`${text}\n`),
    write(text, path) {
      if (!path) return io.out(text);
      try {
        writeFileSync(resolve(io.cwd, path), text);
      } catch {
        throw new CliError(`Could not write ${path}`);
      }
      io.err(`Wrote ${path}`);
    },
  };
  return io;
}
