---
title: Constant
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Outputs a fixed scalar value set by a single knob ranging from 0 to 100.
aliases:
  - constant
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/ConstantModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Constant

![[_assets/module-constant.png]]

## What it does

Outputs a fixed scalar value set by a single knob ranging from 0 to 100. Simple and essential CV source for patching constant values into any input. Use it to bias offsets, set thresholds, or hold a steady parameter.

`ConstantModule.jsx`, 4HP, 1U, L1

```block module
constant
```

## Ports

**Inputs:** none

**Outputs:** value (scalar)

## Controls

knob (0-100, default 50), enable toggle

## How it works

Output = knob value. No computation.
