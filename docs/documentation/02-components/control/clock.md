---
title: Clock
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Master tempo source for the entire patch.
aliases:
  - clock
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/ClockModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Clock

![[_assets/module-clock.png]]

## What it does

Master tempo source for the entire patch. BPM knob sweeps from 20 to 300. Run/stop toggle starts and halts the clock. 8 division outputs (d1-d8) emit 30ms gate pulses at progressively divided rates. Patch d1 for quarter notes or d8 for slow rhythmic triggers.

`ClockModule.jsx`, 4HP, L1

```block module
clock
```

## Ports

**Inputs:** none

**Outputs:** d1–d8 (scalar), labelled `1`, `1/2` … `1/8`

## Controls

run/stop flip toggle (with beat LED), BPM (20-300, default 120), enable toggle

## How it works

Phase accumulates at `bpm/60` per second. On phase wrap, each division counter increments; when counter `dN` reaches N, fire a 30ms gate (100) on `dN`. Stopped or disabled = all outputs null.
