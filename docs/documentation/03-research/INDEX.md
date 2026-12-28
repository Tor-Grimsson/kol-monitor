---
title: Research
type: index
status: active
updated: 2026-08-12
description: Source material and audits behind the module set — LZX/eurorack reference, signal-flow theory, and point-in-time module surveys.
aliases:
  - research
tags:
  - project/kol-monitor
  - domain/modules
---

# Research

Where the module vocabulary came from, and what was surveyed along the way.

| Doc | What it covers |
|---|---|
| [[war-book\|war book]] | The comprehensive reference — LZX Gen3, Syntonie, Gleix, the wider video-synthesis community. |
| [[key-modules\|key modules]] | Module *types* in real video synthesis and what each is for. |
| [[signal-flow\|signal flow]] | How signal moves through a video-synth patch. |
| [[modulation-operators\|modulation operators]] | LZX Videomancer's 39 modulation operators in 7 categories. |
| [[cookbook\|cookbook]] | Classic patches, famous effects, recipes. |
| [[architecture-plan\|architecture plan]] | Early plan for how the app would be built. |
| [[module-reference\|module reference]] | 36 modules: real-world counterpart, our implementation, what works, what's broken. |
| [[module-audit\|module audit]] | Status of every module as of 2026-04-01. |

**Two of these are point-in-time.** `module-audit` and `module-reference` are snapshots — for what exists *now*, read `src/modules/registry.js` and [[../02-components/INDEX|02 — components]].
