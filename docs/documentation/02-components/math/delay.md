---
title: Delay
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Frame-based delay buffer holding up to 256 frames of history.
aliases:
  - delay
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/DelayModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Delay

![[_assets/module-delay.png]]

## What it does

Frame-based delay buffer holding up to 256 frames of history. Time, mix, copies (1-6), and feedback knobs each with CV input. On shapes the copies trail behind, each fainter than the last: Mix sets how strong they are and Feedback how fast they fade. On numbers Feedback gives cascading repeats that decay.

`DelayModule.jsx`, 6HP, 3U, L2

```block module
delay
```

## Ports

**Inputs:** in (any), tCV (scalar, offset), mCV (scalar, attenuate), cCV (scalar, offset), fCV (scalar, attenuate)

**Outputs:** out (matches input)

## Controls

time (default 50), mix (default 50), copy (default 30), fb (default 50)

## How it works

Time-keyed 256-slot ring buffer over a 2s window (FPS-independent). Base delay = 0.01-1.0s from `time`; copy N taps at `(N+1) * base`. Copies = `round(1 + copy/100 * 5)` (1-6). Scalar: dry/wet mix of feedback-weighted taps (`fb^(N+1)`). Points: merges dry (dropped at mix 100) with the delayed copies as trailing echoes, each a group at opacity `fb^(N+1) * mix`. Other types: single delayed tap. `input.groups` pass through unchanged (pass-through only — Delay doesn't transform geometry).
