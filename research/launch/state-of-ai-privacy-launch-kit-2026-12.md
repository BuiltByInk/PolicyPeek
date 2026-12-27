# Phase 3 Launch Kit: "State of AI Privacy" Open Dataset & GitHub Action

> **Purpose:** Ready-to-review, zero-fluff developer distribution drafts grounded in PolicyPeek's live catalog (`143` rated AI tools, `40` don't train by default, `38` train with opt-out, `28` train with no opt-out found, `17` offer Zero Data Retention, CC BY 4.0 open dataset at `/data/`).

---

## 1. Show HN Draft

**Title:** `Show HN: PolicyPeek – Open dataset (CC BY 4.0) of 143 AI tools' data-training policies`
**URL:** `https://getpolicypeek.com/benchmarks/`

**First Comment (Author Context):**
> Hi HN — I built PolicyPeek because every time our team evaluated a new AI SDK or coding assistant, we spent 20 minutes hunting through Terms of Service, Privacy Policies, and Enterprise Security FAQs just to answer one question: *does this tool train on our data by default, and is there an actual opt-out?*
>
> A few things we did differently:
> 1. **Facts vs. verdicts are strictly separated.** An LLM extracts structured policy facts and verbatim quotes from the vendor's published pages, and deterministic TypeScript rules compute the verdict—the LLM never picks the rating.
> 2. **Open dataset (CC BY 4.0).** The full dataset is downloadable as JSON and CSV at `https://getpolicypeek.com/data/`, and every page has a plain `.md` twin (`Accept: text/markdown`) for agents.
> 3. **CI enforcement.** We also shipped a GitHub Action (`BuiltByInk/policypeek-action`) that scans PRs for newly added AI SDKs and comments with each vendor's published training verdict and source links.
>
> Some numbers from the 143 tools we've checked so far:
> - **40** state they don't train on customer data by default
> - **38** train by default, with a documented opt-out
> - **28** allow training with no confirmed consumer opt-out
> - **17** explicitly mention a Zero Data Retention (ZDR) option—though 5 of those still allow training on default consumer tiers unless you upgrade to Enterprise (`https://getpolicypeek.com/guides/zero-data-retention-ai-apis-and-tools/`)
>
> Everything is informational (not legal advice) and links directly to the vendor's primary policy URLs. Would love feedback on tools we should add next or edge cases in plan-level terms.

---

## 2. Reddit Draft (`r/programming`, `r/devops`, `r/ExperiencedDevs`)

**Title:** `We analyzed 143 AI tools' published privacy policies for default model training and Zero Data Retention (open CC BY 4.0 dataset)`

**Body:**
Lead with the concrete findings (40 don't train / 38 opt-out / 28 no opt-out / 17 ZDR with the 3 ZDR traps), link directly to the open CSV/JSON at `https://getpolicypeek.com/data/` and the ZDR breakdown at `https://getpolicypeek.com/guides/zero-data-retention-ai-apis-and-tools/`, and mention `policypeek-action` only as a brief PS for teams automating AI-SDK checks in PRs.

---

## 3. Developer Newsletter Pitch (TLDR, Console.dev, Pointer, Bytes, Changelog)

**Subject:** `Open dataset (CC BY 4.0) + GitHub Action: checking 143 AI tools for default model training & ZDR`

Hi {{EDITOR}},

Quick tip that might fit your developer tools / open data section:

We just published an open (CC BY 4.0) dataset and live benchmark of **143 AI tools' published data-training policies** (`https://getpolicypeek.com/benchmarks/`), plus a **Zero Data Retention (ZDR) breakdown** across 17 AI APIs and coding tools (`https://getpolicypeek.com/guides/zero-data-retention-ai-apis-and-tools/`).

There's also a companion MIT-licensed GitHub Action (`https://github.com/marketplace/actions/policypeek-ai-vendor-check`) that scans PRs for newly added AI SDKs and flags vendors whose published policy breaks your repo's rules.

No paywall, no sign-up, and every verdict links to verbatim policy quotes and primary source URLs.

Best,
Elliot

---

## 4. Ecosystem & `awesome-*` PR Checklist

- [ ] Submit `BuiltByInk/policypeek-action` to `awesome-github-actions` (Security / Compliance section)
- [ ] Submit `getpolicypeek.com/data/` to `awesome-privacy` and `awesome-ai-security`
- [ ] Cross-post `zero-data-retention-ai-apis-and-tools` and `ai-coding-assistants-privacy-comparison` to **Dev.to** with `canonical_url` set to `https://getpolicypeek.com/guides/<slug>/`
- [ ] Verify Chrome Web Store & GitHub Marketplace listings both use exact brand name `PolicyPeek` and link to `https://getpolicypeek.com/`
