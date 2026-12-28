---
title: Gen Lofi
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Lo-fi texture generator sampling a 16x16 grid.
aliases:
  - generator
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/GenLofiModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Gen Lofi

![[_assets/module-generator.png]]

## What it does

Lo-fi texture generator sampling a 16x16 grid. 3 algorithms run simultaneously: gradient (linear/radial/conic), pattern (stripes/dots/checker), and wave (sin/saw/tri/sqr). Each algorithm has its own dedicated output jack. Hue knob with CV input controls output color. Animation syncs to clock input for tempo-locked textures.

`GenLofiModule.jsx`, 10HP, 3U

```block module
generator
```

## Ports

**Inputs:** `p1`–`p4`, `hue`, `spd` (scalar, offset), `rst` (scalar), `clk` (scalar)

**Outputs:** `grad`, `ptrn`, `wave` (points) — one per algorithm, all tinted by `hue`

## Controls

tab selector (grad/ptrn/wave) + per-tab sub-mode buttons, 4 shared parameter CV-knobs (p1–p4), hue CV-knob, rate CV-knob, `ani` toggle (default on)

## How it works

Registry key is `generator`. Grid-based pixel sampling; each algorithm emits 4-point "pixel" quads with brightness-modulated size. Trig LUTs in hot paths.
