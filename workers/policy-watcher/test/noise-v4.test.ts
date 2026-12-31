// v4 (31 Dec 2026): the consent rule matched any class starting with "cmp", so Adobe
// Experience Manager pages (doc.workday.com) lost their whole policy text.
import { describe, expect, it } from "vitest";
import { isChromeAttrs, normaliseHtml } from "../src/normalise";

describe("v4: cmp- classes", () => {
  it("keeps policy text inside Adobe Experience Manager components", () => {
    const text = normaliseHtml('<body><main><div class="cmp-container"><div class="cmp-text"><p>Workday may use this data to train the feature.</p></div></div></main></body>');
    expect(text).toBe("Workday may use this data to train the feature.");
  });
  it.each(["cmp", "cmpbox", "cmpwrapper", "cmp-banner", "cmp-consent-text", "cmp_modal"])("still drops the consent class %s", (c) => {
    expect(isChromeAttrs(` class="${c}"`)).toBe(true);
  });
});
