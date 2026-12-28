# FloatingPartsWithGrip

**Filed:** 2026-12-27 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/FloatingPartsWithGrip.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-27, kol-component 0.467.0, kol-shell 0.183.0, kol-hardware 0.17.0, synced 2026-12-27

## What stays here

`src/chassis/Floating.jsx` moves and resizes KOL's `OutputFrame` and `FpsChip` until this returns; its resize corner is invisible. On return: mount the parts bare and retire `Floating.jsx`.

**Remainder here:** none

## ✅ RETURNED — 2026-12-27, kol-component 0.467.0, kol-shell 0.183.0, kol-hardware 0.17.0

Mount both bare:

```jsx
<OutputFrame corner="bottom-left" storageKey="monitor-output" label={label} onGo={onGo} canvasRef={ref} />
<FpsChip show corner="bottom-right" storageKey="monitor-fps" />
```

- `OutputFrame` moves by a drag and resizes by a grip you can see. A drag does not call `onGo`. `corner` is where it starts; `storageKey` is where its place and size are remembered in the browser, and without it nothing is saved.
- `FpsChip` moves by a drag, with the same `corner` and `storageKey`. It stands in the nearest positioned parent, no longer in the window, so give the canvas a position if it has none.
- `FloatingGrip` is the corner itself, for a part of your own: `const { box, onDrag, grip } = useFloating(…)`, then `<FloatingGrip {...grip} />` inside it. `ModuleFrame` with `onResize` draws it for the Stage's monitor.
- `Bezel` and `BezelClock` are gone from kol-hardware, and `.kol-bezel` from kol-theme. Monitor's Stage already draws a plain `ModuleFrame`.

**Remainder here:** none. Done 2026-12-27: `OutputFrame` and `FpsChip` are mounted bare with a corner and a storage key; `src/chassis/Floating.jsx` is in `_local/retired/013-floating-wrapper/`. It was: mount both parts bare and retire `src/chassis/Floating.jsx`.
