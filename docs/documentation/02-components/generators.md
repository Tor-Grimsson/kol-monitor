---
title: Generator modules (L3)
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Signal layer 3 — the sources of visual signal: points geometry, colors, procedural textures, waveshapes.
aliases:
  - generators
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/
  - src/modules/registry.js
related:
  - "[[generators/rgb|RGB Osc]]"
  - "[[generators/waveform|Waveform]]"
  - "[[generators/wireframe|Gen 3D]]"
  - "[[generators/noise|Noise]]"
  - "[[generators/ramp|Ramp]]"
  - "[[generators/lineGen|LineGen]]"
  - "[[generators/radialGen|Radial]]"
  - "[[generators/modGen|Rings]]"
  - "[[generators/generator|Gen Lofi]]"
  - "[[generators/generator2|Gen Hifi]]"
  - "[[generators/dither|Dither]]"
  - "[[generators/svg|SVG]]"
  - "[[generators/life|Life]]"
  - "[[generators/hot-paths|Hot-path patterns]]"
---

# Generator Modules (L3)

Signal layer 3 — convert scalar control signals into richer outputs: points geometry, colors, procedural textures, waveshapes. Most generators are the *sources* of visual signal that then flows through math → display.

HP, U and descriptions come from `src/modules/registry.js`; ports and controls from each module's JSX.

All ports are scalar unless marked. Clock-sync convention: a patched, ticking `clk` locks the module's rate to the measured clock period (`advanceClockSync` / `measureClockRate` in `hooks/clockSync.js`); unpatched, the knob rate runs free. `rst` rising edge zeroes animation phase.

```block modules
generators
```
