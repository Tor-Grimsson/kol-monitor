---
title: api-and-checks
type: reference
status: active
updated: 2026-12-29
verified: 2026-10-22
description: The kol-monitor-api Worker (D1 library sync) and the repo's check, icon and profiling scripts.
aliases:
  - api-and-checks
tags:
  - project/kol-monitor
  - domain/tooling
  - provider/cloudflare
  - provider/vercel
sources:
  - api/wrangler.toml
  - api/schema.sql
  - api/src/index.js
  - src/hooks/librarySync.js
  - package.json
  - scripts/check-stages.js
  - scripts/check-module-inks.mjs
  - scripts/check-library-merge.mjs
  - scripts/check-fxr-patches.mjs
  - scripts/generate-icons.mjs
  - scripts/capture-perf.js
  - scripts/check-drawsignal-alpha.mjs
related:
  - "[[INDEX|operations]]"
  - "[[module-logistics|Module logistics]]"
---

# api-and-checks

The library API Worker and the small scripts beside the capture tools. The script is the contract; this is the lookup.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | The app AND the Worker, one command (`scripts/dev.mjs`, kol-fxr's): applies `api/schema.sql` to the local D1, starts the Worker on 8789 and Vite with `VITE_MONITOR_API=http://127.0.0.1:8789`. Ctrl+C stops both. A dev save never touches the live database. |
| `pnpm dev:app` | Vite alone, against the API `.env.local` names (the live one). |
| `pnpm api:dev` | Runs the Worker locally on port 8789 (`wrangler dev`; fixed per app: fxr 8787, mirror 8788, monitor 8789). Secret comes from `api/.dev.vars`. |
| `pnpm api:schema:local` | Applies `api/schema.sql` to the local D1 that `api:dev` uses. |
| `pnpm api:schema` | Applies `api/schema.sql` to the remote D1 `kol-monitor`. |
| `pnpm api:deploy` | Deploys the Worker to `monitor-api.kolkrabbi.io`. |
| `pnpm check` | Only the checks whose files changed since each last passed (`READS` in `scripts/check.mjs`). `pnpm check app stage` runs those by name, `--list` says what would run. `--all` runs every one and is his to ask for: lint, the data checks, the presets, the raster cases, the field, Docs, Home and the rails, the Stage, the rack kinds, Slit-Echo. |
| `node scripts/audit-modules.mjs [url]` | Measures every module: it loads, and each input, output and control does something. `--fps` times every module and preset, `--table` writes [[module-logistics\|module-logistics]]. About half an hour, so it is not in `pnpm check`. |
| `pnpm check:stages` | Asserts every port named in `src/data/stages.js` exists on its module. Exits 1 on a bad port. |
| `pnpm check:inks` | Counts raw colour literals in `src/modules`, split into chrome (themed panel) and canvas (exempt). `--list` prints each chrome hit as `file:line`. |
| `pnpm check:library-merge` | Assert check on the sign-in merge (local vs remote saves, tombstones, newest wins). |
| `pnpm check:fxr-patches` | A patch saved in kol-fxr opens here whole: every module, port, value, cable and cover, Raster's six modes, older versions, and what cannot be read is said. Runs on `scripts/check-fxr-patches.json`, taken from kol-fxr's code on 2026-12-29. |
| `pnpm icons` | Regenerates touch icons, the maskable icon and the OG images from `public/touch-icons/apple-touch-icon-dark.svg` and `public/svg/wordmark.svg`. |
| `pnpm exec node scripts/capture-perf.js [--patch <name>] [--seconds 3]` | CPU-profiles a rack patch via Puppeteer + CDP Profiler. Needs `pnpm build` first. |
| `node scripts/check-drawsignal-alpha.mjs` | Mock Canvas2D check of the drawSignal `globalAlpha` discipline. Silent exit 0 on pass. |

`capture-perf.js` and `check-drawsignal-alpha.mjs` have no `package.json` entry — run them directly.

## The API Worker

`api/` is `kol-monitor-api`, a Cloudflare Worker. The app deploys on Vercel and cannot hold a D1 binding, so this Worker sits beside it.

| Item | Value |
|---|---|
| Worker name | `kol-monitor-api` |
| Domain | `monitor-api.kolkrabbi.io` (custom domain route, DNS created on deploy) |
| D1 database | `kol-monitor`, bound as `DB` |
| Table | `documents` — `id`, `kind`, `name`, `spec`, `updated_at`, `deleted` (soft delete, tombstones kept) |
| Secret | `ADMIN_PASSWORD` — Cloudflare secret in production, `api/.dev.vars` locally |
| CORS | `ALLOWED_ORIGINS` var plus any `localhost` / `127.0.0.1` port |
| App env | `VITE_MONITOR_API` on Vercel; `.env.local` for a build without the dev script; `pnpm dev` sets it to the local Worker (its environment wins over `.env.local`). Unset → no Sign in, library stays in localStorage. |

### Routes

| Route | Does |
|---|---|
| `GET /api/documents` | Every row, tombstones included. The client merges, newest wins. |
| `PUT /api/documents/:id` | Upsert `{ kind, name, spec, updatedAt }`. An older put is a no-op. |
| `DELETE /api/documents/:id` | Tombstone: `deleted = 1`, `updated_at = now`. |
| `POST /api/session` | Basic auth in, `{ token, expiresAt }` out. 90-day token. |

Auth is `Basic admin:<password>` or `Bearer <token>`. The token is an HMAC keyed by `ADMIN_PASSWORD`, so rotating the password ends every session. The app stores the token, never the password.

The app calls the API only on explicit save, rename, duplicate, delete and sign-in. The draft autosave never reaches it.

### First deploy (rebuild steps)

Done 2026-10-15. Kept for a rebuild, from the `api/wrangler.toml` header:

1. `pnpm exec wrangler d1 create kol-monitor` — paste the returned `database_id` into `api/wrangler.toml`.
2. `pnpm api:schema` — creates the table on the real D1.
3. `pnpm exec wrangler secret put ADMIN_PASSWORD --config api/wrangler.toml`
4. `pnpm api:deploy` — publishes to `monitor-api.kolkrabbi.io`.
5. Set Vercel env `VITE_MONITOR_API=https://monitor-api.kolkrabbi.io`, then redeploy the app.

## Script outputs

| Script | Writes |
|---|---|
| `check:stages` | stdout only; exit code 0/1 |
| `check:inks` | stdout only. Ledger: `.kol/llm-plan/12-module-inks-audit.md`. |
| `check:library-merge` | stdout only |
| `check:fxr-patches` | stdout only |
| `icons` | `public/touch-icons/{apple-touch-icon-dark,icon-192,icon-512,icon-512-maskable}.png`, `public/og/` |
| `capture-perf.js` | `a_torg/performance/capture-<patch>-<ts>.json` + stdout summary. Uses `vite preview` on port 5180. |
| `check-drawsignal-alpha.mjs` | stdout only; throws on failure |
