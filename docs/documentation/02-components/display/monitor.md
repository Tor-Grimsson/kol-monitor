---
title: Monitor
type: reference
status: active
updated: 2026-12-28
description: Dual-channel signal monitor with pass-through.
aliases:
  - monitor
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/MonitorModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Monitor

![[_assets/module-monitor.png]]

## What it does

Dual-channel signal monitor with pass-through. Accepts any signal type. Pen input styles the drawing.

`MonitorModule.jsx`, 12HP, 3U

```block module
monitor
```

## Ports

**Inputs:** `a` (any), `b` (any), `pen` (pen)

**Outputs:** `a` (any), `b` (any) — pass-through of inputs

## Controls

overlay/split FlipToggle (`ovr` / `spl`)

## How it works

**Display behavior:**
- Single input: full canvas width
- Two inputs, split: A and B side by side, 1px divider at center
- Two inputs, overlay: both drawn over the full canvas
- Scalar signals: rolling oscilloscope trace from 128-sample ring buffer
- Color signals: filled rectangle
- Points signals: wireframe or polyline (see drawSignal)

**Notes:**
- Canvas auto-resizes via ResizeObserver.
- Background: semi-transparent dark fill with 3px scanline overlay.
- Drawing dispatched through `drawSignal()`.
