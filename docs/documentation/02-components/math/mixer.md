---
title: Mixer
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 4-channel scalar mixer that sums weighted inputs to a single output.
aliases:
  - mixer
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/MixerModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Mixer

![[_assets/module-mixer.png]]

## What it does

4-channel scalar mixer that sums weighted inputs to a single output. Each channel has an individual level knob ranging from 0 to 100%. All four inputs are combined additively at the output. Simple and essential for blending multiple CV or modulation sources.

`MixerModule.jsx`, 6HP, 3U, L2

```block module
mixer
```

## Ports

**Inputs:** a (scalar), b (scalar), c (scalar), d (scalar)

**Outputs:** out (scalar)

## Controls

a (0-100, default 100), b (0-100, default 100), c (0-100, default 100), d (0-100, default 100)

## How it works

`out = a*la + b*lb + c*lc + d*ld` (each level / 100)
