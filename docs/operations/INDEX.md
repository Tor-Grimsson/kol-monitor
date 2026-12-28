---
title: Operations
type: index
status: active
updated: 2026-12-28
description: Repo machinery — the Puppeteer capture scripts, the library API Worker, and the check scripts.
aliases:
  - operations
tags:
  - project/kol-monitor
  - domain/tooling
---

# Operations

Repo machinery. Not part of the synth's subject — a sibling of [[../documentation/INDEX|documentation/]], never a numbered section inside it.

| Doc | What it covers |
|---|---|
| [[generate-previews\|generate-previews]] | Static PNG capture of module panels and patch rack views. |
| [[generate-videos\|generate-videos]] | MP4 capture of rack patches via CDP screencast + ffmpeg. |
| [[api-and-checks\|api-and-checks]] | The `kol-monitor-api` Worker (D1 library sync) and the check, icon and profiling scripts. |
| [[module-logistics\|module-logistics]] | Every module measured and read: does it load, does each input, output and control do something, how fast it is, what is wrong with it. |

All are driven from `scripts/` or `api/`, most exposed as `package.json` scripts. The doc describes intent; the script is the contract.
