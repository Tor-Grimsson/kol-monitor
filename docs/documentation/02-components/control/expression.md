---
title: Expr
type: reference
status: active
updated: 2026-12-28
verified: 2026-10-22
description: Dual expression generator.
aliases:
  - expression
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/control/ExpressionModule.jsx
related:
  - "[[../control|Control modules (L1)]]"
---

# Expr

![[_assets/module-expression.png]]

## What it does

Dual expression generator. Each row takes a math expression evaluated per frame as a signal source. Helpers: wave(x), saw(x), tri(x), pulse(x,w), bell(x), step(x,n), rand(), ease(x,c), exp(x), log(x). Variables: t (seconds), f (frame), PI, PHI. CV inputs a and b are available by name inside the expression for cross-modulation. Reset input zeroes the time reference on a rising edge; clock input sets the time rate to the clock tempo.

`ExpressionModule.jsx`, 20HP, L1

```block module
expression
```

## Ports

**Inputs:** a (scalar), b (scalar), clk (scalar), rst (scalar)

**Outputs:** out1 (scalar), out2 (scalar)

## Controls

expr1 (text), expr2 (text)

## How it works

**Expression context:**
- Variables: `t` (seconds since last reset, or clock periods when `clk` is locked), `f` (frame counter), `a`, `b` (readScalar of CV inputs), `min`/`max` (−100 / +100)
- Math: `sin`, `cos`, `abs`, `floor`, `ceil`, `round`, `sqrt`, `pow`, `PI`, `PHI`
- Helpers: `wave(x)`, `saw(x)`, `tri(x)`, `pulse(x, w)`, `rand()`, `ease(x, c)`, `bell(x)`, `exp(x)`, `log(x)`, `step(x, n)` — all span the caller's `[min, max]` range. With `min=-100, max=100` a helper oscillates -100..+100; with `min=0, max=100` it oscillates 0..100.

**Process:** Each expression compiles via `compile(expr, ['a', 'b'])` to a function `(t, f, min, max, { a, b }) => value`. Per frame, both are evaluated with current t/f/bus; output is wrapped in `scalar()` which clamps to [-100, 100]. `t` advances at 1 per second free-running; with `clk` patched and locked it advances 1 per clock period (tempo-locked). `rst` rising edge resets `t` to 0 and `f` to 0. Text inputs commit on Enter or blur. Empty expression emits null (no output signal).
