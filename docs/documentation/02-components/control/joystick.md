---
title: Joystick
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Interactive XY touchpad (96x96) with a vertical slider for three-axis manual control.
aliases:
  - joystick
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/JoystickModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Joystick

![[_assets/module-joystick.png]]

## What it does

Interactive XY touchpad (96x96) with a vertical slider for three-axis manual control. Snap-to-center returns to midpoint on release. Outputs 3 independent bipolar scalars (A, B, C) centered at 0 in range -100..+100. A = vertical pad (up = positive), B = horizontal pad, C = vertical slider (up = positive). Axis assignment is preference-dependent.

`JoystickModule.jsx`, 12HP, 1U, L1

```block module
joystick
```

## Ports

**Inputs:** none

**Outputs:** `x`, `y`, `z` (scalar, bipolar −100..+100 centred at 0). Labelled **A** (`y`, vertical pad, up = +), **B** (`x`, horizontal pad), **C** (`z`, slider, up = +) in the UI. Port IDs are `x/y/z` so saved patches keep working.

## Controls

96×96 XY pad + vertical slider + snap-to-center toggle (default on), enable toggle

## How it works

Pointer drag sets internal 0-100 state; `process()` converts to bipolar `(value - 50) * 2`. Y-axis is inverted so up = positive. **Shift while dragging** locks to the axis that's currently further from centre (the perpendicular axis snaps to 50). Releasing Shift clears the lock so a fresh drag picks axis anew. On snap mode, release centres the pad and slider.
