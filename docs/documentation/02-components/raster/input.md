---
title: Input
type: reference
status: active
updated: 2026-12-28
description: Camera, video, image or SVG; file button, drop, camera number.
aliases:
  - input
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/InputModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Input

![[_assets/module-input.png]]

## What it does

A camera, a video file, an image or an SVG as a picture. Pick a file with the button or drop one on the module. A patch saves the kind, the camera and the file's name, not the file.

```block module
input
```

## Ports

**Inputs:** none

**Outputs:** `out`
