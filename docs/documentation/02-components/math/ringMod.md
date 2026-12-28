---
title: Ring Mod
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Ring modulator that multiplies two input signals together.
aliases:
  - ringMod
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/RingModModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Ring Mod

![[_assets/module-ringMod.png]]

## What it does

Ring modulator that multiplies two input signals together. Depth knob blends between dry input and the modulated result. Depth is CV-controllable for dynamic wet/dry animation. Creates sum-and-difference interactions between two signal sources.

`RingModModule.jsx`, 6HP, 1U, L2

```block module
ringMod
```

## Ports

**Inputs:** a (scalar), b (scalar), depthCV (scalar, attenuate)

**Outputs:** out (scalar)

## Controls

depth (0-100, default 100)

## How it works

`d = readCv(depthCV, depth, 'attenuate') / 100; wet = a * b / 100; out = a * (1 - d) + wet * d`
