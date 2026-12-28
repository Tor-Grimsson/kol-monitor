---
title: Gen Picture
type: reference
status: active
updated: 2026-12-28
description: Four slots, seven engines, layered with screen.
aliases:
  - rastergen
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/GeneratorModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Gen Picture

![[_assets/module-rastergen.png]]

## What it does

Four slots, each one of seven engines: noise, field, wave, pattern, gradient, color and particles. The slots are layered with screen. The face shows one slot at a time; the mod page points the four m inputs.

```block module
rastergen
```

## Ports

**Inputs:** `m1`–`m4`

**Outputs:** `out`, `o1`–`o4`

## Generator engines

`src/raster/units/gen.js`. Noise, field, wave, pattern, gradient and color are one shader each at the full working size; particles is drawn on a 2D canvas and uploaded. Each slot has its own time, which adds up by its speed.
