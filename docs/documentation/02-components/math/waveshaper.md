---
title: Waveshaper
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "Non-linear waveshaper with 8 distortion modes: exponential, logarithmic, s-curve, clip, fold, wrap, step, and sine."
aliases:
  - waveshaper
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/WaveshaperModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Waveshaper

![[_assets/module-waveshaper.png]]

## What it does

Non-linear waveshaper with 8 distortion modes: exponential, logarithmic, s-curve, clip, fold, wrap, step, and sine. Amount and symmetry knobs control intensity and bias. Harmonic fold toggle adds extra overtone content. Works on scalars, colors, and point signals alike.

`WaveshaperModule.jsx`, 6HP, 3U, L2

```block module
waveshaper
```

## Ports

**Inputs:** in (any — scalar / color / points), amtCV (scalar, attenuate), symCV (scalar, offset), smCV (scalar, attenuate)

**Outputs:** out (matches input type)

## Controls

mode (exp | log | scurve | clip | fold | wrap | step | sine), amt (0-100, default 50), sym (0-100, default 50), smo (0-100, default 0), hm toggle (harmonic fold), module bypass

## How it works

Type-dispatched. Scalar: map signed [-100,100] → [0,1], shape, map back. Color: shape each RGB channel. Points: shape each `pt.y`, preserve x. `smo` compresses toward centre, or with `hm` on multiplies the deviation and folds it back. `input.groups` pass through unchanged (group-internal points are not shaped — upstream geometry is preserved).
