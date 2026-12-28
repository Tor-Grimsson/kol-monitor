# OneSearch — ⌘K on the one search

**Staged:** 2026-12-15, from kol-ds-ui (plan-2026-12-15-one-search 4.2)
**Change:** bump kol-theme 0.288.0, kol-search 0.5.0, kol-component 0.450.0, kol-shell 0.168.0; ⌘K on `useSearch`

## The problem

KOL has one search now, and ⌘K is one of its surfaces: `s.top(words)` gives the rows and `s.allRow(words)` the last one, which opens every result.

## The fix

- Describe what monitor searches with `createSearch` (kol-search) and pass it to `useSearch` (kol-component).
- Remove the matching monitor does itself for ⌘K, and the old name `ShellSearchOverlay` if it is still imported; it is `CommandOverlay`.
- Monitor is many versions behind. Read the changelogs between; this ticket is only the search.

What to pass, the address and the limits: kol-ds-ui `docs/documentation/04-compositions/30-search-system.md`. The worked examples are `packages/folio/src/search.js` and `apps/chess/src/lib/search.js` there.

## Definition of done

- [x] ⌘K finds what it found before, best match first.

## ✅ RESOLUTION — 2026-12-26, kol-search 0.5.0

Built with plan 22 (the app on the Chassis). Monitor has two ⌘K now, both on kol-search.

- **The frame's ⌘K** (`src/chassis/AppFrame.jsx`): `createSearch` over the saves, the shipped patches, the stages and the modules (`src/chassis/search.js`), read through `useSearch`. Rows are `find.top(words)`, the last is `find.allRow(words)`, which opens `/search`. Home's field and the results place ask the same model. Checked: `lfo`, `kraft` and `tape` give the same rows from Home's field and from ⌘K and open the module page, the patch page and the stage (`_local/tmp/004-chassis/check-search.mjs`).
- **The add-module picker** (`src/rack/ModuleSearch.jsx`, ⌘K on Rack, Field and Create): its own substring matching is out; `search(createIndex(modules), words)` ranks. Checked: 392 queries (each label, type id and category and their first 2 to 4 letters), 0 lose a module the old matching found, every exact label is first (`_local/tmp/004-chassis/onesearch.mjs`); ⌘K, `lfo`, Enter adds one module on all three screens (`check-picker.mjs`).
- `ShellSearchOverlay` is imported nowhere.

**Remainder here:** none.

