---
title: Pen
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Controls the draw style consumed by display modules.
aliases:
  - pen
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/PenModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Pen

![[_assets/module-pen.png]]

## What it does

Controls the draw style consumed by display modules. Thickness ranges from 0.5 to 10 pixels with dash, gap, and opacity parameters. Cap style selects round, square, or butt line endings. Fill toggle forces closed shape filling on all connected displays. Lofi toggle and 4 CV inputs for animated pen modulation. Outputs a pen object that shapes how points and edges are rendered.

`PenModule.jsx`, 6HP, L1

```block module
pen
```

## Ports

**Inputs:** tk (scalar), ds (scalar), gp (scalar), op (scalar), clr (color)

**Outputs:** out (pen)

## Controls

thk (0-100), dsh (0-100), gap (0-100), op (0-100), LOFI toggle (saved as 0 or 100), FILL toggle, cap selector (round, square, butt), enable toggle

## How it works

When a CV is patched, it offsets the paired knob (`readCv`, clamped 0-100). Thickness maps 0-100 to 0.5-10px. Dash/gap map 0-100 to 0-20px. Opacity passes through 0-100. `clr` overrides stroke colour when a color signal is patched. Packs all (plus `lofi` and `fill`) into a `pen()` signal object.
