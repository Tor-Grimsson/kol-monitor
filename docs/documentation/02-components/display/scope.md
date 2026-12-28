---
title: Scope
type: reference
status: active
updated: 2026-12-28
description: 2-channel oscilloscope.
aliases:
  - scope
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/ScopeModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Scope

![[_assets/module-scope.png]]

## What it does

2-channel oscilloscope. Compact scalar/signal monitor; smaller than Monitor. 128-sample ring buffer per channel.

`ScopeModule.jsx`, 16HP, 1U

```block module
scope
```

## Ports

**Inputs:** `a`, `b` (any), `pen` (pen)

**Outputs:** `a`, `b` (any) — pass-through

## Controls

split/overlay FlipToggle (dual-channel layout mode), unipolar/bipolar FlipToggle

## How it works

Scalar inputs render as rolling oscilloscope traces; points as wireframe/polyline; color as filled rect. Bipolar display puts zero at mid-canvas and sweeps [−100, +100].
