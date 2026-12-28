---
title: Feedback
type: reference
status: active
updated: 2026-12-28
description: The picture over its own fading past.
aliases:
  - feedback
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/FeedbackModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Feedback

![[_assets/module-feedback.png]]

## What it does

The picture over its own past. The old picture fades by Decay, a rate per second, and wherever the two meet the brighter one is kept. Freeze holds the frame.

```block module
feedback
```

## Ports

**Inputs:** `in`, a CV a knob

**Outputs:** `out`
