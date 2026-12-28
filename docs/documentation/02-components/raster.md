---
title: Raster modules
type: reference
status: active
updated: 2026-12-28
description: The raster side — pictures on the graphics card at one working size, the modules that make and change them, and the engine under them.
aliases:
  - raster
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/
  - src/raster/
related:
  - "[[display|display]]"
  - "[[raster/rasterize|Rasterize]]"
  - "[[raster/fx|FX]]"
  - "[[raster/mix|Mix]]"
  - "[[raster/tape|Tape]]"
  - "[[raster/feedback|Feedback]]"
  - "[[raster/color|Color]]"
  - "[[raster/rastergen|Gen Picture]]"
  - "[[raster/input|Input]]"
  - "[[raster/slitEcho|Slit-Echo]]"
  - "[[raster/raster-side|The raster side]]"
---

# Raster Modules

The raster side carries pictures, where the math side carries descriptions. Every picture is one working size (Settings, 960×540 by default). Rasterize is the way across, and Relief, on the math side, is the way back.

Every module here is on the engine through `makeRasterModule`; Slit-Echo is on the engine with its own face. What they share is on [[raster/raster-side|The raster side]].

```block modules
raster
```
