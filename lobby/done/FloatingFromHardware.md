# FloatingFromHardware — the stage's floating panels on kol-hardware's useFloating

**Staged:** 2026-10-28 · from a kol-ds-ui session (kol-mirror's UseFloatingHook, closed)
**Change:** `src/stage/useFloating.js` retires for the package's

---

## The problem
Your stage hook was copied into kol-mirror; two copies, one line apart. The DS now ships it: **kol-hardware 0.8.0** `useFloating` (frames), your hook verbatim plus mirror's line (`cursor: nwse-resize` passes, for a corner grip — you wire none, so nothing changes for you). kol-ds-ui's apps/rack-hub already runs on it.

## The fix
1. Bump kol-hardware to 0.8.0.
2. `src/pages/StagePage.jsx`: `import { useFloating } from '@kolkrabbi/kol-hardware'`.
3. `src/stage/useFloating.js` to `_tmp/`.

## Definition of done
- [x] the stage's bezel, clock and dock drag as before, on the package's hook

## Resolution — 2026-10-28

kol-hardware 0.8.0 (added to `minimumReleaseAgeExclude`). `src/pages/StagePage.jsx` imports `useFloating` from `@kolkrabbi/kol-hardware`; `src/stage/useFloating.js` → `_tmp/2026-10-28-floating-from-hardware/`. The package hook is the local one plus the `nwse-resize` pass. Dragged in headless Chrome on a task-scoped vite: bezel, clock and dock grip each move with the pointer. `vite build` green.
