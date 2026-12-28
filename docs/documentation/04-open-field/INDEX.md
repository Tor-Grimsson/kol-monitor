---
title: Open field
type: index
status: active
updated: 2026-12-26
description: An alternative to the rack — modules placed freely on an open field. Home of the idea, its references and what has been said about it.
aliases:
  - open-field
tags:
  - project/kol-monitor
  - domain/architecture
  - domain/research
related:
  - "[[../INDEX|Documentation]]"
---

# Open field

An alternative look for the rack: modules placed freely on an open field instead of in rows. The demo is built and sits beside the rack; the rack does not change. The working name is a placeholder.

| Page | What's in it |
|---|---|
| [[references\|References]] | The pictures and the link he gave, and what each shows. |

## Where to look

| What | Where |
|---|---|
| The page | `/field`, `/field/preset/<name>`, the Field row in the nav |
| The code | `src/field/` |
| The plan | `.kol/llm-plan/21-open-field-demo.md` |

## Keys

| Key | What it does |
|---|---|
| Drag a name | Moves the card. Its place is kept per patch. |
| Space + drag, wheel | Pan |
| Ctrl or Alt + wheel, pinch, `+` `-` `0` | Zoom |
| `[` and `]` | Left Rail, right Rail |
| Cmd + press a name | Picks the card for grouping (Shift is the cables' key) |
| `G` | Groups the picked cards into a unit |
| Double-click a unit's name | Enters the unit |
| `U`, or the trail at the top left | Leaves the unit |
| Shift + `G` | Takes a picked unit apart |
| The dot beside a jack or knob, inside a unit | Shows that part on the closed unit |

## What is built — 2026-12-26

- **The field.** Every preset opens as free cards with pan, zoom and the same cables. The engine is the rack's, untouched: all 43 presets load with the same modules and cables as on the rack.
- **The chassis.** KOL's editor shell with the two Rails, the tool dock and the output frame, on the Classic style. The output frame and the tool dock are the design system's `OutputFrame` and `ToolRail` since 2026-12-27, and a module's frame, body and closed unit are kol-hardware's `ModuleFrame variant="outline"`, `ModuleBody` and `ModuleUnit`.
- **One style.** Every card is an outline with its LEDs, no plate. Knobs, jacks and switches are the hardware parts drawn as outlines through their tokens.
- **Flexible bodies.** Twelve modules have a body sized to its content: clock, lfo, constant, attenuator, vca, mixer, noise, waveform, rgb, scope, monitor, output. The other 47 keep their rack face inside the outline.
- **Levels.** A unit holds a group and shows, closed, only the parts marked as shown; a cable to a part not shown ends on the unit's edge. Modules in a closed unit keep running. Units ride in the patch file as `units`.

## Not built

- Outline bodies for the other 47 modules.
- A closed unit shows parts only from modules that have an outline body.
- Inside a unit, a cable to a module outside it is not drawn.
- Whether the field runs lighter than the rack is not measured.
- Further out, noted only: monitor and mirror joined in this same look, math in monitor and raster effects in mirror (plan 21, W6).
