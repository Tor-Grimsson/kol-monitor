# Write tone="primary" where tone="grey" stands

**Staged:** 2026-12-13, from a kol-ds-ui session
**Change:** one word per line, no change on screen

---

## The problem, in one case
`tone="grey"` and `tone="faint"` are `primary` under other names (kol-component `utilities/tone.js`): a row of grey and primary buttons reads as a choice in source and draws as one. Both are on KOL's retirement ledger since 2026-12-13 (`kol-ds-ui/docs/operations/01-release/04-retirements.md`) and keep working for 30 days; KOL cannot drop them while this repo writes them (plan-2026-12-13-checks-that-see W3).

Lines (read 2026-12-13):
- `src/pages/dev/ControlsAbPage.jsx:58`
- `src/pages/CreatePage.jsx:129`
- `src/pages/CreatePage.jsx:130`
- `src/pages/CreatePage.jsx:134`
- `src/pages/StagePage.jsx:262`
- `src/pages/StagePage.jsx:263`
- `src/pages/StagePage.jsx:281`
- `src/modules/display/RecorderModule.jsx:103`

## The fix
Change `tone="grey"` to `tone="primary"` on each line. No other change. A field `Dropdown fused={false}` with `tone="primary"` stays filled from kol-component 0.446.0.

## Definition of done
- [x] 0 `tone="grey"` or `tone="faint"` in this repo
- [x] the app looks as before

## ✅ RESOLUTION — 2026-12-26, kol-component 0.465.0

0 `tone="grey"` or `tone="faint"` in `src`; no `tone=` is left at all.

**Remainder here:** none.
