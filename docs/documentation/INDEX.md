---
title: Documentation
type: index
status: active
updated: 2026-12-26
description: The synth's subject layer in numbered sections — overview, architecture, components, research.
aliases:
  - documentation
tags:
  - project/kol-monitor
  - framework/conventions
---

# Documentation

The subject layer — numbered, contiguous sections.

| Section | What's in it |
|---|---|
| [[00-overview/INDEX\|00 — Overview]] | Original vision, project descriptions, mixer predecessor, writing guidelines. |
| [[01-architecture/INDEX\|01 — Architecture]] | The seven build phases + repo conventions. |
| [[02-components/INDEX\|02 — Components]] | Per-group module reference: control, math, generators, display, raster, utility, case. |
| [[03-research/INDEX\|03 — Research]] | Eurorack/LZX source material, module audits, cookbook, war book. |
| [[04-open-field/INDEX\|04 — Open field]] | An alternative to the rack: modules placed freely on an open field. The demo, its keys, what is built and the references. |
| [[05-patches/INDEX\|05 — Patches]] | The shipped patches by kind, each drawn from `src/data/patches.js`. |

Repo machinery (the preview + video generators) is **not** a numbered section — it lives in the sibling [[../operations/INDEX|operations/]].

Load-bearing rules are not here either: they're in `.kol/llm-context/ARCHITECTURE.md`, outside this vault.
