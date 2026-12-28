---
title: Expr Scope
type: reference
status: active
updated: 2026-12-28
description: Expression-driven oscilloscope.
aliases:
  - oscilloscope
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/OscilloscopeModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Expr Scope

![[_assets/module-oscilloscope.png]]

## What it does

Expression-driven oscilloscope. Owns its signal source so it can sample forward in time and render the future curve before the playhead reaches it.

`OscilloscopeModule.jsx`, 28HP, 3U, L4

```block module
oscilloscope
```

## Ports

**Inputs:** a (scalar), b (scalar), rst (scalar)

**Outputs:** out (scalar)

## Controls

expression text input (default `wave(t)`), Ex dropdown (examples), Ref dropdown (waves/functions/variables/curves/range/speed/tips), Fit / Polarity (UNI ↔ -/+) / Reset buttons, Min/Max/Sec/Ofs number fields.

## How it works

**Visual:**
- Red dashed reference lines at the current Min/Max values with labels on the right.
- Gray grid lines at actual min/mid/max of the curve with labels on the left.
- Ghost future curve (faint white line).
- Teal playhead line `rgba(45,212,191,0.4)`.
- Bold teal live trace `#2dd4bf` up to the playhead.
- Teal value dot at the current sample.
- Default window: 5 seconds (wraps), range: 0 to 100 (unipolar). Polarity toggle flips Min to -100 for bipolar.

**Process:** Compiles the expression with `compile(expr, ['a', 'b'])`. Each frame, reads CV inputs `a` and `b`, evaluates `fn(t, frame, vmin, vmax, bus)`, emits the scalar on `out`. Canvas rAF loop samples the function at every x-pixel forward in time to draw the future curve. `rst` rising edge resets t. Playhead clock falls back to `performance.now()` when the rack render loop isn't driving the module (preview / capture contexts), so the scope animates in screenshots. Number fields live-commit on every keystroke; dropdowns replace the current expression on selection.

**Empty-expression passthrough:** When the expression text is empty (or fails to compile), the canvas draws a 400-sample rolling history of input A as a trace. Output `out` becomes a passthrough of input A. Placeholder text reads "empty = passthrough input A". Useful for using Scope+ as a regular oscilloscope without writing an expression.
