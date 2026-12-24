import { run } from "./main.ts";

process.exitCode = await run({ env: process.env, fetch, out: (line) => void process.stdout.write(`${line}\n`) });
