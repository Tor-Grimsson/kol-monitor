---
title: Slit-Echo
type: reference
status: active
updated: 2026-12-28
description: Analog TV emulator — the raster descendant of Magneto.
aliases:
  - slitEcho
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/SlitEchoModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Slit-Echo

![[_assets/module-slitEcho.png]]

## What it does

Analog TV emulator — the raster descendant of Magneto. Broadcast repeater chain with per-generation softening, vidicon persistence trails with howl-around spin, slitscan time displacement over 0.8 seconds, and an analog hacking layer: scanline skew, Paik wobbulator wave, vertical roll, chroma split, VHS dropout/tracking, CRT scanline dress, and trigger-kicked sync tear. All sections run simultaneously as knobs, like a real signal chain. It has one output, `out`, the picture it shows.

`SlitEchoModule.jsx`, 24HP, 3U

```block module
slitEcho
```

## Ports

**Inputs:** `in` (any signal or a picture), `pen` (pen), `trig` (scalar, panel label "tear" — sync tear kick), CV for knobs: `slt` (slit), `skw` (skew), `wob` (wob), `rll` (roll), `spl` (split) — all offset CV

**Outputs:** `out` (raster)

## Controls

- Row 1: `trail` (vidicon persistence), `echo` (repeater generations, 0–6 hops), `space` (frames between hops), `fade` (per-generation gain loss), `slit` (slitscan depth), `bands` (slitscan band count), h/v axis FlipToggle
- Row 2: `skew`, `wob`, `roll`, `split` (chroma), `spin` (bipolar, rotation inside the persistence loop), `crt` (scanlines + vignette), `vhs` (dropout + tracking band)

## How it works

- It runs on the raster engine as two passes: slitscan with the repeater chain and persistence, then the hack chain. The ring is 32 frames at 640×360, written 30 times a second; every delay is in seconds (the slit reaches 0.8 s back), so it looks the same at any frame rate.
- A `trig` rising edge kicks a 0.3s sync tear.
- `trail` and `spin` work since the move: on the 2D engine the live picture covered the persistence. The 2D engine is in `_local/retired/014-slit-echo-2d-engine/`.
- Design doc: `.kol/llm-plan/08-slit-echo-dev.md`.
