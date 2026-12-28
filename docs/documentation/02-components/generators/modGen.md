---
title: Rings
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Breathing concentric circle generator with frequency modulation.
aliases:
  - modGen
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/ModulatorGenModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Rings

![[_assets/module-modGen.png]]

## What it does

Breathing concentric circle generator with frequency modulation. 6 shape parameter sliders each with CV input control the ring geometry. Breath LFO with time, amplitude, and speed parameters animates the pattern. Quantize, absolute, and freeze toggles alter the output behavior. Stroke width is controllable for varying line thickness.

`ModulatorGenModule.jsx`, 14HP, 3U

```block module
modGen
```

## Ports

**Inputs:** `frq`, `sep`, `scl`, `cir`, `res`, `brt`, `spd` (scalar, offset), `int`, `bam` (scalar, attenuate), `str` (scalar — stroke width 0.5–5, default 1.5 unpatched), `clk` (scalar)

**Outputs:** `out` (points with edges)

## Controls

Int / Frq / Sep / Scl / Cir / Res CV-sliders, Brt / Bam / Spd CV-sliders (breath time, amplitude, speed), `Int A/B` (absolute) toggle, `Quantize` toggle, `Freeze` toggle

## How it works

Internal breath oscillator drives the ring breathing; it locks to `clk` when patched, else runs at `spd / brt`. Cir = 1–8 concentric pairs, Res = 24–180 points per ring. Per-vertex trig uses LUT.
