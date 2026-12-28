---
title: Maths
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dual function generator inspired by Make Noise Maths.
aliases:
  - maths
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/MathsModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Maths

![[_assets/module-maths.png]]

## What it does

Dual function generator inspired by Make Noise Maths. Each channel has rise and fall envelopes with logarithmic, linear, and exponential curve shapes. Cycle mode turns each channel into a self-running oscillator. 2 built-in attenuverter channels for signal scaling. Bus outputs provide sum, OR (max), and inverted signals across 14 inputs and 11 outputs.

`MathsModule.jsx`, 20HP, 3U, L2

```block module
maths
```

## Ports

**Inputs:**
- Ch1 / Ch4 function generators: `trig1` / `trig2`, `sig1` / `sig2`, `cyc1` / `cyc2`, `rCV1` / `rCV2` (rise CV), `fCV1` / `fCV2` (fall CV), `bCV1` / `bCV2` (both CV) — all scalar
- Ch2 / Ch3 attenuverters: `in2`, `in3` (scalar)

**Outputs:**
- `out1`, `eor1`, `eoc1` — Ch1 value, end-of-rise, end-of-cycle
- `out2ch`, `out3ch` — attenuated Ch2 / Ch3
- `out2`, `eor2`, `eoc2` — Ch4 value, end-of-rise, end-of-cycle (panel label `4`)
- `sum`, `or`, `inv` — bus outputs

## Controls

per function channel: rise (default 50), fall (default 50), log/exp (default 50), cyc toggle; attenuverters 1-4 (bipolar, default 0)

## How it works

Trig rising edge restarts the rise from 0. Cycle toggle or `cyc` gate re-triggers from idle. Rise/fall rates `0.01 + knob/100 * 2`, scaled by `1 + bothCV + riseCV|fallCV`. Idle with `sig` patched: slew-limits toward `sig`. log/exp: <40 log, 40-60 linear, >60 exp. EOR / EOC fire 100 for 30ms. Bus: `sum = ch1 × a1 + in2 × a2 + in3 × a3 + ch4 × a4`, `or` = largest absolute value of those four, `inv = -sum`.
