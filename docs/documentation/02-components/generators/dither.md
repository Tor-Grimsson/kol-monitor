---
title: Dither
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dithering engine with 3 layouts (grid/hex/radial) and 6 filters (halftone/flow/crosshatch/CRT/glitch/melt).
aliases:
  - dither
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/DitherModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Dither

![[_assets/module-dither.png]]

## What it does

Dithering engine with 3 layouts (grid/hex/radial) and 6 filters (halftone/flow/crosshatch/CRT/glitch/melt). 10 geometric shapes or 10 ASCII characters as dither elements. Raycast toggle enables accurate fill rendering. Blur knob smooths density transitions. Color input, size from 4 to 48 cells.

`DitherModule.jsx`, 14HP, 3U

```block module
dither
```

## Ports

**Inputs:** `in` (scalar, density source), `clr` (color), `rst` (scalar), `clk` (scalar), `size` / `gap` / `scl` / `ctr` / `ang` / `spd` / `blur` (scalar, offset), `int` (scalar, attenuate)

**Outputs:** `out` (points with edges), `dns` (scalar — share of non-empty cells), `color` (color — `clr` pass-through)

## Controls

engine/filter selector, shape/ASCII element picker, raycast toggle, `inv` / `fil` / `ani` toggles, size (4–48 cells) / gap / scl / ctr / ang / mix / rate CV-knobs (some shown only in relevant modes), blr knob

## How it works

`blur` is a CV input on the `blr` knob (offset). Cell count 4–48. Unit shapes (circle, hex, star, gear) are pre-computed module-level constants. Per-frame trig is LUT'd. Brightness field functions use LUT for animated `Math.sin(t*X)` terms.
