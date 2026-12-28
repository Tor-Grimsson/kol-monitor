---
title: Comparator
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Compares an input signal against an adjustable threshold.
aliases:
  - comparator
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/ComparatorModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Comparator

![[_assets/module-comparator.png]]

## What it does

Compares an input signal against an adjustable threshold. Outputs a gate of 100 when the input exceeds the threshold, 0 otherwise. Threshold is CV-controllable for dynamic comparison. Converts continuous signals into binary gates for logic and triggering.

`ComparatorModule.jsx`, 6HP, 1U, L1

```block module
comparator
```

## Ports

**Inputs:** in (scalar), thrCV (scalar, offset)

**Outputs:** out (scalar)

## Controls

thr (0-100, default 50), enable toggle

## How it works

`thr = readCv(thrCV, threshold)`; `out = in > thr ? 100 : 0`
