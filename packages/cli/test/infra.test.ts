import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { describe, it, type TestContext } from "node:test";
import { scanDirectory } from "../src/scanner/index.ts";
import { parseDockerfile } from "../src/scanner/docker.ts";
import { run, SECRET, tempRepo } from "./helpers.ts";

function found(t: TestContext, files: Record<string, string>): string[] {
  const { vendors, warnings } = scanDirectory(tempRepo(t, files));
  assert.deepEqual(warnings, []);
  return vendors.flatMap((v) => v.sources.map((s) => `${v.domain} ${s.identifier} ${s.file_path}:${s.line}`)).sort();
}

describe("Docker", () => {
  it("reads ENV and ARG names, across continuation lines", (t) => {
    const text = [
      "ARG COHERE_API_KEY",
      "FROM node:22 AS base",
      `ENV OPENAI_API_KEY=${SECRET} NODE_ENV=production \\`,
      "    # a comment in the middle",
      `    MISTRAL_API_KEY="${SECRET} with spaces" \\`,
      "",
      `    DEEPSEEK_API_KEY='${SECRET}'`,
      `ENV ANTHROPIC_API_KEY ${SECRET} FIGMA_API_KEY=not-a-key`,
      `# ENV NOTION_TOKEN=${SECRET}`,
      `arg HF_TOKEN=${SECRET}`,
      `RUN echo ENV KAGI_API_KEY=${SECRET}`,
    ].join("\n");
    assert.deepEqual(found(t, { Dockerfile: text }), [
      "claude.com ANTHROPIC_API_KEY Dockerfile:8",
      "cohere.com COHERE_API_KEY Dockerfile:1",
      "deepseek.com DEEPSEEK_API_KEY Dockerfile:7",
      "huggingface.co HF_TOKEN Dockerfile:10",
      "mistral.ai MISTRAL_API_KEY Dockerfile:5",
      "openai.com OPENAI_API_KEY Dockerfile:3",
    ]);
  });

  it("does not read a key name out of a quoted value", () => {
    const names = parseDockerfile('ENV A="x OPENAI_API_KEY=1" B=x\\ COHERE_API_KEY=2 C=3', "Dockerfile").map((d) => d.identifier);
    assert.deepEqual(names, ["A", "B", "C"]);
  });

  it("knows AI images by any tag, digest or mirror, and reports only the known part", (t) => {
    const got = found(t, {
      "Dockerfile.gpu": "FROM --platform=linux/amd64 registry.corp.internal:5000/ollama/ollama:0.5@sha256:abc AS o\nCOPY --from=ghcr.io/huggingface/text-generation-inference:3 /a /b\nFROM ollama/ollama-lookalike\n",
      "api.dockerfile": "FROM r8.im/acme/private-model@sha256:abc\n",
      "docker-compose.yml": "services:\n  a:\n    image: 'docker.n8n.io/n8nio/n8n:latest'\n  b:\n    image: nvcr.io/nim/meta/llama3:1\n  # image: vllm/vllm-openai\n",
    });
    assert.deepEqual(got, [
      "huggingface.co image:huggingface Dockerfile.gpu:2",
      "n8n.io image:n8nio/n8n docker-compose.yml:3",
      "nvidia.com image:nvcr.io/nim docker-compose.yml:5",
      "ollama.com image:ollama/ollama Dockerfile.gpu:1",
      "replicate.com image:r8.im api.dockerfile:1",
    ]);
  });

  /** Each package a RUN line installs, as "ecosystem name". */
  const installs = (run: string) => parseDockerfile(`FROM x\nRUN ${run}`, "Dockerfile").map((d) => `${d.ecosystem} ${d.identifier}`);

  it("finds AI SDKs that RUN installs with pip, uv, npm, pnpm and yarn, on the right line", (t) => {
    const text = [
      "FROM python:3.12",
      "RUN pip install openai",
      "RUN uv pip install --system anthropic==0.40.0",
      "RUN npm install @mistralai/mistralai@latest",
      "RUN pnpm add cohere-ai",
      "run yarn add groq-sdk",
      "RUN apt-get update && apt-get install -y curl \\",
      "    # not the app's own code",
      "    && pip install --no-cache-dir \\",
      "      flask \\",
      '      "langchain_openai[all]>=0.2" \\',
      "      elevenlabs",
      "# RUN pip install deepl",
      "RUN npm ci && pip install -r requirements.txt",
    ].join("\n");
    assert.deepEqual(found(t, { Dockerfile: text }), [
      "claude.com anthropic Dockerfile:3",
      "cohere.com cohere-ai Dockerfile:5",
      "elevenlabs.io elevenlabs Dockerfile:12",
      "groq.com groq-sdk Dockerfile:6",
      "mistral.ai @mistralai/mistralai Dockerfile:4",
      "openai.com langchain_openai Dockerfile:11",
      "openai.com openai Dockerfile:2",
    ]);
  });

  it("knows the usual ways to write an install", () => {
    const cases: Record<string, string[]> = {
      "pip3 install openai": ["pypi openai"],
      "/venv/bin/pip3.12 --no-cache-dir install 'openai[voice]~=1.0' anthropic": ["pypi openai", "pypi anthropic"],
      "python3 -m pip install openai>=1.0 > /tmp/anthropic 2>&1": ["pypi openai"],
      "--mount=type=cache,target=/root/.cache --network=default pip install openai": ["pypi openai"],
      '["pip", "install", "openai==1"]': ["pypi openai"],
      '--mount=type=cache,target=/c ["npm", "install", "-g", "openai"]': ["npm openai"],
      "set -eux; (PIP_NO_INPUT=1 sudo pip install openai) || true": ["pypi openai"],
      "if [ -f x ]; then npm i openai@4 --save-exact; else yarn global add openai; fi": ["npm openai", "npm openai"],
      "npm install llm@npm:openai@^4 @anthropic-ai/sdk@0.30": ["npm openai", "npm @anthropic-ai/sdk"],
      "pnpm add -w -D openai && pnpm --filter web add cohere-ai": ["npm openai", "npm cohere-ai"],
      "pip install openai # anthropic": ["pypi openai"],
      'pip install "openai @ https://files.example/openai.whl"': ["pypi openai"],
    };
    for (const [run, want] of Object.entries(cases)) assert.deepEqual(installs(run), want, run);
  });

  it("does not take a package from another command, an option's value, a path or a URL", () => {
    for (const run of [
      "echo pip install openai", 'echo "x && pip install openai"', "pip uninstall openai", "pip download openai", "uv pip uninstall openai", "npm run openai",
      "npm uninstall openai", "yarn remove openai", "pip install --no-binary openai .", "pip install -r openai -c anthropic -e openai", "pip install -t openai .",
      "npm install --registry openai", "npm install -w openai", "pip install ./openai /tmp/openai.whl", "npm install openai/openai-node ./openai",
      "pip install git+https://github.com/openai/openai-python", "npm install https://npm.example/openai.tgz", "pip install $OPENAI ${ANTHROPIC}",
      "pip install 'openai", 'pip install "openai', '["pip", "install", "openai"', "python -m venv openai", "python setup.py install openai", "pip",
    ]) assert.deepEqual(installs(run), [], run);
  });

  it("reads every docker-compose*.yml, inline maps and ${KEY}", (t) => {
    const got = found(t, {
      "docker-compose-prod.eu.yaml": `services:\n  a:\n    environment: { OPENAI_API_KEY: ${SECRET}, "COHERE_API_KEY": x }\n    command: run --key \${GEMINI_API_KEY:-${SECRET}} $$KAGI_API_KEY\n`,
      "compose.yml": `services:\n  a:\n    environment: ["MISTRAL_API_KEY=${SECRET}"]\n`,
    });
    assert.deepEqual(got, [
      "cohere.com COHERE_API_KEY docker-compose-prod.eu.yaml:3",
      "google.com GEMINI_API_KEY docker-compose-prod.eu.yaml:4",
      "mistral.ai MISTRAL_API_KEY compose.yml:3",
      "openai.com OPENAI_API_KEY docker-compose-prod.eu.yaml:3",
    ]);
  });
});

describe("GitHub Actions", () => {
  it("reads secret names in workflows only", (t) => {
    const yaml = [
      "env:",
      "  A: ${{ secrets.OPENAI_API_KEY }}",
      "  B: ${{ secrets['ANTHROPIC_API_KEY'] || secrets.cohere_api_key }}",
      "  C: ${{ vars.MISTRAL_API_KEY }} secrets.DEEPSEEK_API_KEY",
      "  D: ${{ secrets.MY_PRIVATE_THING }}",
      "  # ${{ secrets.NOTION_TOKEN }}",
    ].join("\n");
    assert.deepEqual(found(t, { ".github/workflows/ci.yml": yaml, "other/ci.yml": yaml, ".github/dependabot.yml": yaml }), [
      "claude.com ANTHROPIC_API_KEY .github/workflows/ci.yml:3",
      "cohere.com COHERE_API_KEY .github/workflows/ci.yml:3",
      "openai.com OPENAI_API_KEY .github/workflows/ci.yml:2",
    ]);
  });
});

describe("Terraform", () => {
  it("reads provider blocks, required providers, resources and variable names", (t) => {
    const tf = `terraform {
  required_providers {
    aws = { source = "hashicorp/aws" }
    ai = {
      source  = "acme/openai" # mirror
    }
    anthropic = { source = "acme/anthropic" }
  }
}
provider "cohere" {
  api_key = "${SECRET}"
}
variable "huggingface_token" { default = "${SECRET}" }
variable "azure_openai_key" {}
variable "notion_token" {}
resource "aws_bedrock_custom_model" "x" {}
data "google_vertex_ai_index" "y" {}
variable "replicate_api_token" {}
`;
    assert.deepEqual(found(t, { "main.tf": tf }), [
      "amazon.com terraform:bedrock main.tf:16",
      "claude.com terraform:anthropic main.tf:7",
      "cohere.com terraform:cohere main.tf:10",
      "google.com terraform:vertex main.tf:17",
      "huggingface.co terraform:huggingface main.tf:13",
      "microsoft.com terraform:azure-openai main.tf:14",
      "notion.com NOTION_TOKEN main.tf:15",
      "openai.com terraform:openai main.tf:5",
      "replicate.com terraform:replicate main.tf:18",
    ]);
  });

  it("skips comments, heredocs, ordinary words, and files that hold values", (t) => {
    const tf = `# provider "openai" {}
/* provider "cohere" {}
variable "mistral_key" {} */
locals {
  url  = "https://x/*"
  text = <<-EOT
provider "anthropic" {}
  EOT
}
variable "replicate_to_region" {}
variable "vertex_count" {}
variable "coherence" {}
module "m" { source = "acme/openai" }
`;
    const values = 'openai_api_key = "x"\nvariable "openai_api_key" {}\n';
    const got = found(t, { "main.tf": tf, "prod.tfvars": values, "terraform.tfstate": values, ".terraform/modules/x/main.tf": values });
    assert.deepEqual(got, []);
  });
});

const CONTINUE = {
  models: [
    { title: SECRET, provider: "anthropic", model: "x", apiKey: SECRET },
    { provider: "openai", apiBase: `https://user:${SECRET}@llm.gateway.example/${SECRET}?k=${SECRET}`, apiKey: SECRET, requestOptions: { headers: { Authorization: SECRET } } },
    { provider: "ollama", apiBase: "http://localhost:11434" },
    { provider: "openai", apiKey: SECRET },
  ],
  tabAutocompleteModel: { provider: "mistral", apiKey: SECRET },
  embeddingsProvider: { provider: "bedrock" },
  experimental: { modelContextProtocolServers: [{ transport: { type: "stdio", command: "npx", args: ["-y", "elevenlabs-mcp", SECRET], env: { ELEVENLABS_API_KEY: SECRET } } }] },
};

describe("AI editor configs", () => {
  it("reads servers, providers and hosts", (t) => {
    const got = found(t, {
      ".claude/settings.json": JSON.stringify({ env: { PERPLEXITY_API_KEY: SECRET, ANTHROPIC_BASE_URL: `https://${SECRET}.example` }, apiKeyHelper: SECRET, enabledMcpjsonServers: ["cohere", "github"] }, null, 1),
      ".continue/config.json": JSON.stringify(CONTINUE, null, 1),
      ".cline/mcp_settings.json": JSON.stringify({ mcpServers: { deepseek: { command: "node", env: { KAGI_API_KEY: SECRET } }, n: { url: `https://mcp.notion.com/${SECRET}` } } }, null, 1),
      "elsewhere/settings.json": JSON.stringify({ env: { OPENAI_API_KEY: SECRET } }),
    }).map((s) => s.replace(/:\d+$/, ""));
    assert.deepEqual([...new Set(got)], [
      "amazon.com provider:bedrock .continue/config.json",
      "claude.com provider:anthropic .continue/config.json",
      "cohere.com provider:cohere .claude/settings.json",
      "deepseek.com provider:deepseek .cline/mcp_settings.json",
      "elevenlabs.io ELEVENLABS_API_KEY .continue/config.json",
      "elevenlabs.io elevenlabs-mcp .continue/config.json",
      "kagi.com KAGI_API_KEY .cline/mcp_settings.json",
      "llm.gateway.example llm.gateway.example .continue/config.json",
      "mistral.ai provider:mistral .continue/config.json",
      "notion.com mcp.notion.com .cline/mcp_settings.json",
      "openai.com provider:openai .continue/config.json",
      "perplexity.ai PERPLEXITY_API_KEY .claude/settings.json",
    ]);
  });

  it("points at the right line when a provider appears twice", (t) => {
    const { vendors } = scanDirectory(tempRepo(t, { ".continue/config.json": JSON.stringify(CONTINUE, null, 1) }));
    const line = vendors.find((v) => v.domain === "openai.com")!.sources[0]!.line!;
    const rows = JSON.stringify(CONTINUE, null, 1).split("\n");
    assert.match(rows[line - 1]!, /"provider": "openai"/);
    assert.equal(line, rows.findLastIndex((r) => r.includes('"provider": "openai"')) + 1);
  });
});

/** Each value looks like a real credential and is unique, so a leak names its source. Built here so no scanner flags this file. */
const values: string[] = [];
const secret = (where: string, prefix = "sk-proj-") => {
  const value = `${prefix}${where}${"Zq7".repeat(8)}`;
  values.push(value);
  return value;
};
const LEAKY: Record<string, string> = {
  Dockerfile: `ARG OPENAI_API_KEY=${secret("dockerarg")}
FROM ollama/ollama:${secret("dockertag", "t")}
FROM u:${secret("dockeruser")}@registry.example/huggingface/x
ENV ANTHROPIC_API_KEY=${secret("dockerenv")} MY_PRIVATE_THING="${secret("dockerunknown")}" \\
  COHERE_API_KEY='${secret("dockercont")}'
ENV MISTRAL_API_KEY ${secret("dockerlegacy")}
ENV ${secret("BROKENLINE", "SK_")}
RUN ${secret("RUNASSIGNED", "SK_")}=${secret("runenv")} OPENAI_API_KEY=${secret("runkey")} pip install openai==${secret("runversion")} \\
  --index-url https://user:${secret("runindex")}@pypi.example/${secret("runindexpath")}/simple --proxy ${secret("runproxy")} \\
  --unknown-option ${secret("runoption")} ${secret("runpackage")} "cohere @ https://${secret("runpipurl")}@files.example/x.whl"
RUN uv pip install --default-index https://${secret("runuv")}@pypi.example groq && echo ${secret("runecho")}
RUN npm install --//registry.example/:_authToken=${secret("runnpmtoken")} --otp ${secret("runotp")} @anthropic-ai/sdk@${secret("runnpmversion")} git+https://${secret("runnpmgit")}@github.com/a/b.git ${secret("runnpmpackage")}
RUN ["pnpm", "add", "elevenlabs@${secret("runexec")}", "${secret("runexecpackage")}"]
RUN yarn add "@${secret("runscope")}/openai" "openai@npm:${secret("runalias")}" # ${secret("runcomment")}
RUN pip install "${secret("rununterminated")}
ENV HF_TOKEN="${secret("dockerunterminated")}
`,
  "docker-compose.prod.yml": `services:
  app:
    image: r8.im/acme/${secret("composeimage", "m").toLowerCase()}
    build: { args: { OPENAI_API_KEY: ${secret("composeargs")} } }
    environment:
      GEMINI_API_KEY: "${secret("composemap")}"
      ${secret("COMPOSEBARE", "SK_")}: x
    command: --key \${COHERE_API_KEY:-${secret("composedefault")}}
  b:
    environment:
      - DEEPSEEK_API_KEY=${secret("composelist")}
`,
  ".github/workflows/ci.yml": `env:\n  A: \${{ secrets.OPENAI_API_KEY || '${secret("workflow")}' }}\n  B: \${{ secrets.${secret("WORKFLOWNAME", "SK_")} }}\n`,
  "main.tf": `provider "openai" { api_key = "${secret("tfprovider")}" }\nvariable "cohere_api_key" { default = "${secret("tfdefault")}" }\nvariable "${secret("tfname", "openai_")}" {}\n`,
  ".cursor/mcp.json": JSON.stringify({
    mcpServers: {
      [secret("cursorserver")]: { command: secret("cursorcommand"), args: ["-y", "@notionhq/notion-mcp-server", secret("cursorarg"), `--k=${secret("cursorflag")}`], env: { NOTION_TOKEN: secret("cursorenv"), [secret("CURSORKEY", "SK_")]: "x" } },
      remote: { url: `https://u:${secret("cursoruser")}@mcp.unrated.example/${secret("cursorpath")}?k=${secret("cursorquery")}`, headers: { Authorization: `Bearer ${secret("cursorheader")}` } },
    },
  }),
  ".claude/settings.json": JSON.stringify({ env: { ANTHROPIC_API_KEY: secret("claudeenv"), ANTHROPIC_BASE_URL: `https://${secret("claudebase", "x").toLowerCase()}.example` }, apiKeyHelper: secret("claudehelper"), enabledMcpjsonServers: [secret("claudeserver")] }),
  ".continue/config.json": JSON.stringify({ models: [{ provider: "openai", title: secret("continuetitle"), apiKey: secret("continuekey"), apiBase: `https://llm.gateway.example/${secret("continuebase")}` }, { provider: secret("continueprovider") }] }),
  ".cline/mcp_settings.json": JSON.stringify({ mcpServers: { x: { command: "npx", args: [secret("clinearg")], env: { OPENAI_API_KEY: secret("clineenv") } } } }),
  // Broken files: the parser's message would quote them.
  "a/.claude/settings.json": `{"env": ${secret("claudebroken")}`,
  "a/.cline/mcp_settings.json": `{"x": ${secret("clinebroken")}`,
};
const REAL_ENV = [".env", ".env.local", ".env.production", "apps/web/.env", ".env.dockerfile", ".env.tf", ".env.py", ".env-prod.tf", ".env_prod.dockerfile"];
for (const [i, path] of REAL_ENV.entries()) LEAKY[path] = `OPENAI_API_KEY=${secret(`realenv${i}`)}\n`;

describe("secret values", () => {
  it("a RUN line gives up only names from the registry", (t) => {
    const { vendors, warnings } = scanDirectory(tempRepo(t, { Dockerfile: LEAKY.Dockerfile! }));
    const packages = vendors.flatMap((v) => v.sources).filter((s) => s.ecosystem === "npm" || s.ecosystem === "pypi");
    assert.deepEqual(packages.map((s) => s.identifier).sort(), ["@anthropic-ai/sdk", "cohere", "elevenlabs", "groq", "openai"]);
    assert.ok(!/Zq7|example/i.test(JSON.stringify([vendors, warnings])));
  });

  it("the parser itself drops versions, URLs, option values, assignments and comments", () => {
    const names = JSON.stringify(parseDockerfile(LEAKY.Dockerfile!, "Dockerfile"));
    for (const where of ["runenv", "RUNASSIGNED", "runkey", "runversion", "runindex", "runproxy", "runpipurl", "runuv", "runecho", "runnpmtoken", "runotp", "runnpmversion", "runexecZq7", "runcomment", "rununterminated"]) {
      assert.ok(LEAKY.Dockerfile!.includes(where), where);
      assert.ok(!names.includes(where), where);
    }
  });

  it("never reach any output format, the report, a warning or a request", async (t) => {
    const dir = tempRepo(t, LEAKY);
    const outputs: Record<string, string> = {};
    for (const format of ["pretty", "json", "pbom", "sarif", "markdown"]) {
      for (const preset of ["startup-default", "strict-gdpr"]) {
        const r = await run(dir, ["scan", "--offline", "--format", format, "--preset", preset]);
        assert.ok(r.code < 2, r.err);
        assert.match(r.out, /deepseek/i);
        outputs[`${format} ${preset}`] = r.out + r.err;
      }
    }
    outputs.report = (await run(dir, ["report", "--offline"])).out;
    const online = await run(dir, ["scan"], { api: () => ({ status: 500, body: {} }) });
    assert.equal(online.requests.length, 1);
    outputs.request = JSON.stringify(online.requests) + online.err;
    assert.ok(!outputs.request.includes("gateway.example"), "a model address nobody has rated may be private");

    assert.ok(values.length > 35);
    for (const [name, text] of Object.entries(outputs)) {
      for (const value of values) assert.ok(!text.toLowerCase().includes(value.toLowerCase()), `${name} leaks ${value}`);
      assert.ok(!/Zq7Zq7/i.test(text), `${name} leaks part of a value`);
      assert.ok(!text.includes("MY_PRIVATE_THING"), name);
    }
  });

  it("no real .env file is ever opened", (t) => {
    const dir = tempRepo(t, LEAKY);
    const opened: string[] = [];
    const original = fs.readFileSync;
    const spy = ((path: fs.PathOrFileDescriptor, ...rest: []) => {
      opened.push(String(path));
      return original(path, ...rest);
    }) as typeof fs.readFileSync;
    fs.readFileSync = spy;
    syncBuiltinESMExports();
    try {
      scanDirectory(dir);
    } finally {
      fs.readFileSync = original;
      syncBuiltinESMExports();
    }
    assert.ok(opened.includes(join(dir, "Dockerfile")), "the spy sees reads");
    for (const path of REAL_ENV) assert.ok(!opened.includes(join(dir, path)), path);
  });

  it("stays fast on hostile files", (t) => {
    const dir = tempRepo(t, {
      Dockerfile: `ENV ${"A=\"'\\ ".repeat(500)}\\\n`.repeat(300),
      "docker-compose.yml": `environment: [${"${{A,".repeat(700)}\n`.repeat(200),
      ".github/workflows/x.yml": `${"${{secrets.".repeat(390)}\n`.repeat(300),
      "main.tf": `required_providers {\n${'"/*'.repeat(1300)}\n`.repeat(200),
    });
    const start = performance.now();
    scanDirectory(dir);
    assert.ok(performance.now() - start < 3000);
  });

  it("stays fast on hostile RUN lines", (t) => {
    const join = (row: string, times: number) => `RUN ${`${row} \\\n`.repeat(times)}x\n`;
    const files = Object.fromEntries(
      [
        join(`pip install "a${" ".repeat(3900)}`, 500),
        join(`"'\\ $(\``.repeat(400), 300),
        join("pip install openai &&".repeat(180), 400),
        join("--mount=a ".repeat(390), 400),
        join(`a[${",".repeat(3900)}`, 400),
        join("&>".repeat(1900), 400),
        `RUN [${'"pip",'.repeat(300_000)}"x"]\n`,
        `${"RUN pip install '\n".repeat(90_000)}`,
      ].map((text, i) => [`Dockerfile.${i}`, text]),
    );
    const start = performance.now();
    const { warnings } = scanDirectory(tempRepo(t, files));
    assert.ok(performance.now() - start < 5000);
    assert.deepEqual(warnings, []);
  });

  it("stays fast on very many keys, and still reports the right line", (t) => {
    const lines = 100_000;
    const models = Array.from({ length: 8000 }, () => `{"provider":"mistral"}`);
    const env = Array.from({ length: 12_000 }, (_, i) => `"K${i}": ""`);
    const dir = tempRepo(t, {
      Dockerfile: `ENV A=1 \\\n${"B=1 \\\n".repeat(lines)}OPENAI_API_KEY=x\n`,
      ".continue/config.json": `{"models": [\n${models.join(",\n")}\n]}`,
      ".claude/settings.json": `{"env": {\n${env.join(",\n")},\n"ANTHROPIC_API_KEY": ""\n}}`,
      ".mcp.json": `{"mcpServers": {}, "pad": "${"x".repeat(300_000)}"}`,
    });
    const start = performance.now();
    const { vendors, warnings } = scanDirectory(dir);
    assert.ok(performance.now() - start < 5000);
    const lineOf = (key: string) => vendors.flatMap((v) => v.sources).find((s) => s.identifier === key)?.line;
    assert.equal(lineOf("OPENAI_API_KEY"), lines + 2);
    assert.equal(lineOf("ANTHROPIC_API_KEY"), env.length + 2);
    assert.deepEqual(warnings, [".mcp.json: too large, skipped"]);
  });
});
