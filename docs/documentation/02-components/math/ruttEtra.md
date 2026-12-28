---
title: Relief
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Scan processor after the 1972 Rutt/Etra — the Vasulka instrument.
aliases:
  - ruttEtra
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/RuttEtraModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Relief

![[_assets/module-ruttEtra.png]]

## What it does

Scan processor after the 1972 Rutt/Etra — the Vasulka instrument. Rasterizes the input internally, samples luminance, and emits scanlines displaced vertically by brightness: terrain made of light. Chainable — points output feeds any module. Amount knob with CV sets displacement, lines sets scanline count (12-56), gain drives luma sensitivity. Pair with Colorizer for palette work.

`RuttEtraModule.jsx`, 10HP, 3U, L2

```block module
ruttEtra
```

## Ports

**Inputs:** in (any), amt (scalar, offset)

**Outputs:** out (points)

## Controls

amt CV-knob (default 50), lines (default 40), gain (default 50)

## How it works

Takes a picture too (a raster signal): the engine draws it down to 64 columns on the graphics card and only those pixels are read. Draws the input into a 64-column offscreen canvas with `12 + lines/100 * 44` rows, samples luma per cell (gain maps to 0.25-4×), and emits one polyline per row with `y` lifted by `luma * amt * 0.35`. Output is `aspectLock: true`, strokeWidth 1.
