---
title: LineGen
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "2D geometric pattern generator with 5 modes: line, grid, circle, spiral, and lissajous."
aliases:
  - lineGen
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/LineGenModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# LineGen

![[_assets/module-lineGen.png]]

## What it does

2D geometric pattern generator with 5 modes: line, grid, circle, spiral, and lissajous. Frequency, density (2-16 elements), and speed knobs each with CV input. Generates animated geometric patterns as points output. Density controls how many elements appear in each pattern.

`LineGenModule.jsx`, 6HP, 3U

```block module
lineGen
```

## Ports

**Inputs:** `freq`, `dens`, `spd` (scalar, offset)

**Outputs:** `out` (points with edges, `aspectLock: true`)

## Controls

shape selector (line/grid/circle/spiral/lissa, default circle), frq knob (0.5–10), den knob (2–16), spd knob (0–2×)

## How it works

**Resolution:** `RESOLUTION = 64` (max point count per shape)

**Notes:** Animates by reading `t * spd` from process. All trig uses `sinLut`/`cosLut`.
