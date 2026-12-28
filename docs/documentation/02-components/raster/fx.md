---
title: FX
type: reference
status: active
updated: 2026-12-28
description: Four slots, twenty-one units, in a row, and nine memories.
aliases:
  - fx
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/FxModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# FX

![[_assets/module-fx.png]]

## What it does

A picture through four slots in order, each slot one effect with its own knobs. A slot whose knobs change nothing is skipped. The face shows one slot at a time. Four modulation inputs each point at one knob of any slot, with a depth.

```block module
fx
```

## Ports

**Inputs:** `in`, `m1`–`m4`

**Outputs:** `out`

## FX units

`src/raster/units/fx.js`. Each is one pass, but for Pixel Sort and Smear, which run several on a picture they keep. A unit at rest passes its input on untouched.

| Unit | Knobs |
|---|---|
| RGB Split | x, y |
| Edge Detect | thr, inv |
| Posterize | lvls |
| Mirror | axis |
| Threshold | level |
| Dither | cell, bias, mask (bayer, noise), color |
| ASCII | cell, gain, color |
| Analog TV | split, skew, roll, vhs, crt, wob, tear |
| Halftone | cell, gain, color, inv |
| Scanline | gap, dark, roll, glow |
| Refraction | amt, scale, flow |
| Slitscan | depth, bands, axis, trail, echo, space, fade |
| Smear | amt, fade (tenths of a second) |
| Pixel Sort | thr, dir (x, y), rate, hold |
| Displace | freq, oct, scale, seed, speed, kind (turb, fractal) |
| Slices | tile x, speed, dir (x, y, diag) |
| Glitch | slices, offset, speed, smooth, dir (x, y) |
| Morph | scale, speed, wave (sin, tri, sqr, saw), shift (none, x, y, diag) |
| Radial | radius, tile, speed, rot (cw, ccw) |
| Kaleido | segs, zoom, x, y, gap, speed, split |
| Breathe | type (scale, stretch, harm), speed, amt, ease, origin |

**Pixel Sort** sorts a little more each frame. `thr` is how bright a pixel must be to join a run, `rate` is passes a second (480 at the top, by the loop's time), `hold` is how long the kept picture sorts before the input is taken again; at full it is never taken again and the picture sorts to the end.

**Displace, Slices, Glitch, Morph, Radial, Kaleido and Breathe** are Mirror's halls, written for this engine. The tiled ones (Slices, Morph, Radial) repeat the picture past its edge; the others hold its last pixel. A speed at 0 is Mirror's Animate off.

Mirror's eight Displacement variants are eight settings of Displace:

| Variant | freq | oct | scale | seed | speed |
|---|---|---|---|---|---|
| Subtle Ripple | 5 | 1 | 10 | 1 | 0 |
| Medium Wave | 10 | 2 | 20 | 2 | 0 |
| Heavy Distortion | 20 | 3 | 40 | 3 | 0 |
| Fine Grain | 50 | 4 | 15 | 4 | 0 |
| Liquid Surface | 8 | 2 | 30 | 5 | 0 |
| Animated Turbulence | 10 | 2 | 25 | 6 | 60 |
| Extreme Warp | 30 | 4 | 60 | 7 | 0 |
| Glass Refraction | 15 | 3 | 35 | 8 | 0 |

**Memory.** The `mem` page of FX has nine memories. Each holds the four slots' units and knob values and is saved with the patch. A press loads one; `store`, then a press, stores what is on the slots now.
