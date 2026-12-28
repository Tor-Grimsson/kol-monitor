---
title: Rasterize
type: reference
status: active
updated: 2026-12-28
description: Draws a math signal into a picture.
aliases:
  - rasterize
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/RasterizeModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Rasterize

![[_assets/module-rasterize.png]]

## What it does

The way across from the math side to the raster side. Draws the signal on its input as a picture at the working size, once a frame, on a clear ground. Everything after it is a raster module or a display.

```block module
rasterize
```

## Ports

**Inputs:** `in` (any), `pen`

**Outputs:** `out`
