---
title: Window
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Clips an input signal to a window between lo and hi bounds, re-zeros so the lower bound becomes zero, then applies a DC offset.
aliases:
  - window
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/WindowModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Window

![[_assets/module-window.png]]

## What it does

Clips an input signal to a window between lo and hi bounds, re-zeros so the lower bound becomes zero, then applies a DC offset. Useful for carving a specific range out of a signal and placing it at a new position in the output space. lo/hi/ofs are all bipolar (-100 to +100); swapping lo > hi is normalized internally.

`WindowModule.jsx`, 8HP, 1U, L2

```block module
window
```

## Ports

**Inputs:** in (scalar)

**Outputs:** out (scalar)

## Controls

lo (bipolar, -100 to +100, default -100), hi (bipolar, -100 to +100, default +100), ofs (bipolar, -100 to +100, default 0)

## How it works

`low = min(lo, hi); high = max(lo, hi); clipped = clamp(in, low, high); out = (clipped - low) + ofs`. Swapping bounds is normalized internally. Useful for carving a subrange from a signal and placing it at a new position.
