---
title: generate-videos
type: guide
status: active
updated: 2026-10-22
description: MP4 capture of rack patches via CDP screencast plus ffmpeg.
aliases:
  - generate-videos
tags:
  - project/kol-monitor
  - domain/tooling
sources:
  - scripts/generate-videos.js
---

# generate-videos

MP4 video capture of rack patches via CDP screencast + ffmpeg.

## Usage

```bash
# Case view — full rack snapped top-left
pnpm generate-videos --patch init --duration 5

# Module focus — zoomed 2x, centered on specific module
pnpm generate-videos --patch init --focus mon1 --duration 5

# Batch — hardcoded showcase list (currently captures nothing, see Batch mode)
pnpm generate-videos --batch --duration 5
```

## Output

Single captures (`--patch`) are timestamped, never overwritten:

- `public/videos/{patch}/case-{timestamp}.mp4` — full case view
- `public/videos/{patch}/{moduleId}-{timestamp}.mp4` — focused module view

Batch captures use fixed names and overwrite on every run:

- `public/videos/{patch}/case.mp4` — full case view
- `public/videos/{patch}/output.mp4` — focused display module

## How it works

1. Starts Vite dev server on port 5179
2. Launches headless Chrome via Puppeteer
3. Loads patch at `/rack/patch/{name}`
4. Unmutes all modules (Cmd+M)
5. Hides `<nav>`. It also tries to hide `[data-modulo-sidebar]`, but nothing in `src/` sets that attribute, so that step does nothing
6. Positions view:
   - Case: snap position 7 (top-left), zoom 1x
   - Focus: zoom 2x (10 presses of `=`), snap position 5 (center)
7. Measures module bounding box via `[data-module-id]` elements
8. CDP screencast captures frames at real-time speed (no artificial delay)
9. ffmpeg crops to bounding box + padding, scales @2x with lanczos, encodes h264

## Viewport

- Case: 1920x1080, deviceScaleFactor 2
- Focus: 1920x1440, deviceScaleFactor 2

## Padding

One base pad of 24px around the measured bounding box:

- Crop origin: x − 48px (2× pad), y − 24px (1× pad)
- Crop size: width + 72px, height + 72px (3× pad each)
- Clamped to the viewport (1920 wide, 1080 or 1440 tall)

## Encoding

- Codec: libx264, CRF 18, preset slow
- FPS: calculated from actual frames captured / duration
- Output scaled @2x via lanczos filter

## Batch mode

The script carries a hardcoded showcase list (radial, modulator, magneto, genLofi, genHifi, consoleMixer, wireframe, dither, filter, life, lineGen, smx3, starter, kaleidoscope) and keeps only names that `/dev/capture?kind=list` reports. That list is the keys of `src/data/patches.js` minus `ref` and `empty` — today just `init`. None of the showcase names exist, so batch logs `not found in patches, skipping` for all 14 and writes no video.

When a listed patch does exist: case video + focused display module (first `mon*`, `out*`, or `rec*` id found).

## Dependencies

- puppeteer-core (uses system Chrome)
- ffmpeg (brew install ffmpeg)

## Known issues

- Batch captures nothing: its showcase list names patches no longer in `src/data/patches.js`
- Patches wider than 1920px at 1x zoom get right-side clipped (crop clamps to the viewport)
- Focus captures can fail when the module is off-screen after zoom
- A patch with no `mon*` / `out*` / `rec*` module gets no focused video in batch
- CDP screencast frame rate varies (~45-60fps depending on complexity)
