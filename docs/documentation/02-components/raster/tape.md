---
title: Tape
type: reference
status: active
updated: 2026-12-28
description: Two second tape, four heads.
aliases:
  - tape
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/raster/TapeModule.jsx
related:
  - "[[../raster|Raster modules]]"
---

# Tape

![[_assets/module-tape.png]]

## What it does

A frame delay with four heads over a two second tape. The heads read at a quarter, a half, three quarters and the whole of Time; each has a level, a mode (play, hold, reverse, skip, pause) and a tint. Repeats puts the heads back on the tape. The tape wears: age, crinkle, clr, wow and spring. Hold stops the tape and keeps its picture going out. The face shows one group at a time.

```block module
tape
```

## Ports

**Inputs:** `in`, `m1`–`m4`

**Outputs:** `out`, `h1`–`h4`

## How it works

- Ring: 64 frames at 640×360, written 30 times a second, two seconds long.
- Heads read at 1/4, 2/4, 3/4 and 4/4 of Time. Modes: play, hold (keeps its frame), rev, skip (twice as far), pause.
- Hold stops the tape; its picture keeps going out.
- Eight tapes fit the 512 MB budget; a ninth says "out of video memory".
