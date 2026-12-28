# TabsRowStackedLeaves: TabsRow has no stacked look

**staged:** 2026-12-25, from a kol-ds-ui session
**Release:** kol-component 0.464.0. Not published yet, and this repo is on ^0.308.0: nothing breaks until it moves past 0.463.
**Change:** one file, a dev page.

## What changes
`TabsRow`'s `stacked` look is gone, with its `placement`. A phone's places are kol-shell's `PhoneNav`. `look="stacked"` draws the underline row after the bump.

## Uses here
- `src/pages/dev/TabStyles.jsx` lines 52 to 62: the MobileTabBar specimen. Take the specimen out.

## Definition of done
- [x] 0 matches for `stacked` in `src/pages/dev/TabStyles.jsx`

## ✅ RESOLUTION — 2026-12-25 · kol-component@0.464.0

The MobileTabBar specimen is out of src/pages/dev/TabStyles.jsx, so nothing here draws TabsRow's stacked look. The old file is in _local/retired/001-tabstyles-mobile-tab-bar/. kol-monitor stays on kol-component ^0.308.0; no bump was needed for this.

**Remainder here:** none — kol-ds-ui none.

