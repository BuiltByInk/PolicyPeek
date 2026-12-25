// Reads the dependency files at the top of a public GitHub repo for /stack/.
// The visitor's browser asks GitHub's public API directly, without a token or
// cookies. Nothing goes through PolicyPeek.

const API = "https://api.github.com";
/** Exact names only, so a real .env can never be asked for. */
export const REPO_FILES = ["package.json", "requirements.txt", "pyproject.toml", "go.mod", "Cargo.toml", "Dockerfile", ".mcp.json", ".env.example"] as const;
export const MAX_REPO_FILE_BYTES = 256 * 1024;
export const REPO_TIMEOUT_MS = 10_000;
// GitHub lists at most 1,000 entries, about 1 KB each.
const MAX_LIST_BYTES = 2 * 1024 * 1024;

export const BAD_REPO = "That isn't a GitHub repo we can read. Use owner/repo or https://github.com/owner/repo.";

/** "owner/repo", or null. Takes the short form or the address of the repo's front page. */
export function parseRepo(input: string): string | null {
  const text = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(text)) return null;
  const [owner, name] = text.split("/") as [string, string];
  // "." and ".." would change which address is asked for.
  if (/^\.+$/.test(owner) || /^\.+$/.test(name) || owner.length > 39 || name.length > 100) return null;
  return text;
}

export interface RepoFiles {
  files: { name: string; text: string }[];
  /** Files that are in the repo but weren't read, and why. */
  skipped: { name: string; reason: string }[];
}
export type RepoResult = ({ ok: true } & RepoFiles) | { ok: false; error: string };

class TooLarge extends Error {}

/** Stops as soon as the limit is passed, whatever size the server claimed. */
async function readCapped(res: Response, max: number): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      void reader.cancel().catch(() => {});
      throw new TooLarge();
    }
    text += decoder.decode(value, { stream: true });
  }
}

const isLimited = (res: Response) => res.status === 429 || (res.status === 403 && (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.has("retry-after")));

function limitText(res: Response, now: number): string {
  const minutes = Math.ceil((Number(res.headers.get("x-ratelimit-reset")) * 1000 - now) / 60_000);
  const when = minutes > 0 && minutes <= 60 ? `in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}` : "later";
  return `GitHub limits how often it can be asked without signing in. Try again ${when}, or drop the files here instead.`;
}

export async function fetchRepoFiles(repo: string, { fetcher = fetch, timeoutMs = REPO_TIMEOUT_MS }: { fetcher?: typeof fetch; timeoutMs?: number } = {}): Promise<RepoResult> {
  const checked = parseRepo(repo);
  if (!checked) return { ok: false, error: BAD_REPO };
  // One clock for the whole scan, downloads included.
  const signal = AbortSignal.timeout(timeoutMs);
  const get = (path: string, accept: string) =>
    fetcher(`${API}/repos/${checked}/contents${path}`, { headers: { Accept: accept }, credentials: "omit", referrerPolicy: "no-referrer", signal });
  const failure = () => (signal.aborted ? "GitHub took too long to answer." : "GitHub couldn't be reached.");

  let list: unknown;
  try {
    const res = await get("", "application/vnd.github+json");
    if (isLimited(res)) return { ok: false, error: limitText(res, Date.now()) };
    if (res.status === 404) return { ok: false, error: `GitHub has no public repo with files at ${checked}. Private repos can't be read here.` };
    if (!res.ok) return { ok: false, error: `GitHub refused to list that repo (error ${res.status}).` };
    list = JSON.parse(await readCapped(res, MAX_LIST_BYTES));
  } catch (err) {
    return { ok: false, error: err instanceof TooLarge || err instanceof SyntaxError ? "GitHub's list of files for that repo couldn't be read." : `${failure()} Try again.` };
  }
  if (!Array.isArray(list)) return { ok: false, error: "GitHub's list of files for that repo couldn't be read." };

  // Only plain files: a link named .env.example could point at a real .env.
  const sizes = new Map<unknown, unknown>(list.filter((e) => e?.type === "file").map((e) => [e.name, e.size]));
  const files: RepoFiles["files"] = [];
  const skipped: RepoFiles["skipped"] = [];
  await Promise.all(
    REPO_FILES.filter((name) => sizes.has(name)).map(async (name) => {
      const skip = (reason: string) => void skipped.push({ name, reason });
      const tooLarge = "Too large. The limit is 256 KB.";
      if (Number(sizes.get(name)) > MAX_REPO_FILE_BYTES) return skip(tooLarge);
      try {
        const res = await get(`/${name}`, "application/vnd.github.raw+json");
        if (isLimited(res)) return skip(limitText(res, Date.now()));
        if (!res.ok) return skip(`GitHub refused to send it (error ${res.status}).`);
        files.push({ name, text: await readCapped(res, MAX_REPO_FILE_BYTES) });
      } catch (err) {
        skip(err instanceof TooLarge ? tooLarge : failure());
      }
    }),
  );
  const order = (a: { name: string }, b: { name: string }) => REPO_FILES.indexOf(a.name as never) - REPO_FILES.indexOf(b.name as never);
  return { ok: true, files: files.sort(order), skipped: skipped.sort(order) };
}

/** Opening this link scans the repo again. Null when `repo` isn't one. */
export function repoShareUrl(origin: string, repo: string, plan: string): string | null {
  const checked = parseRepo(repo);
  if (!checked) return null;
  return `${origin}/stack/?repo=${checked}${/^(?:consumer_free|business_team)$/.test(plan) ? `&plan=${plan}` : ""}`;
}
