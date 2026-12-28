---
title: LFO
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "Low frequency oscillator with 4 selectable wave shapes: sine, saw, triangle, and square."
aliases:
  - lfo
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/LFOModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# LFO

![[_assets/module-lfo.png]]

## What it does

Low frequency oscillator with 4 selectable wave shapes: sine, saw, triangle, and square. Rate knob sweeps from 0.1 to 20Hz. Depth and offset knobs shape the output range. The clock input sets the speed from the time between ticks; it does not reset the wave.

`LFOModule.jsx`, 6HP, L1

```block module
lfo
```

## Ports

**Inputs:** clk (scalar)

**Outputs:** out (scalar)

## Controls

shape (sin, saw, tri, sqr), rate (0-100, default 10), dep (0-100, default 100), ofs (bipolar, default 0), enable toggle

## How it works

Rate maps exponentially to 0.1-20 Hz (`0.1 * 200^(rate/100)`). When `clk` is patched and locked, the LFO runs at one cycle per measured clock period instead of the knob rate (`advanceClockSync`). Waveshapes are bipolar [-1, 1]: sin = `sin(2pi*p)`, saw = `2p - 1`, tri = tent, sqr = `p < 0.5 ? 1 : -1`. Output = `wave * depth + offset`.
