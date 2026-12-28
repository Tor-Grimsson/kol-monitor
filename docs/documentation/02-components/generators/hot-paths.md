---
title: Hot-path patterns shared across generators
type: reference
status: active
updated: 2026-12-28
description: Trig LUTs, the grid to points mapper and aspectLock.
aliases:
  - hot-paths
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/
  - src/hooks/trigLut.js
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Hot-path patterns shared across generators

- **Trig LUTs**: per-vertex `Math.sin` / `Math.cos` in LineGen, Wireframe, GenHifi, GenLofi, ModulatorGen, Dither, RadialGen, Kaleidoscope, S2V all go through `sinLut/cosLut` from `src/hooks/trigLut.js`. See `.kol/llm-plan/completed/perf-audit.md`.
- **Grid → points mapper**: see LifeModule's `gridToPoints(grid, cols, rows, zoom)` for the canonical cell-to-square pattern. Reused conceptually across Dither and grid-based GenLofi/GenHifi.
- **`aspectLock: true`** is the convention for any generator whose output geometry is meant to be viewed square (radial, symmetric, or grid-based).
