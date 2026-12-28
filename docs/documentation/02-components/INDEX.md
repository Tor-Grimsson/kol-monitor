---
title: Components
type: index
status: active
updated: 2026-12-28
description: Per-group module reference — every module's purpose, ports, controls, and notes.
aliases:
  - components
tags:
  - project/kol-monitor
  - domain/modules
---

# Components

One doc per module group, and one per module in the folder of its group's name. Each module's doc has its picture and documents purpose, I/O ports, controls, and behavioural notes.

| Group | Documented modules |
|---|---|
| [[control\|control]] (L1) | Clock, ClockDivider, LFO, Envelope, Sequencer, Constant, Logic, Comparator, SampleHold, Pen, Joystick, Expression. |
| [[math\|math]] (L2) | Mult, Attenuator, VCA, Quad VCA, Switch, Quantizer, Relief, Colorize, Scale+Offset, Window, RingMod, Waveshaper, Delay, Reverb, Mixer, Maths, Filter, Transform, Magneto, Kaleidoscope, Shape from numbers, Numbers from shape, Matrix. |
| [[generators\|generators]] (L3) | RGBOscillator, Waveform, Wireframe, Noise, Ramp, LineGen, RadialGen, Rings, GenLofi, GenHifi, Dither, SVG, Life — plus the shared [[generators/hot-paths\|hot-path patterns]]. |
| [[display\|display]] (L4) | Scope, Expr Scope, Monitor, Output, Console, Recorder, and the shared [[display/draw-signal\|drawSignal]]. |
| [[raster\|raster]] | Rasterize, Input, Gen Picture, FX, Tape, Feedback, Mix, Color, Slit-Echo — and [[raster/raster-side\|what they share]]. |
| [[utility\|utility]] | Rack modules Patch, Power, Perf — plus [[utility/rack-parts\|rack parts]]: RackCase, RackRow, RackSlot, Module, JackSocket, PatchCableOverlay, `eurorack.js`. |
| [[case\|case]] | The rack case itself — grid, row heights, rails, panels, frame constants. |


**These docs are a summary.** The catalog of what actually exists is `src/modules/registry.js`; a module's real behaviour is its `src/modules/<group>/<Name>Module.jsx`. If a doc and the code disagree, the code wins and the doc is stale.
