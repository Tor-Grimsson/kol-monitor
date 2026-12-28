---
title: Logic
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Boolean logic processor for two inputs.
aliases:
  - logic
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/LogicModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Logic

![[_assets/module-logic.png]]

## What it does

Boolean logic processor for two inputs. 6 selectable modes: AND, OR, XOR, NOT, NAND, and NOR. An input over 0 is high. NOT reads input a alone. Output is strictly 0 or 100. Useful for combining gates and building conditional signal paths.

`LogicModule.jsx`, 8HP, 1U, L1

```block module
logic
```

## Ports

**Inputs:** a (scalar), b (scalar)

**Outputs:** out (scalar)

## Controls

mode selector (and, or, xor, not, nand, nor), enable toggle

## How it works

Inputs read high when `> 0`. Apply selected boolean op. Output = 100 (true) or 0 (false). `not` uses input a only.
