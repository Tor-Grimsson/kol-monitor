# FloatingResizeFromEdges — a floating frame resizes from any edge or corner, with no grip

**Filed:** 2026-12-28 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/FloatingResizeFromEdges.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-28, kol-component 0.470.0, kol-shell 0.186.0, synced 2026-12-28

## Why it went there

The output picture in Monitor's Rack, Field and Create, and the Stage's three floating objects, resize from one place: `FloatingGrip`, a boxed glyph in one corner. His words on seeing it, 2026-12-28: "its a reverse TEXT RESIZE HANDLE and why the fuck does it have a container backgorund ... it is not for resizing other things!! the resize should just change pointer and resize from any corner or any edge, either fixed aspect or not, based on settings".

## What stays here

Monitor must update to kol-component 0.470.0 and kol-shell 0.186.0 (both are needed) and kol-theme 0.310.0, then take `edges` on the Stage's three objects and put the aspect toggle in the Stage's settings Rail. `OutputFrame` resizes from its edges by default.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.12): the Stage's three objects draw `FloatingEdges`, Keep aspect is in its settings Rail, and `OutputFrame` is on its default.

## ✅ RETURNED: 2026-12-28, kol-component 0.470.0, kol-shell 0.186.0

🟢 `closed` in **kol-ds-ui**. `useFloating` takes `resize`, `handles`, `hit`, `aspect`, `aspectKey`, the four size limits, `onResize` and `onResizeEnd`, and returns `edges` for the new `<FloatingEdges {...edges} />`; `box.width` and `box.height` exist with `edges` or `both`. `FloatingGrip` takes `variant`. `OutputFrame` defaults to `resize="edges"` and `aspect="locked"`. Every Definition of done line was read true in the browser.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.12): the Stage's three objects draw `FloatingEdges`, Keep aspect is in its settings Rail, and `OutputFrame` is on its default.
