---
title: QVCA
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: 4-channel polymorphic voltage-controlled amplifier modelled on the Intellijel Quad VCA.
aliases:
  - quadVca
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/QuadVCAModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# QVCA

![[_assets/module-quadVca.png]]

## What it does

4-channel polymorphic voltage-controlled amplifier modelled on the Intellijel Quad VCA. Each channel has a CV attenuverter (bipolar), response curve knob (linear to cubic blend), boost switch (allows gain above unity), and level knob. Works on scalar and points signals: scalar values are multiplied, points signals get their opacity scaled. Unpatched outputs sum into the next channel, so patching only out 4 gives a 4-channel mix. CV1 normalises to CV2/3/4 when those are unpatched, and an input with no cable takes the signal of the channel before it.

`QuadVCAModule.jsx`, 16HP, 3U, L2

```block module
quadVca
```

## Ports

**Inputs:** in1–in4 (any), cv1–cv4 (scalar)

**Outputs:** out1–out4 (matches input)

## Controls

per channel: CV attenuverter (bipolar, default 0), curve (0-100, default 0), boost flip toggle, level (0-100, default 0); per-channel signal LED

## How it works

`raw = level/100 + atten/100 * cv/100`; `gain = clamp(lerp(raw, raw³, curve/100), 0, boost ? 2 : 1)`. Scalar is multiplied; points/pen opacity and color alpha are scaled. Unpatched `cvN` and `inN` inherit the last patched one above. Unpatched `outN` sums into `out(N+1)` (scalars add, points merge as groups, colors add clamped; mixed types: points wins).
