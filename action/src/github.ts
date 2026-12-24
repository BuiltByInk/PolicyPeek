export const MARKER = "<!-- policypeek-privacy-gate -->";

interface Comment {
  id: number;
  body?: string;
  user?: { type?: string } | null;
  author_association?: string;
}
export interface CommentTarget {
  api: string;
  repository: string;
  pull: number;
  token: string;
}

/** Creates the comment, or updates the one an earlier run left. */
export async function upsertComment(t: CommentTarget, body: string, request: typeof fetch): Promise<"created" | "updated"> {
  const call = async (method: string, path: string, payload?: object) => {
    const res = await request(`${t.api}/repos/${t.repository}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${t.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "policypeek-action",
        ...(payload ? { "Content-Type": "application/json" } : {}),
      },
      body: payload && JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return res.json();
  };

  // Anyone can write a comment that starts with the marker. Updating theirs would
  // let them edit the result afterwards, so it must come from an app or a maintainer.
  const trusted = (c: Comment) => c.user?.type === "Bot" || (!t.token.startsWith("ghs_") && ["OWNER", "MEMBER", "COLLABORATOR"].includes(c.author_association ?? ""));

  for (let page = 1; page <= 30; page++) {
    const comments = (await call("GET", `/issues/${t.pull}/comments?per_page=100&page=${page}`)) as Comment[];
    const mine = comments.find((c) => c.body?.startsWith(MARKER) && trusted(c));
    if (mine) {
      await call("PATCH", `/issues/comments/${mine.id}`, { body });
      return "updated";
    }
    if (comments.length < 100) break;
  }
  await call("POST", `/issues/${t.pull}/comments`, { body });
  return "created";
}
