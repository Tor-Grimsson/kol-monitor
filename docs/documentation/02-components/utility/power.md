---
title: Power
type: reference
status: active
updated: 2026-12-28
description: Master power rocker switch with an animated toggle indicator.
aliases:
  - power
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/utility/PowerModule.jsx
related:
  - "[[../utility|Utility components]]"
---

# Power

![[_assets/module-power.png]]

## What it does

Master power rocker switch with an animated toggle indicator. All-modules mute toggle enables or disables every module in the rack simultaneously. Controls the case-level power context shared across the system.

`PowerModule.jsx`, 4HP, 1U

```block module
power
```

## Ports

**Outputs:** none

## Controls

header toggle and rocker — case power (`useCasePower().setPower`); `MUTE` toggle — enable/disable all modules (`toggleAll`)
