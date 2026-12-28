---
title: Mult
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dual 1-to-4 signal splitter for distributing signals to multiple destinations.
aliases:
  - mult
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/math/MultModule.jsx
related:
  - "[[../math|Math modules (L2)]]"
---

# Mult

![[_assets/module-mult.png]]

## What it does

Dual 1-to-4 signal splitter for distributing signals to multiple destinations. Input 2 is normalled from Input 1 when unpatched. Provides 8 buffered outputs total (1a-1d, 2a-2d). An output takes any number of cables by itself, so this is only for keeping a patch tidy.

`MultModule.jsx`, 8HP, 1U, L2

```block module
mult
```

## Ports

**Inputs:** in1 (scalar), in2 (scalar)

**Outputs:** 1a, 1b, 1c, 1d, 2a, 2b, 2c, 2d

## Controls

none

## How it works

`1a..1d = in1`; `2a..2d = in2`, or `in1` when `in2` is unpatched. Signals pass by reference.
