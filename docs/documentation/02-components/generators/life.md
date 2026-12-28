---
title: Life
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "Cellular automaton simulator with 9 rulesets: Seeds, Diamoeba, Day and Night, Maze, Life, HighLife, Morley, Anneal, and Replicator."
aliases:
  - life
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/LifeModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Life

![[_assets/module-life.png]]

## What it does

Cellular automaton simulator with 9 rulesets: Seeds, Diamoeba, Day and Night, Maze, Life, HighLife, Morley, Anneal, and Replicator. Resolution from 8 to 256 with zoom, density, and speed controls. Wrap toggle enables toroidal grid edges. Auto-reseed triggers when the population goes extinct. Clock and reset inputs with canvas preview.

`LifeModule.jsx`, 12HP, 3U

```block module
life
```

## Ports

**Inputs:** `zoom`, `dns`, `res`, `spd`, `rule` (scalars, offset), `clk` (scalar), `rst` (scalar), `clr` (color)

**Outputs:** `out` (points with edges, `fill: true`, `stroke: false`, default green unless `clr` is patched)

## Controls

rule CV-knob (sweeps Seeds / Diamoeba / Day & Night / Maze / Life / HighLife / Morley / Anneal / Replicator), res CV-knob (8–256), dns CV-knob, spd CV-knob, zoom CV-knob, `wrap` toggle, `seda` / `sedb` seed buttons, `show` toggle

## How it works

- Double-buffered `Uint8Array` grid — `step(src, dst)` writes into dst, refs swap per generation. No per-step allocation.
- CLK input → advance one generation per rising edge. Unpatched → internal accumulator at `0.5 + (spd/50) * 15` gens/s (0.5–30.5).
- RST rising edge → reseed at current density.
- Auto-reseed when the grid is completely dead (classic Life with a methuselah pattern library, otherwise uniform random clusters).
- Resizing keeps the pattern, copied centred into the new grid.
- Cell → 4-point inset square per alive cell. Emitted as single flat points list.
