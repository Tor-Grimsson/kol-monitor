---
title: Conventions
type: reference
status: active
updated: 2026-12-29
description: Project boundaries, asset locations, component ownership, and the repo's standing rules.
aliases:
  - conventions
tags:
  - project/kol-monitor
  - domain/conventions
---

# Conventions

## Project Boundaries

Monitor is a self-contained repo. It does not import source from any other repo.

Shared UI — components, shell, theme tokens, icons, the presentational jack — comes from the published `@kolkrabbi/*` packages (KOL: `kol-component`, `kol-shell`, `kol-framework`, `kol-theme`, `kol-hardware`, `kol-icons`, `kol-brand`, `kol-media-client`). Rack content — the case, rows, eurorack dimensions, modules — is Monitor's own and lives in this repo.

## Routes

| Path | Page |
|---|---|
| `/`, `/saved` | Home: Recents and Saved. kol-shell's `CatalogHome` beside KOL's `HomeRail`, files from `HomePage.jsx`. On mobile (`MobilePages.jsx`) `/` is KOL's `MobileHome`: Start (Math Rack, Raster Rack) over Recents; `/saved` is KOL's `MobileFiles` at My files |
| `/search` | Search results, a place on Home. On mobile a result is a row, as in Files |
| `/library`, `/library/module/:moduleType`, `/library/patch/:patchName` | Library (kol-shell's `CatalogHome`, the shipped patches and stages), beside Home's rail. A module's address lands on its page in the docs, `/docs/modules/<type>`; a patch's on its heading in the docs. On mobile `/library` is Files at its Library tab |
| `/patch/:id` | A patch in Work on mobile (`PatchPage.jsx`): KOL's `MobileWork` with the patch's live output, its modules as tabs and their controls as rows. What is changed is kept for the browser tab and goes along with Open in rack; the save itself is not touched. On a desk the address opens the rack |
| `/create` | Create (`CreatePage.jsx`) |
| `/rack`, `/rack/preset/:presetName`, `/rack/patch/:presetName` | The rack (`src/rack/VideoModulo.jsx`) |
| `/stage`, `/stage/:stageName` | Stage (`StagePage.jsx`) — a shipped stage by key, or a saved one by its library id (`usr-…`) |
| `/field`, `/field/preset/:presetName` | The open field (`src/field/FieldPage.jsx`) |
| `/settings` | Opens the Settings window over Home. Settings has no address of its own; content from `SettingsPage.jsx` |
| `/dev/capture` | Preview capture page (`dev/DevCapturePage.jsx`) — dev server only |

Routing is in `src/App.jsx`. The app stands on KOL's Chassis: `src/chassis/AppFrame.jsx` is the one frame, a layout route holding the switcher, the main menu, the Settings window, the shortcuts and command overlays and, on mobile, KOL's `PhoneLayout` with the places bar: Home, Files, Rack (a menu: Math Rack, Raster Rack, Stage, Field) and More (`MOBILE_PLACES` in `screens.js`). Mobile is KOL's one rule, `useMobile()` in code and `mobile:` or `desk:` in a class: under 768 wide, or a tablet held upright. Home, Saved, Search, the Library and its detail pages stand beside Home's rail and have no switcher; Create, the Rack, the Stage and the Field each stand in `src/chassis/WorkScreen.jsx`: `EditorShell docked` with the switcher at its left, and on mobile KOL's `MobileWork`: the work fills the screen behind a see-through top row (back, the name with `Math Rack` or `Raster Rack` under it, More) and the presses stand in the round bar at the foot, `PhoneNav`'s `tools`, in place of the places bar. The work opens under the top row (`--kol-mobile-work-top`) and goes behind it when moved, which the page says with `moved`; the output window stands in the room over the bar. A Rail opens there as the work's own Rail, one at a time. The work is `data-density="desk"`, so the modules keep their own sizes on mobile. No mobile margin or safe area is Monitor's own. `kol-ds-ui/tools/phone-check.js` counts 0 on Home, the Library, Create and the docs; on a patch it counts the modules cut by the edge of the canvas. The source for all of it is kol-ds-ui's `docs/documentation/04-compositions/29-chassis.md` and `10-products/02-chassis/`.

## Asset Locations

```
src/
  App.jsx                      — the routes
  chassis/                     — the app on KOL's Chassis: AppFrame (the frame), HomeRail (Home's rail), screens.js (the one list of screens, and mobile's places), moduleControls.js (a module's controls as rows, read from the face it draws and the names in `registry.js`), search.js (the one search), Rails, OutputPicture (which module's picture KOL's `OutputFrame` shows), useRailsOpen, WorkScreen (the frame of the four working screens, with the dock, kol-shell's `ToolRail`)
  field/                       — the open field
  main.jsx                     — entry
  rack/                        — the rack page in KOL's chassis (its Rails, dock and output frame are in `src/chassis/`): VideoModulo, RackViewport, RackView, ModuleMenu (right-click: open, park or delete), ModuleSearch
  hooks/                       — signals.js, useModuleRegistry, usePatchRouting, useRenderLoop, useRackState/useRackContext, useCasePower, useLibraryStore + librarySync, usePatchFile, readPatch + importPatches (patch files, Monitor's and fxr's), patchEdits (what Work changed in a patch), …
  modules/
    registry.js                — MODULE_DEFS: every module's component, hp, u, category, label, description, controls
    control/                   — L1: Clock, ClockDivider, LFO, Envelope, Sequencer, Constant, Logic, Comparator, SampleHold, Pen, Joystick, Expression
    math/                      — L2: Mult, Attenuator, VCA, QuadVCA, Switch, Quantizer, RuttEtra, Colorizer, ScaleOffset, Window, RingMod, Waveshaper, Delay, Reverb, Mixer, Maths, Filter, Transform, Magneto, Kaleidoscope, S2V, V2S, SMX3
    generators/                — L3: RGBOscillator, Waveform, Wireframe, Noise, Ramp, LineGen, RadialGen, ModulatorGen, GenLofi, GenHifi, Dither, SVG, Life
    display/                   — L4: Scope, Oscilloscope, Monitor, Raster, SlitEcho, Output, Console, Recorder, drawSignal.js, recordLive.js, recordOffline.js
    utility/                   — Module, JackSocket, PatchCableOverlay (routing over kol-hardware's drawing), eurorack.js, and the Patch / Power / Perf modules
    parametric/                — panel controls: seams over kol-hardware: Knob, Fader, LabeledJack
  pages/                       — Home, Library, MobilePages (Home and Files on mobile), files.jsx (the lists and menus both share), PatchPage (Work on mobile), ModuleDetail, PatchDetail, Create, Stage, Settings; dev/ (dev-only tabs + capture)
  stage/                       — Stage page parts: canvas, dock, monitor (the screen on a hairline with no plate, an in and an out jack under it), params (the stage cv faders module, docked in the module row or floating, + the mark list), pan-zoom
  data/                        — patches.js (rack presets), stages.js (stage presets), shortcuts.js
  components/                  — FpsChip (a seam over KOL's, `F` on the rack and the stage), ModulePreview and PatchPreview (the dev capture page)
  walkthrough/                 — walkthrough illustrations
  styles/                      — repo CSS on top of kol-theme
api/                           — kol-monitor-api (library sync)
```

## Rules

- **New modules** go in their category folder under `src/modules/` and get an entry in `registry.js`
- **New hooks** go in `src/hooks/`
- **UI primitives** (jack sockets, patch cables, the case) go in `src/modules/utility/`; panel controls in `src/modules/parametric/` — they belong to this project
- **Retired code** moves to `_local/retired/`, never imported by active code
- **No shared source** with other repos — only the published `@kolkrabbi/*` packages

## Documentation

```
docs/
  documentation/
    00-overview/               — original vision, project descriptions, mixer predecessor, writing guidelines
    01-architecture/           — this folder: build phases + conventions
    02-components/             — module reference: a doc per group, a doc per module in its group's folder
    03-research/               — eurorack/LZX research, module audits, cookbook, war book
  operations/                  — repo machinery: preview + video generators, API
```
