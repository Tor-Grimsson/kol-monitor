# OldColourNames-monitor — off the old colour names, on kol-theme 0.295.0 and kol-component 0.455.0

**Staged:** 2026-12-16, from kol-ds-ui (plan-2026-12-16-colour-cut)
**Change:** code and bump

## The problem

kol-theme went from 675 colour names to 399. The old names below stay only because this repo still reads them; they leave when it stops.

## The fix

- Bump kol-theme to 0.295.0 and kol-component to 0.455.0 together (kol-framework 0.89.0 where it is used): either one alone can lose a colour.
- `src/modules/math/MagnetoModule.jsx` (4): `text-fg-inverse-88`; a part on an inverse ground uses `bg-surface-inverse`, which turns the plain steps inside it, so `inverse-48`, `-64`, `-80` and `-88` become `text-fg-48`, `-64`, `-80`, `-88` (`--kol-oq-inverse-48` becomes `--kol-oq-48`).

## Acceptance

A search of the source finds none of the old names above outside what the list says stays, and the screens look as before.

## ✅ RESOLUTION — 2026-12-26, kol-theme 0.306.2

0 `fg-inverse` or `oq-inverse` in `src`. `src/modules/math/MagnetoModule.jsx` digits are `bg-surface-inverse bg-transparent text-fg-88` on the `bg-fg-72` chip; digit and chip colours measured the same before and after, in light and dark.

**Remainder here:** none.
