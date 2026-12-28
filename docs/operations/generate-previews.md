---
title: generate-previews
type: guide
status: active
updated: 2026-12-28
description: Static PNG capture of module panels and patch rack views via Puppeteer.
aliases:
  - generate-previews
tags:
  - project/kol-monitor
  - domain/tooling
sources:
  - scripts/generate-previews.js
---

# generate-previews

Static PNG capture of module panels and patch rack views.

## Usage

```bash
pnpm generate-previews                        # all modules + patches
pnpm generate-previews --only kaleidoscope    # single module and/or patch by name
```

## Output

- `docs/documentation/02-components/_assets/module-{type}.png` — module panel screenshot, embedded in the module's doc
- `public/previews/patches/{name}.png` — rack view with cables

## How it works

1. Starts Vite dev server on port 5197, beside `pnpm dev`
2. Launches headless Chrome via Puppeteer
3. Modules: navigates to `/dev/capture?kind=module&type={type}`, captures `#capture-target`
4. Patches: navigates to `/rack/patch/{name}`, strips layout chrome, captures `[data-rack-view]`
5. Viewport: 3000x3000 @2x, transparent background

## --only flag

Filters both modules and patches by exact name match. Captures whichever exist (module, patch, or both).
