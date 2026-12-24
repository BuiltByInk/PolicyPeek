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

  // Colours match popup.css.
  function CSS_TEXT() {
    return `
:host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; font: 13px/1.4 system-ui, -apple-system, sans-serif;
  --bg: #fff; --text: #1a1a1a; --edge: #c9ced6;
  --green-bg: #e6f4ea; --green-fg: #1e7a34; --amber-bg: #fef3e2; --amber-fg: #92600a; --red-bg: #fce8e6; --red-fg: #b3261e;
  --caveat-bg: #e2eef4; --caveat-fg: #12586f; --gray-bg: #eceef1; --gray-fg: #4b5563; }
@media (prefers-color-scheme: dark) { :host { --bg: #1e1e1e; --text: #f0f0f0; --edge: #4a4f57;
  --green-bg: #123821; --green-fg: #6fe39a; --amber-bg: #3a2c0d; --amber-fg: #f2c14e; --red-bg: #3a1414; --red-fg: #f28b82;
  --caveat-bg: #0f2e38; --caveat-fg: #7fd4ec; --gray-bg: #2a2e35; --gray-fg: #b0b8c1; } }
@media print { :host { display: none; } }
* { box-sizing: border-box; }
.pill { display: block; margin-left: auto; padding: 6px 12px; border: 1.5px solid transparent; border-radius: 999px; font: inherit; font-weight: 600; cursor: pointer; box-shadow: 0 2px 8px rgb(0 0 0 / .25); }
.brand { margin-right: 6px; font-weight: 400; }
.green { background: var(--green-bg); color: var(--green-fg); }
.amber { background: var(--amber-bg); color: var(--amber-fg); }
.red { background: var(--red-bg); color: var(--red-fg); }
.caveat { background: var(--caveat-bg); color: var(--caveat-fg); }
.gray { background: var(--gray-bg); color: var(--gray-fg); }
.ring { background: var(--bg); border-color: currentColor; }
.double { border: 4px double currentColor; padding: 3.5px 9.5px; }
.card { width: 270px; margin-bottom: 8px; padding: 12px; border: 1px solid var(--edge); border-radius: 8px; background: var(--bg); color: var(--text); box-shadow: 0 4px 16px rgb(0 0 0 / .25); }
.card[hidden] { display: none; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; margin: 8px 0; }
dt { opacity: .75; } dd { margin: 0; font-weight: 600; }
p { margin: 8px 0; } .links { display: flex; gap: 14px; }
a { color: inherit; font-weight: 600; }
.small { font-size: 12px; opacity: .8; }
.dismiss { padding: 4px 8px; border: 1px solid var(--edge); border-radius: 4px; background: none; color: inherit; font: inherit; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }`;
  }
})();
