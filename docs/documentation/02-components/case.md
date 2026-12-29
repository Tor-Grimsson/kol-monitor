---
title: Case & panel system
type: reference
status: active
updated: 2026-12-29
description: The eurorack grid: row heights, rails, module panels, case frame, and the constants behind them.
aliases:
  - case
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/utility/eurorack.js
  - src/rack/RackView.jsx
  - src/rack/RackViewport.jsx
related:
  - "[[utility|Utility components]]"
  - "[[utility/rack-parts|Rack parts]]"
---

# Case & Panel System

## Eurorack Grid

- **104 HP** total width per row
- **1 HP** = smallest unit of horizontal measure
- **2 HP** = minimum module width
- **1 HP = 16px** (`HP_PX`) — widths set via `hpToPx(n)`: `hp * 16`. A 104 HP row is 1664px.

## Row Heights (fixed px)

| Row | Height | Derived from |
|-----|--------|---------|
| 1U  | 138.67px | 12 : 1 against the 1664px row — ~1/3 the height of 3U |
| 3U  | 416px    | 4 : 1 against the 1664px row — standard module row |

Rows are a definite pixel height (`ROW_HEIGHT`), not `aspect-ratio` CSS — WebKit doesn't treat an `aspect-ratio` box as a definite height for its percentage-height children. The rack scales by zoom, not by reflow. The `ASPECT` constants remain only for the Module design dev tab.

## Rails

- One threaded hole per HP of the case (104 at the default width)
- Rail height: 14px
- Two rails per row: top and bottom
- Rails sit at **z-index 1**, behind modules (z-index 2)
- Background (empty case interior) at z-index 0
- Rails are visible in empty HP slots, hidden behind module panels

## Module Panels

Panels span the **full row height** including the rail zones. The panel face covers the rails — screws go through the panel into the rail.

### Dead Zone

The top and bottom 12px (`p-3`) of each panel overlap the rails (bottom is 8px on 1U panels). No controls, no content.

### Safe Zone

Everything between the dead zones. This is where knobs, jacks, screens, labels go. The `Module.jsx` wrapper (over `ModuleFrame.jsx`) handles this — the header sits at the top and children render inside the safe zone automatically.

## Case Frame

The case, its rows, the slots and the move keys are kol-hardware's `RackCase`, `RackRow`, `RackSlot` and `RackSlotArrows` (since 2026-12-26, as kol-fxr has them); the cable drawing is kol-hardware's `PatchCableOverlay`. The sizes below are what those parts draw.

- Side panels: `bg-oq-12`, 24px wide, rounded corners (4px)
- Side panels extend 3px above and below the row area
- 2px gap between rows (real-world tolerance)
- 2px padding between side panels and module area
- No max-width — the case is `hp × 16px` wide; the viewport pans and zooms it

## Constants

All values defined in `src/modules/utility/eurorack.js`:

```js
HP_PX = 16            // px per HP
TOTAL_HP = 104        // HP per row
MIN_HP = 2            // smallest module
ROW_WIDTH = 1664      // TOTAL_HP * HP_PX
ROW_HEIGHT['1u'] = 138.67   // ROW_WIDTH / 12
ROW_HEIGHT['3u'] = 416      // ROW_WIDTH / 4
RAIL_HEIGHT = 14      // px
MODULE_PADDING = 12   // px — dead zone (p-3)
ASPECT['1u'] = '12 / 1'     // unused since the Module design dev tab was retired (2026-12-26)
ASPECT['3u'] = '4 / 1'
hpToPx(hp)            // HP → px
```

## Moving the rack

`RackViewport` moves the rack with fingers, the trackpad or the wheel, and Space and drag.

| When | What happens |
|---|---|
| The movement starts | The viewport and the rack are measured once |
| While it moves | Only the rack's `transform` and the dot grid's background change. React does not render, nothing is measured or saved |
| During a pinch | The rack keeps its CSS `zoom` and is scaled as a picture, so it can be soft |
| It ends (fingers up, a cancelled touch, 150ms without a wheel) | The real `zoom` goes on, the cables are measured, and the place is saved once |
| The page is left in the middle | The last place is saved |

The keys and Create's zoom row go the same way in one step. `onZoomChange` reports the zoom when the movement ends.

## Component Hierarchy

```
VideoModulo.jsx                 — /rack page (src/rack/) in KOL's `EditorShell docked`: RailModules left (`[`), RailRack right (`]`, `H`), kol-shell's ToolRail
  └─ RackViewport               — pan, zoom, cables (PatchCableOverlay), the output frame (kol-shell's OutputFrame, fed by OutputPicture), `F` fps, `Z` fit height
       └─ RackView              — rows from rack state; right-click a module = ModuleMenu (open page, park, delete)
            └─ RackCase         — kol-hardware: rack frame (side panels, row container)
                 └─ RackRow     — kol-hardware: single row (rails, background, fixed px height)
                      └─ ModuleSlot — RackView's slot on kol-hardware's RackSlot and RackSlotArrows; each module is its own layer
                           └─ <Name>Module → Module → ModuleFrame — front panel (header, dead zone, safe zone)
                                └─ children — module content
```

## References

- Eurorack spec: [midisoft.de/EuroRackDimensions](https://www.midisoft.de/EuroRackDimensions/EuroRack_Dimensions.html)
- Intellijel 7U Performance Case used as visual reference
