---
title: Matrix
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 3x3 matrix mixer routing 3 inputs (A/B/C) to 3 outputs (R/G/B) via 9 bipolar knobs.
aliases:
  - smx3
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/SMX3Module.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Matrix

![[_assets/module-smx3.png]]

## What it does

3x3 matrix mixer routing 3 inputs (A/B/C) to 3 outputs (R/G/B) via 9 bipolar knobs. Knobs are centered at 50 where 0 inverts the signal and 100 passes it at unity. Combined color output merges all three output channels. Creates complex color transformations and cross-channel modulation.

`SMX3Module.jsx`, 8HP, 3U

```block module
smx3
```

## Ports

**Inputs:** `a`, `b`, `c` (scalar)

**Outputs:** `r`, `g`, `b` (scalar), `out` (color, panel label `clr`)

## Controls

9 knobs in 3×3 grid — rows = output channels (R/G/B), columns = input channels (a/b/c). Bipolar: 0 = −1, 50 = 0 (off), 100 = +1.

## How it works

**Formula:** `R = clamp(a*Ra + b*Rb + c*Rc, 0, 100)` (same for G, B). Color output divides by 100 for 0–1 RGB.
