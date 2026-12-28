---
title: Sequencer
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 32-step sequencer spread across 4 pages (A-D).
aliases:
  - sequencer
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/SequencerModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Sequencer

![[_assets/module-sequencer.png]]

## What it does

32-step sequencer spread across 4 pages (A-D). Buchla-style stepped faders with 10 snap positions per step. Each step has a 3-state gate toggle: on, skip, or off. Clock and reset inputs advance and restart the sequence. CV-controllable length from 1 to 32 steps.

`SequencerModule.jsx`, 16HP, L1

```block module
sequencer
```

## Ports

**Inputs:** clock (scalar), reset (scalar), lenCV (scalar, offset)

**Outputs:** out (scalar), gate (scalar)

## Controls

page select (A-D, 8 steps per page), length CV-knob (1-32, default 8), per-step fader (drag vertical, 10 stops), per-step 3-position gate toggle (on / skip / off) with LED, enable toggle

## How it works

Clock rising edge advances `(step+1) % length`, skipping steps set to skip; an `on` step fires a 30ms gate. Reset rising edge jumps to step 0. `out` = step fader position mapped to 0-100 (0 on an `off` step). `lenCV` offsets length by `cv/100 * 31`, clamped 1-32. Steps initialized random.
