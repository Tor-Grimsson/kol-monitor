---
title: Output
type: reference
status: active
updated: 2026-12-28
description: Four-layer composited display.
aliases:
  - output
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/OutputModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Output

![[_assets/module-output.png]]

## What it does

Four-layer composited display. All layers draw to the same canvas with additive layering. Terminal output node — no signal outputs.

`OutputModule.jsx`, 16HP, 3U

```block module
output
```

## Ports

**Inputs:** `a`, `b`, `c`, `d` (any), `pen` (pen), `bg` (scalar, offset CV for bg knob)

**Outputs:** none

## Controls

- bg knob (background brightness, 0 = black, 100 = white)
- trails knob (frame persistence, 0 = full clear, 100 = infinite trails). Replaces opaque clear with `rgba(bg, 1 - pow(trails/100, 0.3))`. Gamma-curved for perceptually linear knob feel.

## How it works

**Display behavior:**
- All four channels render to the full canvas area via `drawSignal()`.
- Layers draw in order a-b-c-d, later layers paint over earlier ones.
- Each channel maintains its own 128-sample scalar history ring buffer.
- With trails > 0, prior frames remain visible at decreasing opacity per frame (vidicon / howl-around aesthetic).

**Notes:** Canvas auto-resizes via ResizeObserver. Background is solid RGB gray derived from bg knob.
