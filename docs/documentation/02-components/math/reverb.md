---
title: Reverb
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Multi-tap reverb using 12 prime-spaced delay taps for dense diffusion.
aliases:
  - reverb
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/ReverbModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Reverb

![[_assets/module-reverb.png]]

## What it does

Multi-tap reverb using 12 prime-spaced delay taps for dense diffusion. Mix, size, and decay knobs, the last two with a CV input. Freeze toggle captures and holds the current reverb tail indefinitely. Source bypass and FX bypass switches for quick A/B comparison.

`ReverbModule.jsx`, 10HP, 1U, L2

```block module
reverb
```

## Ports

**Inputs:** in (any), sizeCV (scalar, offset), decayCV (scalar, offset)

**Outputs:** out (matches input)

## Controls

mix (default 50), size (default 50), decay (default 50), frz toggle (freeze), src toggle (source off)

## How it works

12 taps at prime-spaced positions scaled by size. Scalar: dry + decay-weighted sum. Color: RGB blend. Points: dry (current) + each tap's points with per-tap alpha `(pt.a ?? 1) * decay * wet`. Freeze: stops buffer writes. `src` drops the dry signal (wet-only). `input.groups` pass through unchanged (dropped when `src` is on). FX bypass is the module frame's bypass switch.
