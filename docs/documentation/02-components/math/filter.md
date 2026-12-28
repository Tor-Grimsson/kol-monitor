---
title: Filter
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "State variable filter with 4 modes: low-pass, high-pass, band-pass, and notch."
aliases:
  - filter
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/FilterModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Filter

![[_assets/module-filter.png]]

## What it does

State variable filter with 4 modes: low-pass, high-pass, band-pass, and notch. Cutoff and resonance knobs each with CV input for modulated filtering. Processes scalars directly, colors per RGB channel, and points per vertex coordinate. Smooth signal shaping for taming harsh modulation or adding sweep effects.

`FilterModule.jsx`, 6HP, 3U, L2

```block module
filter
```

## Ports

**Inputs:** in (any), cutCV (scalar, offset), resCV (scalar, offset)

**Outputs:** out (matches input)

## Controls

mode (LP | HP | BP | Notch, default LP), cut (0-100, default 50), res (0-100, default 0)

## How it works

Scalar: classic SVF. Color: filter each RGB channel independently. Points: per-vertex SVF state stored in `ptLpRef[i]` / `ptBpRef[i]`; filters `pt.y` only, x passes through. `input.groups` pass through unchanged (group vertices are not filtered — upstream geometry is preserved).
