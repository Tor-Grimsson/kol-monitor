# IdentityMarksMoveToKolIdentity — Monitor's identity files copied from `@kolkrabbi/kol-identity`, before 2027-01-04

**Staged:** 2026-12-05, from a kol-ds-ui session (plan-2026-12-05-brand-side-leaves-foundry-retires W5)
**Change:** one line in one file, one dependency

---

## The problem, in one case

The identity marks (99 SVGs, 77 PNGs, 11 ICOs and their tags; the folders `apps`, `brand`, `foundry`, `fxr`, `kol-ds`, `kolkrabbi`, `metric`, `mirror`, `monitor`, `r2b2`, `record`, `studio`, `workshop`) leave `@kolkrabbi/kol-icons` for `@kolkrabbi/kol-identity` 0.1.0, already published on npm from the kol-branding repo. Same files, same folders, byte for byte.

kol-icons keeps every identity name and its `./identity/*` export working as an alias until **2027-01-04**, then drops them, and there is no console warning meanwhile. After that date the folder `node_modules/@kolkrabbi/kol-icons/src/kol-icon-set-identity/` is gone, so `scripts/icons.mjs`, which runs on `postinstall`, fails on a missing file and the install with it.

- By name: `import { IconIdentity } from '@kolkrabbi/kol-identity'`, then `<IconIdentity name="monitor" size={24} />`. Same props and same markup as kol-icons' `IconLoader`/`Icon` for these names. (Monitor draws no mark by name today.)
- By path: `@kolkrabbi/kol-identity/svg/<folder>/<file>` with `?raw` or `?url` (was `@kolkrabbi/kol-icons/identity/<folder>/<file>`). A script reading from disk takes the package's folder, `node_modules/@kolkrabbi/kol-identity/src/kol-icon-set-identity/<folder>/`.

## The fix

**Dependency** (`package.json`, beside `"@kolkrabbi/kol-icons": "0.51.0"` at line 33):

```json
"@kolkrabbi/kol-identity": "0.1.0",
```

| File:line | Now | Replace with |
|---|---|---|
| `scripts/icons.mjs:8` | ``const SET = `node_modules/@kolkrabbi/kol-icons/src/kol-icon-set-identity/${ID}` `` | ``const SET = `node_modules/@kolkrabbi/kol-identity/src/kol-icon-set-identity/${ID}` `` |

**The bases' slots** (information; Monitor passes no mark name to a base today: the ContentCard at `src/pages/dev/CardFlipPage.jsx:30` and `:64` passes `mark={{ icon: 'nav-rack', ... }}`, an interface icon, not an identity name). The next publish has the bases take a mark as a node instead of looking one up, with the by-name forms as aliases until 2027-01-04. kol-component 0.408.0: `RailSwitcher mark` (a node, in place of `markIcon` with an identity name), ContentCard and ContentRow `variant="app"` `mark.icon` takes a node (a string identity name is the alias). kol-workshop 0.50.0: `ShellLayout siteMark` (the first wordmark, Kolkrabbi's) and `mark` (the second, the space's own), in place of the built-in wordmarks it drew from kol-brand. kol-framework 0.77.0: `PortalFooter mark`, in place of the zero-prop footer's `/identity/kolkrabbi/kolkrabbi-favicon.svg`. A mark passed to any of these is `<IconIdentity name="monitor" />`, not a name.

## Rejected alternative

Leaving it on the kol-icons alias: it works until 2027-01-04 and then breaks the install with no warning first. Copying the files in once and dropping the script: a bump should carry a changed mark.

## Definition of done

- [x] `grep -rn "kol-icon-set-identity\|kol-icons/identity" scripts src vite.config.js` returns only `@kolkrabbi/kol-identity` paths.
- [x] `pnpm icons` runs clean and copies the same files as before.


## Note — 2026-12-05, from kol-ds-ui: the window is closed

The identity set is gone from `@kolkrabbi/kol-icons` as of 0.81.0 (published 2026-12-05), not 2027-01-04. Monitor reads no mark by name today; its by-path read, `scripts/icons.mjs:8`, fails on the first kol-icons bump past 0.80.0 unless the fix above lands with it (monitor pins 0.51.0).

## ✅ RESOLUTION — 2026-12-26, kol-identity 0.1.0

`@kolkrabbi/kol-identity` 0.1.0 is a dependency and `scripts/icons.mjs:8` copies from its folder.

**Remainder here:** none.
