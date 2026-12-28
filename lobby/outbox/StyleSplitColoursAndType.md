# StyleSplitColoursAndType

**Filed:** 2026-12-27 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/StyleSplitColoursAndType.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-27, kol-shell 0.183.0, kol-theme 0.308.0, synced 2026-12-27

## What stays here

Monitor's default style is `classic` until this returns, mono type included. On return: set classic colours with kolbox type as the default in `src/chassis/AppFrame.jsx`.

**Remainder here:** none

## ✅ RETURNED — 2026-12-27, kol-shell 0.183.0, kol-theme 0.308.0

Classic colours with kolbox type is two calls, side by side:

```jsx
useStyle('kolbox')
useColors('classic')
```

Both come from kol-shell and each takes the app's default; what the user picks is saved and wins over it. `useStyle` sets the type and the shapes, `useColors` the colours. The settings window has a Colours row under Style: As the style, Classic, Kolbox. Full classic and full kolbox work as before.

**Remainder here:** none. Done 2026-12-27: `useStyle('kolbox')` and `useColors('classic')` in `src/chassis/AppFrame.jsx`.
