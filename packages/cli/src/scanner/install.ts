import type { FingerprintEcosystem } from "../../../core/src/index.ts";

/** A package name and where its word starts in the text. */
export type Installed = { ecosystem: FingerprintEcosystem; name: string; at: number };
type Word = { text: string; at: number };

/**
 * Splits a RUN line into simple commands. One pass, so a hostile file cannot make it
 * slow. An unclosed quote drops the command it is in.
 */
function shellCommands(body: string): Word[][] {
  const commands: Word[][] = [];
  let words: Word[] = [];
  let word: Word | null = null;
  const add = (s: string, at: number) => {
    word ??= { text: "", at };
    word.text += s;
  };
  const endWord = () => {
    if (word) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length) commands.push(words);
    words = [];
  };
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (c === "\\") add(body[i + 1] ?? "", i++);
    else if (c === "'" || c === '"') {
      const start = i;
      let quoted = "";
      for (i++; i < body.length && body[i] !== c; i++) {
        if (c === '"' && body[i] === "\\") i++;
        quoted += body[i] ?? "";
      }
      if (i >= body.length) return commands;
      add(quoted, start);
    } else if (/\s/.test(c)) endWord();
    else if (c === "#" && !word) break;
    // "2>&1" and "&>file" are redirects, not the end of a command.
    else if (c === "&" && (body[i - 1] === ">" || body[i + 1] === ">")) add(c, i);
    else if (/[;&|()`]/.test(c)) endCommand();
    else add(c, i);
  }
  endCommand();
  return commands;
}

/** RUN ["pip", "install", "openai"]. Null when it is not that form, which Docker then reads as shell. */
function execForm(body: string): Word[] | null {
  let args: unknown;
  try {
    args = JSON.parse(body);
  } catch {
    return null;
  }
  if (!Array.isArray(args) || !args.every((a) => typeof a === "string")) return null;
  const at = [...body.matchAll(/"(?:\\.|[^"\\])*"/g)].map((m) => m.index);
  return args.map((text: string, i) => ({ text, at: at[i]! }));
}

/** Options followed by a value of their own, so that value is never read as a package. */
const options = (list: string) => new Set(list.split(" "));
const PIP_VALUES = options(
  "-r --requirement -c --constraint -e --editable -t --target -i --index-url --extra-index-url -f --find-links -C --config-settings --config-setting --trusted-host --platform --python-version --python --implementation --abi --root --prefix --src --upgrade-strategy --no-binary --only-binary --progress-bar --root-user-action --report --log --proxy --retries --timeout --exists-action --cert --client-cert --cache-dir --keyring-provider --use-feature --use-deprecated --global-option --hash",
);
const UV_VALUES = options(
  "-p -b --build-constraint --build-constraints --override --overrides --requirements --constraints --extra --group --index --default-index --index-strategy --exclude-newer --exclude-newer-package --resolution --prerelease --fork-strategy --link-mode --python-platform --torch-backend -P --upgrade-package --refresh-package --reinstall-package --no-build-isolation-package --config-file --directory --project --allow-insecure-host --color",
);
const NPM_VALUES = options(
  "-C --prefix -w --workspace --registry --cache --tag --omit --include --only --loglevel --userconfig --globalconfig --otp --before --access --install-strategy --script-shell --proxy --https-proxy --noproxy --cafile --cert --key --fetch-retries --fetch-timeout --maxsockets --cpu --os --libc --save-prefix",
);
const PNPM_VALUES = options("-C --dir -F --filter --registry --store-dir --virtual-store-dir --modules-dir --global-dir --global-bin-dir --reporter --loglevel --network-concurrency --cpu --os --libc --save-catalog-name");
const YARN_VALUES = options("--cwd --registry --cache-folder --modules-folder --global-folder --prefix --mutex --network-timeout --network-concurrency --proxy --https-proxy --use-yarnrc --preferred-cache-folder --link-folder --otp");

/** Words that stand in front of a command without changing what it installs. */
const BEFORE = new Set(["sudo", "env", "exec", "command", "time", "nohup", "if", "then", "else", "elif", "do", "while", "until", "!", "{"]);

const PIP_NAME = /^\s*([A-Za-z0-9][A-Za-z0-9._-]{0,99})\s*(?:\[[\w\s,.-]*\])?\s*(?:[=<>!~;@].*)?$/s;
const NPM_NAME = /^((?:@[a-z0-9~][\w.~-]{0,99}\/)?[a-z0-9~][\w.~-]{0,99})(?:@(.*))?$/is;

/** The name in "openai[extra]>=1", and nothing after it. Null for URLs, paths, flags and variables. */
const pipName = (spec: string) => PIP_NAME.exec(spec.slice(0, 500))?.[1] ?? null;
/** The name in "openai@4". "llm@npm:openai@4" installs openai under another name. */
function npmName(spec: string): string | null {
  const m = NPM_NAME.exec(spec);
  if (!m) return null;
  return m[2]?.startsWith("npm:") ? (NPM_NAME.exec(m[2].slice(4))?.[1] ?? null) : m[1]!;
}

/** What is left without options, their values and redirects. */
function positionals(words: Word[], ...takesValue: Set<string>[]): Word[] {
  const out: Word[] = [];
  for (let i = 0; i < words.length; i++) {
    const { text } = words[i]!;
    if (/^(?:\d*|&)[<>]+$/.test(text) || takesValue.some((set) => set.has(text))) i++;
    else if (!text.startsWith("-") && !/^(?:\d*|&)[<>]/.test(text)) out.push(words[i]!);
  }
  return out;
}

const isOneOf = (word: Word | undefined, ...names: string[]) => word !== undefined && names.includes(word.text);

function installedBy(command: Word[]): Installed[] {
  let start = 0;
  while (start < command.length && (BEFORE.has(command[start]!.text) || /^[A-Za-z_]\w*=/.test(command[start]!.text))) start++;
  let [program, ...rest] = command.slice(start);
  if (!program) return [];
  let tool = program.text.slice(program.text.lastIndexOf("/") + 1);
  if (/^python[\d.]*$/.test(tool)) {
    const m = rest.findIndex((w) => !w.text.startsWith("-") || w.text === "-m");
    if (!isOneOf(rest[m], "-m") || !isOneOf(rest[m + 1], "pip")) return [];
    tool = "pip";
    rest = rest.slice(m + 2);
  }

  const names = (ecosystem: FingerprintEcosystem, specs: Word[], nameOf: (spec: string) => string | null) =>
    specs.flatMap(({ text, at }) => {
      const name = nameOf(text);
      return name ? [{ ecosystem, name, at }] : [];
    });
  if (/^pip[\d.]*$/.test(tool)) {
    const [sub, ...specs] = positionals(rest, PIP_VALUES);
    return isOneOf(sub, "install") ? names("pypi", specs, pipName) : [];
  }
  if (tool === "uv") {
    const [pip, sub, ...specs] = positionals(rest, PIP_VALUES, UV_VALUES);
    return isOneOf(pip, "pip") && isOneOf(sub, "install") ? names("pypi", specs, pipName) : [];
  }
  if (tool === "npm" || tool === "pnpm") {
    const [sub, ...specs] = positionals(rest, tool === "npm" ? NPM_VALUES : PNPM_VALUES);
    return isOneOf(sub, "install", "i", "add") ? names("npm", specs, npmName) : [];
  }
  if (tool === "yarn") {
    const args = positionals(rest, YARN_VALUES);
    const [sub, ...specs] = isOneOf(args[0], "global") ? args.slice(1) : args;
    return isOneOf(sub, "add") ? names("npm", specs, npmName) : [];
  }
  return [];
}

/**
 * Names of the packages that a RUN instruction installs with pip, uv, npm, pnpm or yarn.
 * Versions, URLs, option values and every other command are left out.
 */
export function installedPackages(body: string): Installed[] {
  const flags = /^(?:\s*--[a-z]+(?:=\S*)?(?=\s))*\s*/.exec(body)![0].length;
  const command = body.slice(flags);
  const exec = command.startsWith("[") ? execForm(command) : null;
  return (exec ? [exec] : shellCommands(command)).flatMap(installedBy).map((p) => ({ ...p, at: p.at + flags }));
}
