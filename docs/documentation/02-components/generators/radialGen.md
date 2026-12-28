---
title: Radial
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "Harmonic radial shape generator with 7 presets: default, circle, triangle, rectangle, star, hexagon, and random."
aliases:
  - radialGen
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/RadialGenModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Radial

![[_assets/module-radialGen.png]]

## What it does

Harmonic radial shape generator with 7 presets: default, circle, triangle, rectangle, star, hexagon, and random. 6 parameter knobs each with CV input for detailed shape control. A wave with 4 shapes bends the outline; the shape does not move by itself. Symmetry X/Y mirroring, fill, grid, and aspect lock toggles shape the final output.

`RadialGenModule.jsx`, 12HP, 3U

```block module
radialGen
```

## Ports

**Inputs:** `rad`, `frq`, `res`, `scl`, `rot`, `lfoFrq`, `str` (scalar, offset); `amp`, `lfoAmt` (scalar, attenuate)

**Outputs:** `out` (points with edges, closed loop)

## Controls

shape presets (default/circle/triangle/rect/star/hex/random), rad / amp / frq / res / scl / rot CV-knobs, LFO amt / frq CV-knobs, LFO wave (sine/triangle/square/random), `syn` toggle (rounds LFO frequency to an integer), str CV-knob (stroke width), `sym x` / `sym y`, `fil`, `grd`, `1:1` (aspect lock) toggles

## How it works

Ports `wavyCircleMath` from kol-radial. Caches last-frame output when input tuple is unchanged (primitive-compare, not string keys). Per-vertex trig uses LUT.
