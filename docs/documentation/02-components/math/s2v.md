---
title: Shape from numbers
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Converts scalar signals into visual points geometry.
aliases:
  - s2v
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/S2VModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Shape from numbers

![[_assets/module-s2v.png]]

## What it does

Converts scalar signals into visual points geometry. 5 display modes: bar, gauge, plot, meter, and scatter. Accepts 4 scalar inputs and generates a combined points output; gauge reads only a, and scatter only a and b. Bridges the gap between CV signals and the visual display pipeline.

`S2VModule.jsx`, 8HP, 1U, L2

```block module
s2v
```

## Ports

**Inputs:** a, b, c, d (scalar)

**Outputs:** out (points)

## Controls

mode select (bar, gauge, plot, meter, scatter; default bar), enable toggle

## How it works

Reads the patched inputs (unpatched = null) and builds one points signal with the selected mode's generator.
