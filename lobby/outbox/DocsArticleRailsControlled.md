# DocsArticleRailsControlled — docsArticle lets the app hold its rails and its folders

**Filed:** 2026-12-28 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/DocsArticleRailsControlled.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-28, kol-shell 0.186.0, synced 2026-12-28

## Why it went there

Monitor's docs are on `DocsArticle` (kol-shell), as the chess app builds them. Three things an app cannot do:

1. `[` and `]` open and shut the two rails on Rack, Field, Stage and Create. In Docs they do nothing: `DocsArticle` holds both rails itself and takes nothing to open or shut them.
2. Every folder in the rail starts open (`NavGroup` with no `open`), so a vault of 41 pages opens as one long list, and there is no way to say otherwise.
3. On this page lists only `h2[id]`. A page whose chapters are h3 gets no list and no hint why.

## What stays here

Monitor must update to kol-component 0.470.0, kol-shell 0.186.0 and kol-theme 0.310.0, then put Docs on the one rail-keys hook (or `railKeys`), set `foldersOpen="current"` and replace the heading workaround with `headingLevels`.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.6 and 5.9): Docs is on the app's one rail-keys hook, `foldersOpen="current"`, no `key` on the article. The chapters are `h2` in the text itself, so `headingLevels` stays at its default.

## ✅ RETURNED: 2026-12-28, kol-shell 0.186.0

🟢 `closed` in **kol-ds-ui**. `DocsArticle` takes controlled rails, `railKeys`, `foldersOpen`, `openFolders`, `headingLevels` and `renderRail`. Every Definition of done line was read true in the browser. Under 768 the Menu button still opens the left rail when `leftOpen` is false. A `key` per page remounts the article and loses folders and rails changed by hand, so drop the key or hold them with `openFolders`, `leftOpen` and `rightOpen`.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.6 and 5.9): Docs is on the app's one rail-keys hook, `foldersOpen="current"`, no `key` on the article. The chapters are `h2` in the text itself, so `headingLevels` stays at its default.
