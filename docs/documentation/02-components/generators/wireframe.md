---
title: Gen 3D
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "3D wireframe geometry generator with 7 built-in shapes: cube, tetrahedron, octahedron, icosahedron, sphere, torus, and cylinder."
aliases:
  - wireframe
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/WireframeModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Gen 3D

![[_assets/module-wireframe.png]]

## What it does

3D wireframe geometry generator with 7 built-in shapes: cube, tetrahedron, octahedron, icosahedron, sphere, torus, and cylinder. 3x3 grid of CV-controllable knobs for rotation X/Y/Z, speed, scale, resolution, and FOV. Animate toggle, axis display, and reset button. Color input tints the wireframe. Perspective projection outputs 2D points.

`WireframeModule.jsx`, 8HP, 3U

```block module
wireframe
```

## Ports

**Inputs:** `rx`, `ry`, `rz`, `spd`, `scl`, `res`, `fov` (scalar, offset), `clr` (color), `rst` (scalar), `clk` (scalar)

**Outputs:** `out` (points with edges, optional `color`, optional `axes`, `aspectLock: true`)

## Controls

shape selector (cube/tetra/octa/ico/sphere/torus/cyl), rx / ry / rz / spd / scl / res / fov CV-knobs, `ani` toggle, `xyz` axis-display toggle, `rst` reset

## How it works

**Shapes:**
- cube (8v 12e), tetra (4v 6e), octa (6v 12e), icosa (12v 30e)
- sphere (fibonacci-distributed, 8-64 based on res)
- torus (parametric donut, rings × segs)
- cylinder (segmented tube)

**Notes:**
- rx/ry/rz knobs set a static angle `(knob - 50) / 50 * π`. With `ani` on, rotation accumulates on top at the spd rate with per-axis scaling (y=1×, x=0.7×, z=0.3×); under `clk`, Y makes one turn per clock period at spd 50.
- `rst` rising edge zeroes the accumulated rotation.
- scl = `knob / 50` (0–2×), res = 8–64, fov = 1–6.
- Output includes `edges` array; display renders as wireframe.
- Per-vertex trig uses the shared `sinLut`/`cosLut` from `hooks/trigLut.js`.
