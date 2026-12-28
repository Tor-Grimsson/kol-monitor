# IdentitySetFromPackage — take your icons from kol-icons, draw nothing

**Staged:** 2026-10-28 · from a kol-ds-ui session
**Change:** `pnpm icons` copies the set out of the package; `generate-icons.mjs` and its sharp dependency retire
**Plan:** `~/dev/projects/kol-ds-ui/.kol/llm-context/plan-2026-10-28-identity.md` (W3)

---

## The problem, in one case
Every app drew its own app icon in its own repo with its own copy of fxr's `generate-icons.mjs`, so nobody saw the family side by side and Mirror's tile drifted small. The DS now owns every identity's set (kol-mirror's `AppIdentitySet` ticket, user 2026-10-28: *"the favicons have a system that needs to be reviewed as a set"*), rendered by one script and reviewed on `apps/identity` (ui.kolkrabbi.io/apps/identity, `pnpm identity` in kol-ds-ui).

## The fix
1. Bump to **kol-icons 0.50.0 · kol-component 0.308.0 · kol-shell 0.84.0 · kol-framework 0.60.0 · kol-brand 0.2.0** (kol-icons ≥0.50.0 is the one that matters).
2. Replace `scripts/generate-icons.mjs` with the copy (playbook: kol-ds-ui `docs/operations/07-apps-tier/10-save-to-home-screen.md` step 3), `ID = 'monitor'`:

```js
// scripts/icons.mjs — package.json: "icons": "node scripts/icons.mjs" (or as "postinstall", so a bump carries it)
import { cpSync, mkdirSync } from 'node:fs'
const ID = 'monitor' // the identity folder
const SET = `node_modules/@kolkrabbi/kol-icons/src/kol-icon-set-identity/${ID}`
for (const d of ['public/touch-icons', 'public/svg', 'public/og']) mkdirSync(d, { recursive: true })
for (const f of ['apple-touch-icon-dark.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) cpSync(`${SET}/${f}`, `public/touch-icons/${f}`)
cpSync(`${SET}/${ID}-favicon.svg`, 'public/svg/favicon.svg')
cpSync(`${SET}/og.png`, `public/og/${ID}.png`)
```

3. Retire `generate-icons.mjs`, the local app-icon/OG sources and the `sharp` devDependency to `_tmp/<date>-icons-from-package/`.

Your folder is `identity/monitor/`: the icon, `monitor-logomark`, `monitor-wordmark`, `monitor-favicon`, the app icon dark and light (`-app-icon`), the PNGs and `og.png` — the WORDMARK card your head links today (`og/monitor-wordmark.png`). Every PNG is pixel-identical to what `pnpm icons` renders today. Copy `og.png` to `public/og/monitor-wordmark.png` so the head tag stays, or point the tag at `og/monitor.png`.

A new or changed mark is still drawn here with `/app-icon`, then ticketed to kol-ds-ui; it comes back on the next bump.

## Definition of done
- [x] bumped; `pnpm icons` copies from the package; the head tags and manifest unchanged
- [x] generator, local sources and sharp in `_tmp/`
- [x] the copied files match what shipped before (or the change is on apps/identity)

## Resolution — 2026-10-28

Bumped kol-icons 0.51.0 · kol-component 0.308.0 · kol-shell 0.84.0 · kol-framework 0.60.0 · kol-brand 0.2.0 · kol-theme 0.194.0 · kol-media-client 0.7.0.

- `scripts/icons.mjs` copies `identity/monitor/` into `public/`; `pnpm icons` and `postinstall` both run it. It also copies `monitor-tile.svg` → `touch-icons/apple-touch-icon-dark.svg` (the manifest's `sizes: any` entry) and `og.png` → `og/monitor-wordmark.png`, so head tags and manifest are unchanged.
- `generate-icons.mjs`, the tile source SVG, `og/monitor.png|svg` and `og/monitor-wordmark.svg` → `_tmp/2026-10-28-icons-from-package/`; `sharp` removed.
- All four PNGs and the OG are pixel-identical to the previous ones; the favicon is byte-identical. `vite build` green, all files in `dist/`.
