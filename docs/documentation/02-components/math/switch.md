---
title: Switch
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dual CV-controlled A/B signal switch.
aliases:
  - switch
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/SwitchModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Switch

![[_assets/module-switch.png]]

## What it does

Dual CV-controlled A/B signal switch. When CV is positive (> 0), output selects input B; otherwise it selects input A. Works with any signal type including scalars, colors, and points. Useful for alternating between two sources rhythmically or conditionally.

`SwitchModule.jsx`, 10HP, 1U, L2

```block module
switch
```

## Ports

**Inputs:** a1 (any), b1 (any), cv1 (scalar), a2 (any), b2 (any), cv2 (scalar)

**Outputs:** out1 (any), out2 (any)

## Controls

none

## How it works

`outN = cvN > 0 ? bN : aN`
