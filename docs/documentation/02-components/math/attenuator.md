---
title: Atten
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 4-channel attenuverter with cascading signal flow.
aliases:
  - attenuator
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/AttenuatorModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Atten

![[_assets/module-attenuator.png]]

## What it does

4-channel attenuverter with cascading signal flow. Each channel has a level knob (0-100%) and a unipolar/bipolar toggle for inversion. Cascading means an unpatched input inherits from the channel above, and channel a with no cable is a steady 100. Essential for scaling, inverting, and combining CV signals before they reach their destination.

`AttenuatorModule.jsx`, 26HP, 1U, L2

```block module
attenuator
```

## Ports

**Inputs:** a, b, c, d (scalar)

**Outputs:** a, b, c, d (scalar)

## Controls

per channel: level knob (0-100, default 0), uni / -/+ flip toggle (default uni)

## How it works

Uni: `out = in * lvl/100`. Bipolar: `out = in * (2*lvl/100 - 1)` (0 = invert, 50 = zero, 100 = unity). Unpatched input inherits the previous channel's output; channel a is normalled to 100.
