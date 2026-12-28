---
title: drawSignal
type: reference
status: active
updated: 2026-12-28
description: Canvas2D drawing primitives dispatched by signal type.
aliases:
  - draw-signal
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/drawSignal.js
related:
  - "[[../display|Display modules (L4)]]"
---

# drawSignal

`drawSignal.js`

Canvas2D drawing primitives dispatched by signal type. All functions accept a pen object for line style control.

## Exported functions

`drawScalar(ctx, history, writeIdx, bufLen, x, y, w, h, pen, bipolar = false)`
- Rolling oscilloscope trace from ring buffer + reference line + numeric readout.
- Trace color: `#2ecc71` (green); bipolar places zero at mid-canvas.

`drawColor(ctx, signal, x, y, w, h, pen)`
- Fills an RGBA rectangle (2px inset).

`drawPoints(ctx, signal, x, y, w, h, pen)`
- With edges: wireframe segments between indexed vertex pairs.
- Without edges: continuous polyline through all points.
- Respects the full `points` signal shape (below).

`drawSignal(ctx, signal, x, y, w, h, history, writeIdx, bufLen, penSignal, bipolar = false)`
- Top-level dispatcher. Auto-detects signal type (`scalar`, `color`, `points`) and calls the matching draw.
- Extracts pen from penSignal if typed `pen`; otherwise uses `PEN_DEFAULTS`.

## Points signal shape — full field list handled by `drawPoints`

- `value: [{x, y}]` — primary vertex list (required)
- `edges: [[i, j]]` — optional index pairs for wireframe / fill
- `groups: [{pts, edges, color, opacity, fill, stroke}]` — per-group wireframes (Magneto's wet trails, future grouped producers)
- `instances: [{rotation?, mirror?, offsetX?}]` — **replay the whole draw N times with canvas transforms around the content centre**. Transform order on a point: mirror → translate(offsetX, 0) → rotate. Requires isotropic output (`aspectLock` / `aspectFill`). Used by Kaleidoscope — one canonical wedge × N segment instances is ~N× cheaper than emitting N rotated copies.
- `bg: {r, g, b}` — background fill colour
- `color: {r, g, b}` — primary stroke/fill colour override
- `opacity: 0..1` — signal-level alpha multiplier
- `strokeWidth` — overrides pen thickness
- `fill: true` — treat edges as closed polygon paths and fill
- `aspectLock: true` — letterbox to square (contain)
- `aspectFill: true` — crop to square (cover)
- `grid: true` — render 8-divisions grid overlay
- `axes: [{pts, color}]` — per-axis coloured lines (Gen 3D)

## Pen signal effect

- `thickness` — stroke lineWidth
- `cap` — lineCap style
- `opacity` — multiplies onto caller's baseline globalAlpha (captured in `ctx._baseAlpha` via `applyPen`, restored by `resetPen`). This is what makes Console's channel faders work correctly — the mixer pre-sets globalAlpha to `lvl * mst`, pen multiplies in, reset restores.
- `dash` — dash pattern length (0 = solid). `gap` sets gap, defaults to dash length.
- `fill: true` — override that flips stroke → fill across both top-level points AND every group (suppresses strokes).
- `lofi: > 50` — selects low-res draw variants (`drawScalarLofi`, `drawPointsLofi`).
- `color` — tint override (uses cached rgb-string on the color object).

## Rendering conventions

- `rgb(r,g,b)` strings are cached on the color object via `__rgbStr` / `__rgbHash` (invalidated by component hash). See `.kol/llm-plan/completed/perf-audit.md` §Post-audit.
- Instance loop wraps groups + axes so radial-symmetry modules get N× replay for free.
