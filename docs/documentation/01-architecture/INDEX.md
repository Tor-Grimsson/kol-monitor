---
title: Architecture
type: index
status: active
updated: 2026-08-12
description: The seven build phases of the modular video synthesizer, plus repo conventions.
aliases:
  - architecture
tags:
  - project/kol-monitor
  - domain/architecture
---

# Video Modulo — Architecture

Working plan for the modular video synthesizer. Each phase is a self-contained milestone.

## Conventions

- [[conventions|conventions]] — Asset locations, project boundaries, component ownership.

## Phases

1. [[phase-1-foundation|Foundation]] — Render loop, signal format, module registration **✓ Complete**
2. [[phase-2-control|Control Modules]] — Clock, LFO, envelope, sequencer **✓ Complete**
3. [[phase-3-generators|Generators]] — RGB oscillator, waveform, 3D wireframe **✓ Complete**
4. [[phase-4-display|Display]] — Monitor upgrade, OutputModule, scope trace **✓ Complete**
5. [[phase-5-patch|Patch & Play]] — Reference patch, PatchModule, initial connections **✓ Complete**
6. [[phase-6-raster|Raster Bridge]] — WebGL render target, first shader effect
7. [[phase-7-integration|Integration]] — Channel/mixer system, image/video input

## Module count

**59 registered modules** (2026-08-12): control 12 · math 22 · generators 14 · display 8 · utility 3. (Added 2026-08-12: Raster + Slit-Echo — last-stop pixel displays; Rutt/Etra — chainable scan processor; Colorizer — scalar→palette color.)

Counted from `src/modules/registry.js`, which is the catalog of record — this line is a snapshot, not the source. Per-module detail is in [[../02-components/INDEX|02 — components]].

## Reference

- [[../00-overview/base-architecture|Concept: Base Architecture]] — Original vision, layered signal model.
- [[../00-overview/video-synth-mixer-plan|Concept: Mixer Plan]] — Symphony mixer architecture (predecessor).
