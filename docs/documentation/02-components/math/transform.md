---
title: Transform
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 3D transform processor for points geometry.
aliases:
  - transform
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/TransformModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Transform

![[_assets/module-transform.png]]

## What it does

3D transform processor for points geometry. Position X/Y, scale (0x to 2x), and rotation on X/Y/Z axes (0-360 degrees). Perspective projection flattens 3D to 2D output. 6 CV inputs for animating every parameter. Preserves signal metadata through the transform chain.

`TransformModule.jsx`, 6HP, 3U, L2

```block module
transform
```

## Ports

**Inputs:** in (points), x / y / s / rx / ry / rz (scalar, offset)

**Outputs:** out (points)

## Controls

x / y (0-100, default 50 = centred), scl (0-100, default 50), rX / rY / rZ (0-100 → 0-2π)

## How it works

Translate `(knob - 50) / 50`, scale `knob / 50` (0-2×). Centre at (0.5, 0.5), rotate X then Y then Z, apply perspective `3 / (3 + z)`, scale, translate, recentre. `input.groups` pass through unchanged — group geometry is NOT transformed by this module (pass-through only). Future work: apply the same affine to each group's points if rotation-of-trails is desired.
