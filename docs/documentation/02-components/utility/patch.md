---
title: Patch
type: reference
status: active
updated: 2026-12-29
description: Save/load/clear patch presets, and export/import patch files.
aliases:
  - patch
tags:
  - project/kol-monitor
  - domain/modules
sources:
  - src/modules/utility/PatchModule.jsx
related:
  - "[[../utility|Utility components]]"
  - "[[../../05-patches/patch-files|Patch files]]"
---

# Patch

![[_assets/module-patch.png]]

## What it does

Save/load/clear patch presets, and export/import patch files.

`PatchModule.jsx`, 6HP, 1U

```block module
patch
```

## Controls

**Tabs:** `Preset`, `File`

**Preset tab:** dropdown (built-in presets from `src/data/patches.js`, then your saved patches from the library), Load, Save, Clear, current cable count
- `Load` — loads the selected preset or saved patch: rows via `rack.loadPreset()` when present, connections via `routing.loadPatch()`
- `Save` — snapshots the rack + connections into the library (`addToLibrary` in `useLibraryStore`), named after the case; signed in, it syncs to the API
- `Clear` — confirms in a modal, removes all connections, resets to `'init'`

**File tab:**
- `Export` — downloads the patch as `monitor-<name>-<date>.json` (`savePatchFile`)
- `Import` — puts a `.json` patch file on the rack (`loadPatchFile`): name, description, rows and connections. It makes no save, so a cover in the file is not kept. To bring in a save with its cover, or several, use Import on Home: [[../../05-patches/patch-files|Patch files]]

## How it works

**Props:** `id` (default `'patch1'`)
