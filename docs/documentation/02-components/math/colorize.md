---
title: Colorize
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Sandin-style colorizer — maps any scalar onto a color palette gradient.
aliases:
  - colorize
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/ColorizerModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Colorize

![[_assets/module-colorize.png]]

## What it does

Sandin-style colorizer — maps any scalar onto a color palette gradient. Six palettes (heat, cool, neon, sunset, video, mono), spread gains the mapping around center, offset shifts and wraps it for cycling sweeps. Feed an LFO for palette journeys or an envelope for accent flashes; output drives pen color, backgrounds, or any color input.

`ColorizerModule.jsx`, 8HP, 1U, L2

```block module
colorize
```

## Ports

**Inputs:** in (scalar)

**Outputs:** out (color)

## Controls

palette dropdown (heat, cool, neon, sunset, video, mono; default heat), sprd (default 50), ofs (default 0)

## How it works

`t = 0.5 + ((in+100)/200 - 0.5) * sprd/50 + ofs/100`, wrapped to [0, 1), then sampled from the palette's gradient stops.
