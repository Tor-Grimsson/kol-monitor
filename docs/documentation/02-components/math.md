---
title: Math modules (L2)
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Signal layer 2 — routing, scaling, mixing, shaping, and time effects.
aliases:
  - math
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/
  - src/modules/registry.js
related:
  - "[[math/mult|Mult]]"
  - "[[math/attenuator|Atten]]"
  - "[[math/vca|VCA]]"
  - "[[math/quadVca|QVCA]]"
  - "[[math/switch|Switch]]"
  - "[[math/quantizer|Quantizer]]"
  - "[[math/ruttEtra|Relief]]"
  - "[[math/colorize|Colorize]]"
  - "[[math/scaleOfs|Scale/Ofs]]"
  - "[[math/window|Window]]"
  - "[[math/ringMod|Ring Mod]]"
  - "[[math/waveshaper|Waveshaper]]"
  - "[[math/delay|Delay]]"
  - "[[math/reverb|Reverb]]"
  - "[[math/mixer|Mixer]]"
  - "[[math/maths|Maths]]"
  - "[[math/filter|Filter]]"
  - "[[math/transform|Transform]]"
  - "[[math/magneto|Magneto]]"
  - "[[math/kaleidoscope|Kaleido]]"
  - "[[math/s2v|Shape from numbers]]"
  - "[[math/v2s|Numbers from shape]]"
  - "[[math/smx3|Matrix]]"
---

# Math Modules (L2)

Signal layer 2 -- connectivity and signal processing. Routing, scaling, mixing, shaping, time effects.

HP, U and descriptions come from `src/modules/registry.js`; ports and controls from each module's JSX.

All ports are scalar unless marked. Scalars are bipolar (−100..+100); gate/edge inputs read high when `> 0`.

```block modules
math
```
