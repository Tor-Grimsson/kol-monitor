---
title: Scale/Ofs
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Scales and offsets an input signal to map it into a new range.
aliases:
  - scaleOfs
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/ScaleOffsetModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Scale/Ofs

![[_assets/module-scaleOfs.png]]

## What it does

Scales and offsets an input signal to map it into a new range. Scale knob goes from 0 to 200% for attenuation or amplification. Offset knob is bipolar (-100 to +100) to shift the signal up or down. Essential for conditioning CV signals before they reach a destination module.

`ScaleOffsetModule.jsx`, 4HP, 1U, L2

```block module
scaleOfs
```

## Ports

**Inputs:** in (scalar)

**Outputs:** out (scalar)

## Controls

scl (0-200, default 100), ofs (bipolar, default 0)

## How it works

`out = in * (scl / 100) + ofs`
