---
title: Noise
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Multi-function noise and random signal utility.
aliases:
  - noise
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/NoiseModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Noise

![[_assets/module-noise.png]]

## What it does

Multi-function noise and random signal utility. Provides both pink and white noise outputs simultaneously. Built-in clock/random pulse generator running 0.1-20Hz. Sample-and-hold or track-and-hold mode with trigger input. Slew limiter with adjustable rate smooths any output. External clock input overrides the internal generator.

`NoiseModule.jsx`, 22HP, 1U

```block module
noise
```

## Ports

**Inputs:** `clk` (scalar) — external clock overrides the internal pulse; `trigIn` (scalar) — S&H trigger, normalled to the pulse; `shIn` (scalar) — S&H source, normalled to white noise; `slewIn` (scalar) — slew source, normalled to `hold`

**Outputs:** `pink`, `white`, `pulse`, `hold`, `slew` (scalar)

## Controls

pulse rate knob (0.1–20 Hz, default 50), clk/rnd flip toggle (regular or random pulse timing), smp/trk flip toggle (sample-on-edge or track-while-high), slew time knob (default 50)

## How it works

white noise = new random 0–100 every frame; pink = single-pole IIR `0.9 * prev + 0.1 * white`; S&H latches on trigger rising edge (or follows while high in track mode); slew is an exponential follower whose rate falls as slew time rises.
