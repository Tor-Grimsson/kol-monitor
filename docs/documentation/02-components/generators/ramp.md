---
title: Ramp
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: "Ramp and triangle waveform generator with 3 selectable shapes: up, down, and triangle."
aliases:
  - ramp
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/generators/RampModule.jsx
related:
  - "[[../generators|Generator modules (L3)]]"
---

# Ramp

![[_assets/module-ramp.png]]

## What it does

Ramp and triangle waveform generator with 3 selectable shapes: up, down, and triangle. Rate knob sweeps from 0.1 to 10Hz with CV input for modulated speed. Sync input resets the phase to zero on each trigger. Outputs a scalar signal cycling from 0 to 100.

`RampModule.jsx`, 6HP, 1U

```block module
ramp
```

## Ports

**Inputs:** `rst` (scalar) — rising edge resets phase; `rateCV` (scalar, offset)

**Outputs:** `out` (scalar, 0–100)

## Controls

shape selector (up/down/tri), rate knob (0.1–10 Hz, default 20)

## How it works

simple phase accumulator with shape transforms.
