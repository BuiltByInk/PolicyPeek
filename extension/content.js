// Runs only on the catalog's own domains (see manifest.json). Reads nothing from
// the page: it asks the background worker for the local entry and draws a pill in
// a closed shadow root, out of reach of the page's styles and scripts.
(async () => {
  if (window.top !== window) return;
  let info;
  try {
    info = await chrome.runtime.sendMessage({ type: "page" });
  } catch {
    return; // The extension was updated or removed while this page was open.
  }
  if (!info || info.dismissed) return;
  const { entry, badge, api } = info;

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const httpsLink = (url, label) => (typeof url === "string" && url.startsWith("https://") ? el("a", { href: url, textContent: label, target: "_blank", rel: "noopener noreferrer" }) : null);

  const host = document.createElement("div");
  host.id = "policypeek-pill";
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS_TEXT());
  root.adoptedStyleSheets = [sheet];

  const toggle = el("button", { type: "button", className: `pill ${badge.color} ${badge.shape}` }, el("span", { className: "brand", textContent: "PolicyPeek" }), badge.label);
  const card = el("div", { className: "card", id: "card", hidden: true });
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "card");
  toggle.addEventListener("click", () => {
    card.hidden = !card.hidden;
    toggle.setAttribute("aria-expanded", String(!card.hidden));
  });

  const dismiss = el("button", { type: "button", className: "dismiss", textContent: `Don't show on ${entry.domain}` });
  dismiss.addEventListener("click", async () => {
    host.remove();
    await chrome.storage.local.set({ [`dismissed:${entry.domain}`]: true }).catch(() => {});
  });
  const links = [
    httpsLink(entry.opt_out_url, "Opt out"),
    httpsLink(entry.source_url, "Source"),
    httpsLink(`https://getpolicypeek.com/tools/${encodeURIComponent(entry.domain)}/`, "Details"),
  ].filter(Boolean);
  card.append(
    el("strong", { textContent: entry.name }),
    el("dl", {}, el("dt", { textContent: "Consumer" }), el("dd", { textContent: badge.label }), el("dt", { textContent: "API" }), el("dd", { textContent: api })),
    el("p", { className: "links" }, ...links),
    el("p", { className: "small", textContent: `From their published policy${entry.checked ? `, checked ${entry.checked}` : ""}. Not legal advice.` }),
    dismiss,
  );
  root.append(card, toggle);
  document.documentElement.append(host);

  // Colours and glyphs match popup.css; tests/design.test.mjs checks the colours.
  // The bundled fonts aren't exposed to pages, so this uses Geist only if installed.
  function CSS_TEXT() {
    return `
:host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; font: 13px/1.45 "Geist", system-ui, -apple-system, "Segoe UI", sans-serif;
  --bg: #ffffff; --panel: #f3f4f7; --fg: #0c111d; --muted: #525a6b; --edge: #d8dce4; --line-soft: #e6e8ee; --id: #1f4596;
  --green-bg: #e8f5ec; --green-fg: #1a6e2f; --amber-bg: #fdf4e3; --amber-fg: #875708; --red-bg: #fdecea; --red-fg: #b3261e;
  --caveat-bg: #e4f0f5; --caveat-fg: #12586f; --gray-bg: #eceef1; --gray-fg: #40464f;
  --shadow: 0 1px 2px rgb(12 17 29 / 0.08), 0 8px 24px -8px rgb(12 17 29 / 0.24); }
@media (prefers-color-scheme: dark) { :host { --bg: #11141b; --panel: #181c25; --fg: #eceef3; --muted: #a0a8b8; --edge: #2b313e; --line-soft: #222732; --id: #9dbbff;
  --green-bg: #102b1b; --green-fg: #6fe39a; --amber-bg: #302510; --amber-fg: #f2c14e; --red-bg: #341616; --red-fg: #f59a92;
  --caveat-bg: #0e2933; --caveat-fg: #7fd4ec; --gray-bg: #22262e; --gray-fg: #c2c6cc;
  --shadow: 0 1px 2px rgb(0 0 0 / 0.4), 0 8px 24px -8px rgb(0 0 0 / 0.6); } }
@media print { :host { display: none; } }
* { box-sizing: border-box; }
.pill { display: flex; align-items: center; gap: 6px; margin-left: auto; padding: 6px 11px 6px 10px; border: 1px solid color-mix(in srgb, currentColor 38%, transparent); border-radius: 8px; font: inherit; font-weight: 600; cursor: pointer; box-shadow: var(--shadow); }
.pill::before { content: ""; flex: none; width: 9px; height: 9px; border: 2px solid currentColor; border-radius: 50%; }
.brand { font-weight: 450; }
.green { background: var(--green-bg); color: var(--green-fg); } .green::before { background: currentColor; }
.amber { background: var(--amber-bg); color: var(--amber-fg); }
.red { background: var(--red-bg); color: var(--red-fg); } .red::before { background: linear-gradient(var(--red-bg), var(--red-bg)) 50% 50% / 70% 2px no-repeat, currentColor; }
.caveat { background: var(--caveat-bg); color: var(--caveat-fg); }
.gray { background: var(--gray-bg); color: var(--gray-fg); } .gray::before { height: 0; border-width: 1px; border-radius: 0; }
.ring { background: var(--bg); border: 1px dashed currentColor; } .ring::before { height: 9px; border: 1px dashed currentColor; border-radius: 50%; }
.double { border: 3px double currentColor; padding-block: 4px; } .double::before { background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.card { width: 280px; margin: 0 0 8px auto; padding: 12px 14px; border: 1px solid var(--edge); border-radius: 10px; background: var(--bg); color: var(--fg); box-shadow: var(--shadow); }
.card[hidden] { display: none; }
strong { font-size: 15px; font-weight: 600; letter-spacing: -0.015em; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 5px 12px; margin: 8px 0; padding: 8px 0; border-block: 1px solid var(--line-soft); }
dt { color: var(--muted); } dd { margin: 0; font-weight: 550; }
p { margin: 8px 0; } .links { display: flex; gap: 14px; }
a { color: var(--id); text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
.small { font-size: 12px; color: var(--muted); }
.dismiss { width: 100%; padding: 5px 8px; border: 1px solid var(--edge); border-radius: 6px; background: none; color: inherit; font: inherit; font-size: 12px; cursor: pointer; }
.dismiss:hover { background: var(--panel); }
button:focus-visible, a:focus-visible { outline: 2px solid var(--id); outline-offset: 2px; }`;
  }
})();
