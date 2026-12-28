---
title: SVG
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: SVG file parser that converts vector paths into points geometry.
aliases:
  - svg
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/SVGModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# SVG

![[_assets/module-svg.png]]

## What it does

SVG file parser that converts vector paths into points geometry. Full path command support including M, L, H, V, C, S, Q, T, A, and Z. 20 built-in shapes with file upload for custom SVGs. Scale knob with CV input, color and pen inputs. Outputs points with aspect-lock preservation.

`SVGModule.jsx`, 10HP, 1U

```block module
svg
```

## Ports

**Inputs:** `scl` (scalar, offset), `clr` (color), `pen` (pen)

**Outputs:** `out` (points with edges, `aspectLock: true`)

## Controls

SVG dropdown (built-in + upload), Load / Clear buttons, scale CV-knob (`knob / 50`, 0–2×)

## How it works

Parsing (including per-step arc interpolation with trig) happens once at SVG load, not per frame — output is cached until the SVG or scale changes. `pen` is accepted (jack glows) but not applied to the output.
