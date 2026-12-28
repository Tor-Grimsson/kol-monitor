# KolRelease1217-monitor: move to the 2026-12-17 KOL release

**Staged:** 2026-12-17, from a kol-ds-ui session
**Release:** kol-theme 0.297.0, kol-component 0.456.0, kol-framework 0.90.0, kol-shell 0.173.0, kol-dashboards 0.25.0, kol-workshop 0.59.1, kol-icons 0.82.2, kol-hardware 0.13.5, kol-content 0.19.2, kol-store 0.5.2, kol-notes 0.3.2, kol-chess 0.19.1, kol-print 0.2.2, kol-folio 0.14.0

## What changes for this repo
1. **Kolbox is the default.** A page that sets no `data-theme-variant` now draws kolbox. To keep the old look, set `data-theme-variant="classic"` on `<html>`.
2. **Heights 24, 28, 32, 40.** `size="sm"` becomes `size="xs"` (the same 24), `size={28}` becomes `size="sm"`, and `xs` grew from 22 to 24. This repo has 143 `size="sm"` (single-line count; tags over several lines were missed).
3. **Button words.** `variant="primary"` is the ink fill and `"secondary"` the grey. Old `tone` still works and warns in dev: `tone="primary"` becomes `variant="secondary"`, `inverted` becomes `primary`, `ghost`, `outline` and `accent` keep their word in `variant`, `danger` keeps its word.
4. **Badge colours are tinted**, not solid; **Tag's `active` is deprecated** (a filter that stays on is a Toggle); **SortHeader's ascending arrow points up**; **`.kol-link` takes its paragraph's size**; **inline code is 12**; **dashboard cards in kolbox light are the sunken grey**.
5. **Menus hold the page still while open**, and their check stands at the right end.

## Definition of done
- [x] the KOL packages bumped to the versions above
- [x] the app looks as intended in its chosen variant, light and dark
- [x] 0 dev warnings from KOL in the console

## Amended 2026-12-19: the Button release
Bump to these instead: kol-theme 0.300.0, kol-component 0.459.0, kol-shell 0.176.0, kol-framework 0.90.1, kol-dashboards 0.26.1, kol-folio 0.16.2, kol-chess 0.19.2, kol-hardware 0.13.8, kol-workshop 0.59.2.

**Uses here:** `tone` 18, `variant="nav"` 6, `IconToggle` 2.

The old names still draw for one release and warn once in dev.

| Old | New |
|---|---|
| `tone="primary"`, `quiet` with a fill | `variant="secondary"` |
| `tone="inverted"` | `variant="primary"` |
| `tone="ghost"`, `"outline"`, `"accent"`, `"danger"` | the same word in `variant` |
| `variant="nav"`, `quiet` | `variant="ghost"` |
| `variant="link"`, `"disclosure"`, `<Link>` | `variant="text"`, with `iconLeft="chevron-down"` and `aria-expanded` when it opens something |
| `variant="destructive"` | `variant="danger"` |
| `variant="field"` | `RailFieldButton` |
| `variant="bare"`, `"plain"` | `ButtonBase` |
| `variant="tab"`, `"tab-filled"` | `TabsRow`, `ToggleGroup` or `MenuTrigger` |
| `<ButtonSplit variant="joined" tone="x">` | `<ButtonSplit joined variant="x">` |
| `pressed` or `selected`, it stays on | `Toggle` |
| `pressed` or `selected`, it opens something | `aria-expanded={open}`; it keeps its hover fill while open |
| `pressed` or `selected`, the one you are on | `variant="secondary"` or `"ghost"` with `aria-current` |
| `IconToggle` | `<Toggle plain>` |

- [x] 0 uses of an old name in the table

## ✅ RESOLUTION — 2026-12-26, KOL at component 0.465.0, theme 0.306.2, shell 0.181.0, framework 0.92.0, icons 0.84.0, hardware 0.15.0

The set is past the release. `index.html` pins `data-theme-variant="classic"`. 0 old Button names from the table in `src`. The 41 KOL controls in app chrome are `size="xs"` (24, measured); hardware keeps its own sizes. Walked Home, Library, Create, Rack with each rail, the patch table, Stage and the settings rail in light and dark: 0 KOL warnings. Three breaks from the bump fixed on the way: `vite.config.js` pre-bundles kol-framework's markdown reader, `src/index.css` imports `kol-type-app-classes.css` and `kol-type-ui-classes.css` (the `core` entry lacks them), and the Patch module's Load and Save fit their row.

**Remainder here:** none.
