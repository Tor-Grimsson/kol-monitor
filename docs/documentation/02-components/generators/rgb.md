---
title: RGB Osc
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Per-channel RGB color oscillator with independent control over each channel.
aliases:
  - rgb
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/RGBOscillatorModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# RGB Osc

![[_assets/module-rgb.png]]

## What it does

Per-channel RGB color oscillator with independent control over each channel. Each channel has a CV input, rate knob, oscillator toggle (sine 0.1-10Hz), and color mode toggle. Individual R, G, and B scalar outputs plus a combined color output. Clock input matches the speed of all three oscillators to the clock.

`RGBOscillatorModule.jsx`, 8HP, 3U

```block module
rgb
```

## Ports

**Inputs:** `r`, `g`, `b` (scalar, offset CV), `clk` (scalar)

**Outputs:** `r`, `g`, `b` (color by default; scalar 0–100 when that channel's `scl` toggle is on), `out` (color)

## Controls

R/G/B knobs (rate 0.1–10 Hz when osc on, brightness when osc off), per-channel `osc` toggle + `scl` toggle, enable toggle

## How it works

Patched CV replaces the oscillator for that channel. Osc-on channels run as sine LFOs; osc-off channels output the knob as constant brightness. With `clk` patched, all three phases lock to the clock period. In colour mode each channel jack emits a pure-channel colour (e.g. `r` = `color(r, 0, 0)`).
