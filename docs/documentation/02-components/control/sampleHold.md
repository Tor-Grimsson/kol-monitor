---
title: S&H
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Samples the input signal on each trigger rising edge and holds the captured value until the next trigger.
aliases:
  - sampleHold
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/SampleHoldModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# S&H

![[_assets/module-sampleHold.png]]

## What it does

Samples the input signal on each trigger rising edge and holds the captured value until the next trigger. Slew knob adds smooth glide between sampled values for portamento-style transitions. Pairs well with noise or LFO sources for stepped random modulation.

`SampleHoldModule.jsx`, 6HP, 1U, L1

```block module
sampleHold
```

## Ports

**Inputs:** in (scalar), trig (scalar)

**Outputs:** out (scalar)

## Controls

slew (0-100), enable toggle

## How it works

On trig rising edge (>50), latch current value of `in`. Slew=0: output snaps to held value. Slew>0: output glides toward held value at rate `dt * (10 - slew/10)`.
