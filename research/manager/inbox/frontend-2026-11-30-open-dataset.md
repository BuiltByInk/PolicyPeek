# Open dataset, Phase 3 (30 Nov 2026)

**What:** `/data/policypeek.json` and `/data/policypeek.csv` are published under CC BY 4.0 ("Cite PolicyPeek (getpolicypeek.com)"). A `/data/` page explains the fields and how to cite them, and carries schema.org Dataset markup. A footer link is added. The files get CORS `*` headers and are excluded from the Pages function.

**Why:** Elliot asked for it directly (30 Nov 2026). It is a draft PR stacked on Phase 1 (#79).

**Risk:** New public data and a licensing claim. Vendor quotes are left out of the licensed files on purpose. The files are built from tools.json, so they can't drift from the pages.

**Undo:** Revert the PR.
