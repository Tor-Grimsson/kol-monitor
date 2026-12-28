---
title: Gen Hifi
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Hi-fi texture generator with per-algorithm continuous geometry.
aliases:
  - generator2
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/GenHifiModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Gen Hifi

![[_assets/module-generator2.png]]

## What it does

Hi-fi texture generator with per-algorithm continuous geometry. Modes include pattern, wave, gradient, and color generation. Internal LFO modulates the speed, and its own speed follows the clock input. HSL color mode with harmony sub-types: monochromatic, complementary, analogous, and triadic. Wave mode provides amplitude, duty, and offset controls with CV inputs.

`GenHifiModule.jsx`, 10HP, 3U

```block module
generator2
```

## Ports

**Inputs:** `p1`–`p4`, `spd`, `dty`, `ofs` (scalar, offset), `amp` (scalar, attenuate), `clk` (scalar)

**Outputs:** `out` (points, `fill: true`), `color` (color, from the HSL section), `scalar` (scalar), `lfo` (scalar, 0–100 LFO value)

## Controls

mode buttons (grad/ptrn/wave/clr) + sub-type buttons, per-mode parameter CV-knobs (p1–p4, labels change per mode), rate CV-knob, amp / dty / ofs CV-knobs (wave), LFO `frq` knob + `lfo` / `dir` toggles, `ani` toggles (geometry and colour)

## How it works

Registry key is `generator2`. Internal LFO modulates p2 (speed) and locks to `clk` when patched. The `scalar` output is the first knob with its CV. Trig LUTs in hot paths.
