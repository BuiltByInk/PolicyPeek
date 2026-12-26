// The step from "that tool isn't in the catalog" to the live check form
// (SubmitTool.astro). Shared by the homepage search and /tools/. Nothing here
// sends anything: the visitor still presses the form's own button.

/** Same rule as the API's isValidDomain(). */
export const DOMAIN_RE = /^[a-z0-9.-]+\.[a-z]{2,}$/;

/** Accepts "example.com", "www.example.com", "https://www.Example.com/some/page?x=1".
 *  Returns just the bare hostname the API expects (no scheme, path, port or leading www.). */
export function cleanDomain(raw: string): string {
  let t = raw.trim().toLowerCase();
  t = t.replace(/^[a-z][a-z0-9+.-]*:\/\//, ""); // scheme
  t = t.replace(/^[^@/]*@/, "");                   // user:pass@
  t = t.split(/[/?#]/)[0];                         // path / query / fragment
  t = t.replace(/:\d+$/, "");                      // port
  t = t.replace(/^www\./, "");
  return t.replace(/\.$/, "");
}

/** The website a search names, or "" when it is a tool's name. */
export function domainFromQuery(query: string): string {
  const d = cleanDomain(query);
  return DOMAIN_RE.test(d) ? d : "";
}

/** What to look for in a tool's search text. A pasted link is looked up by its website. */
export const searchNeedle = (query: string): string => domainFromQuery(query) || query.trim().toLowerCase();

/** Whether a card's search text answers the search. "gemini.google.com" finds google.com. */
export const matchesSearch = (text: string, needle: string): boolean =>
  text.includes(needle) || (DOMAIN_RE.test(needle) && text.split(" ").some((word) => DOMAIN_RE.test(word) && needle.endsWith(`.${word}`)));

/** Fills the form's website field when the search named one, and moves to the first field left to fill. */
export function openLiveCheck(query: string): void {
  const panel = document.getElementById("submit");
  const site = document.querySelector<HTMLInputElement>("#submit-form input[name=domain]");
  const policy = document.querySelector<HTMLInputElement>("#submit-form input[name=source_url]");
  if (!panel || !site || !policy) return;
  const domain = domainFromQuery(query);
  // A policy link or website left from an earlier search belongs to another tool.
  if (site.value !== domain) policy.value = "";
  site.value = domain;
  panel.scrollIntoView({ block: "start" });
  (domain ? policy : site).focus({ preventScroll: true });
}
