import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestContext } from "node:test";

/** In every fixture value. Must never appear in anything the extension shows or keeps. */
export const SECRET = "canary-value-123";

export const REPO: Record<string, string> = {
  "package.json": JSON.stringify({ name: "demo", dependencies: { "@anthropic-ai/sdk": "^1", express: "^5" }, devDependencies: { llm: "npm:openai@^4" } }, null, 2),
  "api/requirements.txt": "flask==3\nopenai>=1  # sdk\n",
  "ml/pyproject.toml": '[project]\nname = "ml"\ndependencies = [\n  "cohere>=5",\n]\n',
  "go/go.mod": "module x\n\nrequire github.com/sashabaranov/go-openai/v9 v9.0.0\n",
  "rs/Cargo.toml": '[dependencies]\nasync-openai = "0.2"\n',
  ".env": `ELEVENLABS_API_KEY=${SECRET}\n`,
  ".env.local": `ELEVENLABS_API_KEY=${SECRET}\n`,
  ".dev.vars": `ELEVENLABS_API_KEY=${SECRET}\n`,
  ".env.example": `# keys\nOPENAI_API_KEY=${SECRET}\nMY_PRIVATE_THING=${SECRET}\n`,
  "wrangler.toml": `[vars]\nANTHROPIC_API_KEY = "${SECRET}"\n`,
  ".mcp.json": JSON.stringify({ mcpServers: { x: { url: `https://mcp.unlisted.dev/${SECRET}?k=${SECRET}`, headers: { Authorization: SECRET } } } }, null, 2),
  ".cursor/mcp.json": JSON.stringify({ mcpServers: { n: { command: "npx", args: ["-y", "@notionhq/notion-mcp-server"], env: { NOTION_TOKEN: SECRET } } } }, null, 2),
  "node_modules/openai/package.json": '{"dependencies":{"cohere-ai":"1"}}',
  "other/mcp.json": '{"mcpServers":{"x":{"url":"https://mcp.elsewhere.dev"}}}',
};

export function makeRepo(t: TestContext, files: Record<string, string> = REPO): string {
  const root = mkdtempSync(join(tmpdir(), "pp-vscode-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
