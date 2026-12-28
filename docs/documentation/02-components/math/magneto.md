---
title: Magneto
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 4-head video echo / slit-scan / smear processor.
aliases:
  - magneto
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/MagnetoModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Magneto

![[_assets/module-magneto.png]]

## What it does

4-head video echo / slit-scan / smear processor. Time-based delay buffer (~2s window, FPS-independent). Three effect algorithms: echo (per-head multi-tap with full tape character), slit (vertex Y-band time-slicing approximation), smear (dense uniform 1-frame taps). Selectable palette (70s/neon/mono), head z-order (layer toggle), dry/wet z-layering (order toggle), per-head feedback or global transport (transportMode). Real tap-tempo with long-press mode-switch (splice/hold/quantize). Per-head individual outputs (h1-h4), inverted output (inv), personality scalar (exp).

`MagnetoModule.jsx`, 28HP, 3U, L2

```block module
magneto
```

## Ports

**Inputs:**
- `in` (any) — primary signal source
- `clr` (color) — dry colour override
- `clk` (scalar) — clock; modulates speed and resets tap phase
- `dryCV / spdCV / recCV / sclCV / ofsCV / cutCV / wowCV / sprng` (scalar, offset) — CV for respective knobs
- `rptCV` (scalar, attenuate) — knob scales the CV for repeats
- `pause / inf / rev / fwd / tap` (scalar) — transport CV gates (rising-edge triggers)
- `recGate` (scalar) — high records, low doesn't; overrides the record-arm default when patched
- `shift` (scalar) — rising edge toggles SHIFT heads

**Outputs:**
- `out` (points) — combined dry + wet (z-layering per `order` toggle)
- `wet` (points) — wet groups only
- `dry` (any) — input passthrough
- `inv` (points) — same as out, all colours negated `(1-r, 1-g, 1-b)`
- `exp` (scalar) — personality scalar pulsing at tap-tempo, scaled by head activity, damped by tape character
- `h1 / h2 / h3 / h4` (points) — per-head wet output (geometry + colour)
- `clk1 / clk2 / clk3 / clk4` (scalar) — per-head clock pulses (free-running at head delay rate)

## Controls

- `dry / wet` knobs — mix levels
- `spd/pitch` knob — playback rate (also set via tap-tempo)
- `rec lvl` knob — recording level. Green<60 = clean, yellow≥60 = overdrive (vertices scale outward), red≥90 = max. LED reflects active recording state (only lit when actually writing).
- `head 1–4` knobs + numbered LED + on/off toggle + dual-purpose IconButton (per-head fb when TRANSPORT=off, global transport action when TRANSPORT=on)
- `repeats` knob (1–8 echo count per head)
- `clr` knob — background hue (HSL, 0 = no bg)
- `age / crnk / wow / sprng` knobs — tape character (only used by echo mode)
- `scl` knob — composite scale (50 = 1.0×)
- `ofs` knob — playhead time offset
- `mode` toggle — echo / slit / smear (effect algorithm)
- `palette` toggle — 70s (RGB+amber) / neon (CMYK+white) / mono (4-step grey)
- `heads` toggle — even / triplet / shift (delay timing pattern)
- `layer` toggle — 1234 / 4321 / alt (head colour z-order within wet)
- `pan` toggle — LRLR / center / LRRL (head rotation direction sign)
- `order` toggle — wet (default) / mix (interleaved) / dry (primary on top, disco effect)
- `TRANSPORT` toggle — when ON, head IconButtons fire global transport (head 1=INF, head 2=REV, head 3=RESTART, head 4=PAUSE)
- `TAP` button — short-press: tap-tempo; long-press: cycle splice/hold/quantize. LED yellow blinks at current tempo (red mode), solid blue in select mode.

## How it works

- Time-keyed ring buffer (BUF_SIZE=120 slots, MAX_DELAY_SECONDS=2.0). Reads search backward by timestamp — FPS-independent.
- Reverse semantics in echo: read from opposite time-end (preserves musical reverse-iteration feel).
- Slit mode is a vector approximation of true raster slit-scan — uses Y-band vertex filtering. For true 2001-style slit, raster pipeline (Path B from `.kol/llm-plan/03-magneto-dev.md`) would be required.
- `pen.fill` overrides per-group fill flags through `drawSignal`'s groups branch — fill via Pen if you want filled trails regardless of mode.
