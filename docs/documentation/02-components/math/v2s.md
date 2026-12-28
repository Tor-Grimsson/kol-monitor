---
title: Numbers from shape
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Converts visual points geometry back into scalar signals.
aliases:
  - v2s
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/V2SModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Numbers from shape

![[_assets/module-v2s.png]]

## What it does

Converts visual points geometry back into scalar signals. Analyzes the incoming points data and extracts 4 measurements. Outputs point count, center X, center Y, and bounding area as independent scalars. Use it to create feedback loops where visuals drive modulation.

`V2SModule.jsx`, 4HP, 1U, L2

```block module
v2s
```

## Ports

**Inputs:** in (points)

**Outputs:** cnt, x, y, area (scalar)

## Controls

enable toggle

## How it works

`cnt = min(100, count/500 * 100)`; `x`, `y` = centre of mass × 100; `area = min(100, bbox width × height × 100)`. No or empty input = all 0.
