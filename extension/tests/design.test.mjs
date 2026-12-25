// The popup and the on-page label copy the website's colours. This keeps the copies
// equal and every pair they use readable, in light and dark.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { BADGE_COPY } from "../badgeCopy.js";
import { PLAN_TABS, PLANS } from "../plans.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
/** The light and dark hex tokens: the first two blocks that define --bg. */
const themes = (css) => {
  const [light, dark] = [...css.matchAll(/\{([^{}]*--bg:[^{}]*)\}/g)].map(([, body]) => Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map(([, k, v]) => [k, v])));
  return { light, dark };
};
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const site = themes(read("../frontend/src/styles/global.css"));
const popup = read("popup.css");
const TEXT = [
  ["fg", "bg"], ["fg", "canvas"], ["fg", "panel"], ["fg", "red-bg"], ["bg", "fg"],
  ["muted", "bg"], ["muted", "canvas"], ["muted", "panel"], ["id", "bg"], ["amber-fg", "bg"], ["gray-fg", "bg"],
  ...["green", "amber", "red", "caveat", "gray"].map((c) => [`${c}-fg`, `${c}-bg`]),
];

for (const [file, css] of [["popup.css", popup], ["content.js", read("content.js")]]) {
  describe(file, () => {
    const own = themes(css);
    for (const theme of ["light", "dark"]) {
      it(`has the site's ${theme} colours`, () => {
        assert.ok(Object.keys(own[theme]).length >= 17);
        for (const [name, value] of Object.entries(own[theme])) assert.equal(value, site[theme][name], name);
      });
      it(`is readable in ${theme}`, () => {
        const t = own[theme];
        for (const [a, b] of TEXT) if (t[a] && t[b]) assert.ok(contrast(t[a], t[b]) >= 4.5, `${a} on ${b}: ${contrast(t[a], t[b]).toFixed(2)}`);
        // Outlines that identify a control or its state need 3:1.
        for (const b of ["bg", "panel"]) if (t.field) assert.ok(contrast(t.field, t[b]) >= 3, `field on ${b}: ${contrast(t.field, t[b]).toFixed(2)}`);
      });
    }
    it("uses only colours it defines", () => {
      const used = [...css.matchAll(/var\(--([\w-]+)\)/g)].map(([, name]) => name);
      for (const name of used) assert.match(css, new RegExp(`--${name}:`), name);
    });
    it("keeps the double border for 'you can opt out'", () => {
      assert.deepEqual([BADGE_COPY.compliant_with_caveats.shape, BADGE_COPY.compliant_with_caveats.color], ["double", "caveat"]);
      assert.match(css, /\.double \{ border: 3px double currentColor/);
    });
  });
}

describe("popup assets", () => {
  it("loads only bundled files", () => {
    const urls = [...popup.matchAll(/url\("([^"]+)"\)/g)].map(([, u]) => u);
    assert.equal(urls.length, 2);
    for (const u of [...urls, "fonts/OFL-Geist.txt"]) assert.ok(existsSync(new URL(`../${u}`, import.meta.url)), u);
    assert.doesNotMatch(popup + read("popup.html"), /https?:|@import/);
  });
  it("names every plan, with the short name inside the full one", () => {
    assert.deepEqual(Object.keys(PLAN_TABS), Object.keys(PLANS));
    for (const [plan, short] of Object.entries(PLAN_TABS)) assert.ok(PLANS[plan].includes(short), plan);
  });
});
