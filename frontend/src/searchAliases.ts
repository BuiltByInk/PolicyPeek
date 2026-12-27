import { HOST_ALIASES } from "../../packages/core/src/aliases.ts";

// Extra search terms for the /tools/ filter, keyed by catalog domain
// (2 Dec 2026). Used when a product is renamed, so the old name still finds
// the card. The card's name and domain are always searched; these are added
// to them. Kept here, not in data/tools.json, because tools.json is
// regenerated from D1 and extra fields would be dropped.
//
// Search terms only: never shown on the page and never wording about a verdict.
export const SEARCH_ALIASES: Record<string, string[]> = {
  // Renamed to "Grok Build desktop app" (cursor.com banner, checked 2 Dec 2026).
  "cursor.com": ["Cursor"],
};

/** Lower-cased alias text for a card's search data, or "" when it has none.
 *  Includes the vendor's other hosts (chatgpt.com for openai.com). */
export const searchAliasesFor = (domain: string): string =>
  [...(SEARCH_ALIASES[domain] ?? []), ...Object.keys(HOST_ALIASES).filter((h) => HOST_ALIASES[h] === domain)].join(" ").toLowerCase();
