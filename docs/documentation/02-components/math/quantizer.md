---
title: Quantizer
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Snaps a continuous signal to discrete evenly-spaced steps.
aliases:
  - quantizer
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/QuantizerModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Quantizer

![[_assets/module-quantizer.png]]

## What it does

Snaps a continuous signal to discrete evenly-spaced steps. Steps knob selects from 2 to 16 divisions across the 0-100 range. Input values are rounded to the nearest step boundary. Turns smooth modulation into staircase patterns for stepped visual effects.

`QuantizerModule.jsx`, 4HP, 1U, L2

```block module
quantizer
```

## Ports

**Inputs:** in (scalar)

**Outputs:** out (scalar)

## Controls

steps (2-16, default 8)

## How it works

`step = 100 / steps; out = round(in / step) * step`
