---
title: Patch files
type: reference
status: active
updated: 2026-12-29
description: Import and Export. What a patch file holds, and how a patch saved in fxr comes into Monitor.
aliases:
  - patch-files
tags:
  - project/kol-monitor
  - domain/patches
sources:
  - src/hooks/readPatch.js
  - src/hooks/importPatches.js
  - src/hooks/usePatchFile.js
  - src/hooks/migratePatch.js
related:
  - "[[INDEX|Patches]]"
  - "[[../02-components/utility/patch|Patch]]"
---

# Patch files

A patch can leave Monitor as a file and come back as one. Monitor also reads the patches saved in fxr, where the rack stood until the end of 2026.

## Bring in a patch

1. On Home, press Import and pick one or more files.
2. If a file holds older versions, choose Import to keep them or Skip to leave them. Each becomes a save of its own, named with its date and time.
3. One patch opens at once. Several are listed under Saved.

| Import | Where | What it does |
|---|---|---|
| Home | Top bar | Makes a save of every patch in the files, with its cover, tags, note and dates |
| The rack | The Patch module's File tab, and Presets in the Rack rail | Puts one patch on the rack. It makes no save and keeps no cover |

Importing a file twice makes two saves. Nothing already saved is written over.

## The files it reads

| File | From | Holds |
|---|---|---|
| `monitor-<name>-<date>.json` | Export in Monitor, and in fxr | One patch, no cover |
| `<name>.kol.json` | Download on a patch in fxr's Home | One patch with its cover, tags and note |
| `fxr-patches.kol.json` | Download for Monitor in fxr | Any number of patches, each with its older versions |

## What Monitor says

| It says | Why |
|---|---|
| That file isn't a Monitor patch. | The file is damaged, or holds something else, such as a drawing |
| That file is from a newer fxr. Monitor can't read it. | The file's version is not 1 |
| Monitor has no module called ... It is not drawn. | The module and its values stay in the save. A new save made from the rack leaves its values out |
| Raster is now Rasterize and an effect module. Check its look. | The old Raster module left on 2026-12-28. Its mode, knobs and cables move to the two modules that took over; in feedback mode the zoom and turn have no place to go |
| 2 cables lead to a module that is not in the patch. | They stay in the save and carry nothing |
| The SVG "logo" is not in the file. Load it again. | An SVG module saves the name of its picture, not the picture. The shapes that come with Monitor load by themselves |
| Stars and folders stay in fxr. | fxr's files do not hold them. Said after every import from fxr's Home |
| This browser has no room left for that. Nothing was imported. | The library is this browser's storage, a few MB |

## The shapes, in code

`readPatches(text, fileName)` in `src/hooks/readPatch.js` returns `{ patches, bad, fxr }`. Every patch goes through `migratePatch`.

A patch is `{ name, caseHp, side, rows, connections, on, description? }`: a row is `{ height, modules: [{ type, id, offset, state? }] }` and a cable is `{ fromModuleId, fromPort, toModuleId, toPort }`.

fxr's two files wrap it in fxr's own library file:

```json
{ "page": "kol-design-editor", "version": 1, "spec": { "name": "", "mode": "monitor", "savedAt": 0, "updatedAt": 0, "thumb": "data:...", "patch": { "kind": "patch", "description": "", "data": {} } } }
```

```json
{ "page": "kol-fxr-patches", "version": 1, "files": [{ "spec": {}, "versions": [{ "id": "", "at": 0, "recordedAt": 0, "item": {} }] }] }
```

`spec` and `item` are the same library file. `pnpm check:fxr-patches` runs the reader on patches taken from fxr's code.
