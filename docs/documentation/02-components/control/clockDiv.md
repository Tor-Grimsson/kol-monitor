---
title: Clk Div
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Divides an incoming clock signal into 8 separate division outputs.
aliases:
  - clockDiv
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/ClockDividerModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Clk Div

![[_assets/module-clockDiv.png]]

## What it does

Divides an incoming clock signal into 8 separate division outputs. Rotate input cyclically permutes the output assignments so divisions shift across jacks. Reset input clears all internal counters back to zero. Useful for creating polyrhythmic patterns from a single clock source.

`ClockDividerModule.jsx`, 4HP, L1

```block module
clockDiv
```

## Ports

**Inputs:** in (scalar), rot (scalar), rst (scalar)

**Outputs:** d1–d8 (scalar), labelled `1`, `1/2` … `1/8`

## Controls

enable toggle

## How it works

Rising edge on `in` increments all counters; division N fires a 30ms gate every N-th edge. Rising edge on `rot` shifts the division-to-jack assignment by one (cyclic). Rising edge on `rst` zeroes the rotation and all counters.
