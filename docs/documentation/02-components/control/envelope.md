---
title: Envelope
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: ADSR envelope generator with attack, decay, sustain, and release stages.
aliases:
  - envelope
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/EnvelopeModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Envelope

![[_assets/module-envelope.png]]

## What it does

ADSR envelope generator with attack, decay, sustain, and release stages. Attack, decay, and release range from 5ms to 2 seconds. Accepts both gate and trigger inputs. Cycle mode loops the envelope continuously for self-running modulation.

`EnvelopeModule.jsx`, 6HP, L1

```block module
envelope
```

## Ports

**Inputs:** gate (scalar), trig (scalar)

**Outputs:** out (scalar)

## Controls

A (default 10), D (default 30), S (default 70), R (default 50), cyc toggle, enable toggle

## How it works

Runs the KOL engine `createEnvelope()` from `@kolkrabbi/kol-hardware/signal`. A/D/R map 0-100 linearly to 0.005-2s; S is the held level 0-100. Gate rising edge starts Attack and holds Sustain until the gate drops, then Release. Trig rising edge fires a one-shot A→D→R. Cycle loops back to Attack from idle. Stage ramps are linear.
