// Draws the social share images in public/ with the site's own fonts, colours
// and verdict labels. Run after a design or wording change:
//   NODE_PATH="$(npm root -g)" node --experimental-strip-types og/render.mjs
// Needs Playwright, which isn't a dependency of this project. The images carry
// no catalog figures, because a PNG can't update when the catalog does.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { VERDICTS } from "../src/verdicts.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const file = (p) => fileURLToPath(new URL(p, import.meta.url));
const font = (name) => `url(data:font/woff2;base64,${readFileSync(file(`../public/fonts/${name}-latin-variable.woff2`)).toString("base64")})`;
const css = readFileSync(file("../src/styles/global.css"), "utf8").replace(/url\("\/fonts\/(geist(?:-mono)?)-latin-variable\.woff2"\)/g, (_, n) => font(n));

const BADGE = { compliant: "green", compliant_with_caveats: "caveat", not_compliant: "red", unrated: "amber" };
const badges = Object.entries(BADGE).map(([s, c]) => `<span class="badge ${c}">${VERDICTS.find((v) => v.status === s).short}</span>`).join("");

const IMAGES = [
  { out: "og-image.png", tag: "getpolicypeek.com", title: "Does it train<br>on your data?", text: "One-line verdicts on AI tools, sourced from each tool's own privacy policy." },
  { out: "og-state-of-ai-privacy.png", tag: "getpolicypeek.com/benchmarks", title: "State of<br>AI Privacy", text: "What AI tools' own policies say about training on your data." },
];

const page = ({ tag, title, text }) => `<!doctype html><html data-theme="light"><meta charset="utf-8"><style>${css}
  body { width: 1200px; height: 630px; padding: 44px; }
  .card { height: 100%; display: flex; flex-direction: column; padding: 0 52px; border: 1px solid var(--edge); border-radius: 22px; background: var(--bg); box-shadow: var(--shadow); }
  .bar { display: flex; align-items: center; justify-content: space-between; height: 92px; border-bottom: 1px solid var(--edge); }
  header.site { position: static; border: 0; }
  header.site a.brand { font-size: 27px; }
  .mono { font-family: var(--font-mono); font-size: 21px; color: var(--muted); }
  h1 { margin: 42px 0 24px; font-size: 104px; line-height: 0.98; letter-spacing: -0.052em; }
  p { margin: 0; font-size: 28px; line-height: 1.4; color: var(--muted); }
  .badges { display: flex; gap: 16px; margin-top: auto; padding: 24px 0 30px; border-top: 1px solid var(--line-soft); }
  .badge { padding: 7px 18px 7px 15px; font-size: 24px; white-space: nowrap; }
</style><div class="card">
  <div class="bar"><header class="site"><a class="brand">POLICYPEEK</a></header><span class="mono">${tag}</span></div>
  <h1>${title}</h1><p>${text}</p><div class="badges">${badges}</div>
</div></html>`;

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const img of IMAGES) {
  await tab.setContent(page(img));
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: file(`../public/${img.out}`) });
}
await browser.close();
