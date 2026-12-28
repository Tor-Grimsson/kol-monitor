# Move off the old names Icon and MenuDropdownItem

**Staged:** 2026-12-13, from a kol-ds-ui session
**Change:** one import rename per file, no behaviour change

---

## The problem, in one case
These names are aliases on KOL's retirement ledger (`kol-ds-ui/docs/operations/01-release/04-retirements.md`), past their 30-day window. KOL cannot drop them while this repo imports them.

- `Icon` → `IconLoader` (same component, same props, from `@kolkrabbi/kol-icons` or kol-component).
- `MenuDropdownItem` → `MenuRow` (same component, same props, kol-component).
Files (read 2026-12-13):
- `src/pages/dev/ModuleDesignPage.jsx:14`
- `src/pages/dev/ControlsAbPage.jsx:13`
- `src/modules/parametric/LabeledJack.jsx:6`
- `src/modules/parametric/IconButton.jsx:5`
- `src/stage/StageDock.jsx:8`
- `src/rack/ModuloSidebar.jsx:11`
- `src/rack/VideoModulo.jsx:14`
- `src/rack/ModuleMenu.jsx:6`
- `src/modules/display/OscilloscopeModule.jsx:13`
- `src/rack/Workbench.jsx:16`
- `src/modules/math/AttenuatorModule.jsx:14`
- `src/modules/math/QuadVCAModule.jsx:22`

## The fix
Rename the import and its uses in each file. No other change.

## Definition of done
- [x] 0 imports of the old names in this repo
- [x] the app runs as before

## ✅ RESOLUTION — 2026-12-26, kol-component 0.465.0, kol-icons 0.84.0

0 imports of `Icon` or `MenuDropdownItem` in `src`; the app runs.

**Remainder here:** none.
