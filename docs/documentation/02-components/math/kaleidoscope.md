---
title: Kaleido
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Kaleidoscope mirror for points geometry.
aliases:
  - kaleidoscope
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/KaleidoscopeModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Kaleido

![[_assets/module-kaleidoscope.png]]

## What it does

Kaleidoscope mirror for points geometry. Replicates input shapes radially with alternating reflections. Segments knob sets 2-16 copies around center. Rotation, zoom, and radial offset shape the pattern. Animate toggle spins continuously with clock-resettable phase. Fold adjusts wedge angle. 3 CV inputs for dynamic modulation.

`KaleidoscopeModule.jsx`, 10HP, 3U, L2

```block module
kaleidoscope
```

## Ports

**Inputs:**
- `in` (points) — source geometry
- `clr` (color) — colour override
- `pen` (pen) — stroke style
- `clk` (scalar) — when patched, locks the animation rate to the clock period (`advanceClockSync`)
- `segCV / rotCV / zmCV` (scalar, offset) — CV for respective knobs

**Outputs:**
- `out` (points) — reflected geometry. Always `aspectLock: true` (required for isotropic instanced rotation).

## Controls

- `seg` (knob 0-100 → 2–16 segments, default knob 16) — number of radial segments.
- `rot` (0-100) — base rotation
- `zm` (knob 0-100 → 0.1–3.0, default knob 50) — input scale before reflection
- `ofs` (bipolar, default 0) — per-segment radial offset from centre
- `spd` (0-100) — animation speed (animates rotation when `ani` is on)
- `fold` (0.5–1.5) — Y-axis squish of the wedge
- `opa` (0-100) — output opacity
- `mir` (toggle) — alternate-segment mirror (off = pure rotation copies)
- `ani` (toggle) — auto-rotate
- `cut` (toggle) — clamp points to wedge boundary (preserves polygon closure for fill)
- `fil` (toggle) — solid fill

## How it works

- **Instanced rendering.** Emits one canonical wedge (geometry at identity, no rotation/mirror/offset) plus `signal.instances = [{rotation, mirror, offsetX}, ...]` — one instance per segment. `drawSignal` replays the whole draw N times with canvas transforms. ~N× cheaper per-vertex than computing every segment's points. See `.kol/llm-context/ARCHITECTURE.md §2` for the `instances` primitive.
- **Groups are kaleidoscoped too.** If the input signal carries `groups` (e.g. Magneto's wet trails), each group is independently converted to a canonical wedge; the shared `instances` array reflects them along with the dry. Kaleidoscope is the first math module that processes groups instead of just passing through.
- **Aspect-lock required.** Instance rotations assume `dw == dh`. Output forces `aspectLock: true`.
