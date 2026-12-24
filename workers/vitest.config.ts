import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["policy-watcher/{src,test}/**/*.test.ts"] } });
