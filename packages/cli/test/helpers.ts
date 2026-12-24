import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestContext } from "node:test";
import { rmSync } from "node:fs";
import { painter } from "../src/formatters/pretty.ts";
import type { Io } from "../src/io.ts";
import { main } from "../src/main.ts";

/** Appears in every fixture value. Must never appear in any output. */
export const SECRET = "super-secret-123";

/** A Node + Python + Go repo with env files and MCP configs, all values secret. */
export const REPO: Record<string, string> = {
  "package.json": JSON.stringify(
    { name: "demo", scripts: { openai: SECRET }, dependencies: { openai: "^4.0.0", express: "^5" }, devDependencies: { llm: "npm:@mistralai/mistralai@^1" } },
    null,
    2,
  ),
  "services/api/requirements.txt": "flask==3\nanthropic>=0.40  # sdk\nlangchain_openai[all]~=0.2\n",
  "services/ml/pyproject.toml": `[project]
name = "ml"
dependencies = [
  "cohere[aiohttp]>=5",  # "deepl" is only a comment
  "numpy",
]
[tool.poetry.dependencies]
python = "^3.12"
elevenlabs = { version = "1", extras = ["pyaudio"] }
[tool.other]
deepl = "not a dependency"
`,
  "worker/go.mod": "module x\n\ngo 1.23\n\nrequire (\n\tgithub.com/openai/openai-go/v2 v2.1.0\n\tgithub.com/slack-go/slack v0.15.0 // indirect\n)\n",
  ".env": `ELEVENLABS_API_KEY=${SECRET}\nREPLIT_SECRET=${SECRET}\n`,
  ".env.example": `# comment\nOPENAI_API_KEY=${SECRET}\nexport DEEPSEEK_API_KEY="${SECRET}"\nMY_PRIVATE_THING=${SECRET}\n`,
  "docker-compose.yml": `services:\n  app:\n    environment:\n      PERPLEXITY_API_KEY: ${SECRET}\n      - MISTRAL_API_KEY=${SECRET}\n`,
  "wrangler.toml": `[vars]\nDEEPL_AUTH_KEY = "${SECRET}"\n`,
  ".mcp.json": JSON.stringify(
    {
      mcpServers: {
        notion: { command: "npx", args: ["-y", "@notionhq/notion-mcp-server@latest", `--token=${SECRET}`], env: { NOTION_TOKEN: SECRET } },
        remote: { url: `https://mcp.unrated.example/${SECRET}/sse?key=${SECRET}`, headers: { Authorization: `Bearer ${SECRET}` } },
        internal: { url: `http://tools.corp.internal/${SECRET}` },
      },
    },
    null,
    2,
  ),
  ".cursor/mcp.json": `{\n  // comments are allowed here\n  "mcpServers": { "figma": { "url": "https://mcp.figma.com/mcp", }, },\n}`,
  "src/client.py": `KEY = "${SECRET}"\nBASE = "https://api.stability.ai/v2"\nNOT = "https://notapi.stability.ai"\n`,
  "node_modules/x/package.json": `{"dependencies":{"@runwayml/sdk":"1"}}`,
  ".gitignore": "generated/\n",
  "generated/client.ts": `fetch("https://api.elevenlabs.io")`,
};

/** The same repo without the vendors that fail the default policy. */
const { "wrangler.toml": _deepl, "src/client.py": _stability, ...PASSING } = REPO;
export { PASSING };

export function tempRepo(t: TestContext, files: Record<string, string> = REPO): string {
  const dir = mkdtempSync(join(tmpdir(), "policypeek-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

export interface Run {
  code: number;
  out: string;
  err: string;
  requests: { url: string; init: RequestInit }[];
}
type Handler = (path: string, init: RequestInit) => { status?: number; body: unknown };

/** Runs the CLI in-process. With no `api`, any network use fails the test. */
export async function run(cwd: string, argv: string[], opts: { api?: Handler; env?: Io["env"]; answers?: string[] } = {}): Promise<Run> {
  const result: Run = { code: -1, out: "", err: "", requests: [] };
  const { writeFileSync: write } = await import("node:fs");
  const io: Io = {
    cwd,
    env: opts.env ?? {},
    paint: painter(false),
    ask: opts.answers ? async () => opts.answers!.shift() ?? "" : null,
    out: (s) => void (result.out += s),
    err: (s) => void (result.err += `${s}\n`),
    write: (s, path) => (path ? write(join(cwd, path), s) : io.out(s)),
    fetch: async (input, init = {}) => {
      result.requests.push({ url: String(input), init });
      if (!opts.api) throw new Error("network used");
      const { status = 200, body } = opts.api(new URL(String(input)).pathname, init);
      return Response.json(body, { status });
    },
  };
  result.code = await main(argv, io);
  return result;
}
