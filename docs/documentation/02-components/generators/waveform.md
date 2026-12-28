---
title: Waveform
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Generates a 64-point waveform as visual geometry.
aliases:
  - waveform
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/WaveformModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Waveform

![[_assets/module-waveform.png]]

## What it does

Generates a 64-point waveform as visual geometry. 4 selectable shapes: sine, saw, triangle, and square. Frequency (0.5-10Hz), amplitude, and speed knobs each with CV input. Clock input resets the phase for tempo-synced animation. Outputs points that trace the waveform shape.

`WaveformModule.jsx`, 6HP, 3U

```block module
waveform
```

## Ports

**Inputs:** `freq` (scalar, offset), `amp` (scalar, attenuate), `spd` (scalar, offset), `clk` (scalar)

**Outputs:** `out` (points)

## Controls

shape selector (sin/saw/tri/sqr), frq knob (0.5–10, default 20), amp knob (default 100), spd knob (0–2×, default 50)

## How it works

- `clk` locks the phase advance to the clock tempo once 2+ ticks arrive; otherwise phase advances at the `spd` rate.
- `amp` uses attenuate CV (blue jack) — knob scales how much CV passes through.
- Fixed 64 sample resolution.
