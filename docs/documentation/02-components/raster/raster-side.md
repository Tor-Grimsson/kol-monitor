---
title: The raster side
type: reference
status: active
updated: 2026-12-28
description: "What its modules share: modulation, and the checks that hold them."
aliases:
  - raster-side
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/
  - src/raster/
related:
  - "[[../raster|Raster modules]]"
---

# The raster side

## Modulation

- Feedback, Mix and Color have a scalar input beside each knob.
- FX, Tape and Generator have `m1` to `m4`. Each points at one knob with a depth, set on the `mod` page; where it points is saved with the module.

## Checks

| Command | What it proves |
|---|---|
| `node scripts/check-raster.mjs <url>` | Every acceptance line of plan 23, W1 to W4, read off the engine's own frames |
| `node scripts/raster-fps.mjs <url> <case>` | Speed, headless on the real card |
| `node scripts/capture-slit-echo.mjs <url> --against scripts/capture-slit-echo.before.json` | Slit-Echo's brightness against the 2D engine it replaced |
| `node scripts/check-bodies.mjs <url>` | Every Field body shows exactly its module's jacks |

The law the raster side stands on is ARCHITECTURE §1. Each module's own controls are in `src/modules/registry.js`.
