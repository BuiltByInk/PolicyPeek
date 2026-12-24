// Guards the 1 Dec 2026 data update (data-updates/2026-12-01-granola-recheck):
// every host it allows in extra_hosts must be on the vendor's own domain, and the
// watcher's host check must accept exactly those redirects.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getDomain } from "tldts";
import { onPinnedHost, parseExtraHosts } from "../src/watch";

const sql = readFileSync(fileURLToPath(new URL("../../../data-updates/2026-12-01-granola-recheck/watch-targets.sql", import.meta.url)), "utf8");
// Active (uncommented) SQL only.
const live = sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");

// Registrable domains each tool's vendor owns. zoom.us is Zoom Communications' own
// domain (privacy@zoom.us on www.zoom.com); granola.ai covers docs.granola.ai.
const VENDOR_DOMAINS: Record<string, string[]> = {
  "granola.ai": ["granola.ai"],
  "zoom.com": ["zoom.com", "zoom.us"],
};

describe("2026-12-01 extra_hosts update", () => {
  const sets = [...live.matchAll(/'(\[[^']*\])'[^;]*?tool_slug = '([^']+)'/gs)].map((m) => ({ hosts: parseExtraHosts(m[1]), slug: m[2] }));

  it("finds the extra_hosts values it should", () => {
    expect(sets.map((s) => s.slug).sort()).toEqual(["granola.ai", "granola.ai", "granola.ai", "granola.ai", "zoom.com"]);
  });

  it("only allows hosts on the vendor's own registrable domain", () => {
    for (const { slug, hosts } of sets) {
      expect(hosts.length).toBeGreaterThan(0);
      for (const h of hosts) expect(VENDOR_DOMAINS[slug]).toContain(getDomain(h));
    }
  });

  it("never allows grok.com or www.google.com", () => {
    expect(live).not.toMatch(/grok\.com/);
    expect(live).not.toMatch(/"www\.google\.com"/);
  });

  it("follows the observed redirects and nothing else", () => {
    expect(onPinnedHost("docs.granola.ai", "www.granola.ai", ["docs.granola.ai"])).toBe(true);
    expect(onPinnedHost("www.granola.ai", "docs.granola.ai", ["www.granola.ai", "granola.ai"])).toBe(true);
    expect(onPinnedHost("zoom.us", "www.zoom.com", ["zoom.us"])).toBe(true);
    expect(onPinnedHost("www.zoom.us", "www.zoom.com", ["zoom.us"])).toBe(false);
    expect(onPinnedHost("evil.granola.ai.example", "docs.granola.ai", ["www.granola.ai", "granola.ai"])).toBe(false);
  });
});
