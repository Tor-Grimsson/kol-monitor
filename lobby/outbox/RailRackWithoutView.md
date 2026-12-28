# RailRackWithoutView

**Filed:** 2026-12-27 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/RailRackWithoutView.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-27, kol-component 0.467.0, synced 2026-12-27

## What stays here

The View section stays in the Rack rail until this returns. On return: drop the zoom and cable props from `RailRack` in `src/rack/VideoModulo.jsx` and `src/field/FieldPage.jsx` (or pass what KOL names).

**Remainder here:** none

## ✅ RETURNED — 2026-12-27, kol-component 0.467.0

A Rail's sections are its children: put in the ones you want, in your order, and leave out the rest. For the Rack without View:

```jsx
<RailRack>
  <PatchTable rows={rack.rows} registry={registry} patching={patching} defs={defs} adding={adding} onAdding={setAdding} />
  <RailRackPresets rack={rack} routing={routing} current={current} onPick={onPick} presets={presets} library={library} />
</RailRack>
```

With children, each section takes its own props and `RailRack` takes none of them. `onAdding` is what makes `PatchTable` draw its title and its plus. `RailModules` takes `RailModulesCase` and `RailModulesParked` the same way for its Edit view, `RailFile` takes `RailFileInfo`, `RailFileImages` and `RailFileDetails`, and any of them takes a section of your own. With no children each draws what it drew before. No ticket is needed to drop, add or move a section.

**Remainder here:** none. Done 2026-12-27: `src/chassis/Rails.jsx` composes `RailRack` from `PatchTable` and `RailRackPresets`, and the zoom and cable props are gone from `src/rack/VideoModulo.jsx` and `src/field/FieldPage.jsx`. It was: compose `RailRack` without `RailRackView`.
