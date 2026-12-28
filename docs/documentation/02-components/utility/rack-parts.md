---
title: Rack parts
type: reference
status: active
updated: 2026-12-28
description: "The components and constants under src/modules/utility: case, panels, jacks, cables."
aliases:
  - rack-parts
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/utility/
related:
  - "[[../utility|Utility components]]"
  - "[[../case|Case & panel system]]"
---

# Rack parts

| File | Exports | What it is |
|---|---|---|
| `Case.jsx` | `RackCase` (default), `RackRow`, `RackSlot` | The case, its rows, a module's slot |
| `Module.jsx` | `Module` (default), `ModuleEditContext` | Thin wrapper: `ModuleFrame` fed the rack's edit context and case power |
| `JackSocket.jsx` | `JackSocket` (default) | Wiring seam over `@kolkrabbi/kol-hardware`'s jack |
| `PatchCableOverlay.jsx` | `PatchCableOverlay` (default) | SVG cables between jacks |
| `PatchModule.jsx` | `PatchModule` (default) | Patch rack module, 6HP 1U |
| `PowerModule.jsx` | `PowerModule` (default) | Power rack module, 4HP 1U |
| `PerfModule.jsx` | `PerfModule` (default) | Perf rack module, 4HP 1U |
| `eurorack.js` | constants + `hpToPx` | Grid dimensions |

## RackCase

`Case.jsx` (default export)

Outermost enclosure. Renders left/right side panels and a vertical column of RackRow children.

**Props:** `hp` — case width in HP (default `TOTAL_HP`, 104); its rows read it through context. `children` — RackRow elements

**Layout:** side panels are 24px wide, `bg-oq-12`, 4px radius, extending 3px above and below the rows. Rows stack with a 2px gap and 2px horizontal padding. No max-width — the case is as wide as its HP in px.

## RackRow

`Case.jsx`

Single horizontal row within the case. Renders top/bottom rails with screw-hole grid and a module slot area between them.

**Props:** `height` — `'1u'` or `'3u'` (default `'3u'`), `children` — RackSlot elements

**Size:** `hpToPx(caseHp)` wide, `ROW_HEIGHT[height]` tall — fixed px (3U 416, 1U 138.67), not `aspect-ratio`.

**Layers:**
- Z0: case background (`var(--kol-ctl-hw-case)`)
- Z1: top and bottom Rail components (visible in empty HP gaps), one hole per HP
- Z2: module panels (cover rails where present)

## RackSlot

`Case.jsx`

A module's place in a row. `hp` wide, the row's height. Paints nothing — the module inside is the panel.

**Props:** `hp` (default 8), `u` — `1` or `3` (default 3), `overflow` — let content run past the slot (edit-mode arrows), `style`, `children`

**Size:** `hpToPx(hp)` × `ROW_HEIGHT[u]`, `flexShrink: 0`, overflow hidden unless `overflow`.

## Module

`Module.jsx`

Front panel wrapper every rack module renders in. A thin wrapper over `ModuleFrame`: reads `ModuleEditContext` (edit mode, remove) and `useCasePower()` (case power) and passes them through with all its own props.

**Props:** same as ModuleFrame.

## ModuleFrame and ModuleLayout

From `@kolkrabbi/kol-hardware` since plan 20 (2026-12-26).

The front panel and the body layouts are the package's. `Module.jsx` feeds `ModuleFrame` the rack's edit context and the case's power. The local copies are in `_local/retired/002-module-parts/`.

## JackSocket

`JackSocket.jsx`

3.5mm eurorack jack. The wiring seam over `@kolkrabbi/kol-hardware`'s presentational `JackSocket`: drag-to-patch, the routing registry, the pending cable and cable visibility are this repo's, handed to the package as props.

**Props:**
- `type` — `'in'` or `'out'` (default `'out'`)
- `port` — port name string
- `moduleId` — owning module ID
- `signalRef` — ref to current signal value (for glow animation)
- `active` — whether a cable is connected
- `size` — default `'md'`
- `label`, `labelSize` (default `'xxs'`), `bg`

**Interaction:**
- Output jacks: pointerDown starts a pending connection; tapping the held output again cancels it
- Input jacks: a held cable lands here first; otherwise pointerDown on a connected input grabs the cable at its input end — release on a new input re-routes, on empty space or the same input disconnects
- Touch holds the cable between taps (`sticky`); mouse drags it
- Ignored while routing is locked

**Colour (from tokens):** primary inputs (no `cv` metadata) `--kol-ctl-signal-input`; `cv: 'attenuate'` inputs `--kol-ctl-cv-attenuate`; offset-CV inputs and all outputs `--kol-ctl-led-red`.

**Notes:** Registers the jack ring with the routing context (`registerJack`) for cable hit-testing; null on unmount unregisters.

## PatchCableOverlay

`PatchCableOverlay.jsx`

SVG overlay rendering catenary patch cables between connected jacks and a dashed preview cable while dragging.

**Props:** `containerRef` — ref to the scrollable case container, `cableVisibility` — `'on'`, `'trans'` (20% opacity), `'off'`, `cableLocked`, `onCableUnlock`

**Cable rendering:**
- Established connections: double stroke — `var(--kol-ctl-hw-shade)` 4px under a `var(--kol-ctl-cable)` 2.5px wire with drop shadow
- Pending connection: dashed `--kol-ctl-led-red` at 40%, 2px, follows pointer (hidden while locked)

**Catenary formula:** cubic bezier with sag = 30 + distance * 0.12, control points at 30%/70% horizontal

**Interaction:** holding Shift makes cables hit-testable — hover highlights white (and shows hidden cables), double-click removes the connection, click calls `onCableUnlock` when locked.

**Notes:**
- SVG sized to container scrollWidth/clientHeight, pointer-events: none except while Shift is held.
- Re-renders after connections change, and on scroll only while a cable is pending.
- Reads jack positions from routing context's `jackRefs` map via `getJackCenter()`, corrected for any CSS zoom on the container or an ancestor.

## eurorack.js (constants)

`eurorack.js`

Grid constants derived from eurorack spec.

| Constant | Value | Description |
|---|---|---|
| `HP_PX` | 16 | Pixels per HP |
| `TOTAL_HP` | 104 | Full row width in HP |
| `MIN_HP` | 2 | Minimum module width |
| `ROW_WIDTH` | 1664 | `TOTAL_HP * HP_PX`, px |
| `ROW_HEIGHT['1u']` | 138.67 | `ROW_WIDTH / 12`, px |
| `ROW_HEIGHT['3u']` | 416 | `ROW_WIDTH / 4`, px |
| `RAIL_HEIGHT` | 14 | Rail dead zone in px |
| `MODULE_PADDING` | 12 | Content padding inside rails |
| `ASPECT['1u']` / `['3u']` | `'12 / 1'` / `'4 / 1'` | Row aspect ratios — unused since the Module design dev tab was retired (2026-12-26) |
| `hpToPx(hp)` | `hp * 16` | HP to px conversion |
