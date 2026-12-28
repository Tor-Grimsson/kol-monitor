---
title: Recorder
type: reference
status: active
updated: 2026-12-28
description: Realtime + offline video recorder.
aliases:
  - recorder
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/display/RecorderModule.jsx
related:
  - "[[../display|Display modules (L4)]]"
---

# Recorder

![[_assets/module-recorder.png]]

## What it does

Realtime + offline video recorder. Captures patch output to WebM at selectable resolution (720p–2160p), aspect ratio (1:1, 3:5, 4:5, 9:16, 16:9, 5:3, 5:4), and frame rate (30/60). Live mode uses MediaRecorder + canvas captureStream; offline mode pauses the render loop and steps frame-by-frame for guaranteed-smooth output regardless of patch render cost.

`RecorderModule.jsx`, 20HP, 3U

```block module
recorder
```

## Ports

**Inputs:** `a`, `b`, `c`, `d` (any), `pen` (pen), `bg` (scalar, offset CV)

**Outputs:** none

## Controls

- Resolution selector (720/1080/1440/2160), FPS selector (30/60), Aspect selector
- Duration knob (1–60s, used by offline mode)
- Live/Render FlipToggle, REC button, STOP/CLR button, SAVE link
- Filename text input
- trails knob (same as Output — partial-alpha clear-fill for persistence; applies in both preview AND offscreen recording canvas so recordings match what you see)

## How it works

**Display behavior:**
- Preview canvas in module panel renders aspect-ratio-cropped view with dim outside crop and dashed border around the crop region.
- Hidden offscreen canvas at target resolution receives the same draw each frame; captured via captureStream (live) or stepped via render-loop control (offline).
