---
title: Perf
type: reference
status: active
updated: 2026-12-28
description: Real-time performance monitor displaying frame time in milliseconds, FPS counter, and active module count.
aliases:
  - perf
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/utility/PerfModule.jsx
related:
  - "[[../utility|Utility components]]"
---

# Perf

![[_assets/module-perf.png]]

## What it does

Real-time performance monitor displaying frame time in milliseconds, FPS counter, and active module count. Color-coded budget bar shifts from green to yellow to red as frame time increases. Samples at 4Hz for stable readings without flicker.

`PerfModule.jsx`, 4HP, 1U

```block module
perf
```

## How it works

**Reads:** `useCasePower().timingRef` — `evalMs`, `fps`, `moduleCount`

**Budget:** % of a 16.67ms frame — green < 120%, yellow < 180%, red beyond. Updates DOM refs directly, no React re-renders.
