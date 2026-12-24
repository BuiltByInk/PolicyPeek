import { createInterface } from "node:readline/promises";
import { processIo } from "./io.ts";
import { main } from "./main.ts";

const io = processIo();
if (process.stdin.isTTY && process.stdout.isTTY) {
  io.ask = async (question) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await rl.question(question);
    } finally {
      rl.close();
    }
  };
}
process.exitCode = await main(process.argv.slice(2), io);
