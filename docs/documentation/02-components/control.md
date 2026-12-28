---
title: Control modules (L1)
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Signal layer 1 — timing, modulation, gating, sequencing. Pure JS math, scalar output.
aliases:
  - control
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/
  - src/modules/registry.js
related:
  - "[[control/clock|Clock]]"
  - "[[control/clockDiv|Clk Div]]"
  - "[[control/lfo|LFO]]"
  - "[[control/envelope|Envelope]]"
  - "[[control/sequencer|Sequencer]]"
  - "[[control/constant|Constant]]"
  - "[[control/logic|Logic]]"
  - "[[control/comparator|Comparator]]"
  - "[[control/sampleHold|S&H]]"
  - "[[control/pen|Pen]]"
  - "[[control/joystick|Joystick]]"
  - "[[control/expression|Expr]]"
---

# Control Modules (L1)

Signal layer 1 -- pure JS math, scalar output. Timing, modulation, gating, sequencing, visual style.

HP, U and descriptions come from `src/modules/registry.js`; ports and controls from each module's JSX.

All ports are scalar unless marked. Scalars are bipolar (−100..+100); gate/edge inputs read high when `> 0` unless noted.

```block modules
control
```
