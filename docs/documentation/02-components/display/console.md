---
title: Console
type: reference
status: active
updated: 2026-12-28
description: 4-channel mixer + integrated display canvas.
aliases:
  - console
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/ConsoleModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Console

![[_assets/module-console.png]]

## What it does

4-channel mixer + integrated display canvas. The biggest module in the rack. Per-channel fader + send 1/2 + mute, two send/return buses, master strip with level, sends and on/off.

`ConsoleModule.jsx`, 48HP, 3U

```block module
console
```

## Ports

**Inputs:** `a`, `b`, `c`, `d` (any) — channel inputs, `pen` (pen), `bgCV` (scalar, offset CV for the bg knob), `rtn1`, `rtn2` (any) — return inputs, `mstBg` (scalar, offset CV — used when `bgCV` is unpatched)

**Outputs:** `snd1`, `snd2` (any) — send buses, `out` (any) — the first unmuted channel with a signal, passed through for chaining (not the composite)

## Controls

- Per channel (×4): s1 knob, s2 knob, level fader, on toggle (mute)
- Send/return (×2): R1 / R2 enable toggle, return level knob
- Master: master s1, master s2, master fader, on/off toggle
- Canvas row: `bg` knob, `trails` knob — partial-alpha clear-fill (gamma-curved) for frame persistence, like Output's

## How it works

**Display behaviour:**
- Background fill every frame based on `bg` knob + CV (grey RGB) with optional trails alpha.
- Master canvas composites: 4 channels (skipping muted), each at `globalAlpha = lvl * masterLvl`, then each patched return at `max(send amounts) * rtnLevel * masterLvl`.
- `applyPen` captures this baseline alpha and restores it on `resetPen`, so pen opacity correctly multiplies into fader level — this was fixed in Phase 1 (§.kol/llm-plan/completed/perf-audit.md).

**Notes:**
- Per-channel 128-sample history for scalar traces.
- Each send output is the first unmuted channel with a non-zero send amount, scaled by that amount — not a sum of channels. Disabled (R1/R2 off) sends output nothing.
- Send-1 + Send-2 outputs are usable for external effect chains; returns come back into the master mix.
