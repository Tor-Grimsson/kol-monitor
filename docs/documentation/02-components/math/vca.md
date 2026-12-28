---
title: VCA
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dual voltage-controlled amplifier that multiplies an input signal by a CV control value.
aliases:
  - vca
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/VCAModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# VCA

![[_assets/module-vca.png]]

## What it does

Dual voltage-controlled amplifier that multiplies an input signal by a CV control value. Formula is output = input x (CV / 100), giving linear amplitude response. CV range of 0-100 means full attenuation to unity gain. Use it to dynamically control signal levels with envelopes, LFOs, or other modulation sources.

`VCAModule.jsx`, 8HP, 1U, L2

```block module
vca
```

## Ports

**Inputs:** in1 (scalar), cv1 (scalar), in2 (scalar), cv2 (scalar)

**Outputs:** out1 (scalar), out2 (scalar)

## Controls

none

## How it works

`outN = inN * (cvN / 100)`
