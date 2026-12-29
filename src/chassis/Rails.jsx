// The two Rails of every working screen (plan 21, 1.3; shared since plan 22, 3.2): KOL's `RailModules` and `RailRack`, on this repo's catalog, registry,
// routing, presets and saved patches. kol-fxr's `src/monitor/rack/RailModules.jsx` and `RailRack.jsx` are the same wiring.
import { useMemo } from 'react'
import { LabeledControlSection, PatchTable, RailModules as KolRailModules, RailRack as KolRailRack, RailRackPresets, useModal } from '@kolkrabbi/kol-component'
import { patches } from '../data/patches'
import { snapshotPatch, downloadPatch, loadPatchFile } from '../hooks/usePatchFile.js'
import { readUnits, writeUnits } from '../field/units.js'
import usePersistedState from '../hooks/usePersistedState'
import { useLibrary, removeFromLibrary } from '../hooks/useLibraryStore.js'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { MODULE_DEFS, CATEGORIES } from '../modules/registry'
import { offers, SIDE_WORDS } from '../modules/sides.js'
import { TOTAL_HP, hpToPx } from '../modules/utility/eurorack'
import { useModuleMenu } from '../rack/ModuleMenu.jsx'

/* `side`: the rack's; the Library lists what a rack of that side takes (plan 28, 6.3). The rest keep their def, for the Rack
   and Parked views, but stand in no category. The Stage gives none and lists all. */
export function RailModules({ side, caseHp = TOTAL_HP, onPark, onReturn, onDelete, ...props }) {
  const menu = useModuleMenu({ onPark, onReturn, onDelete })
  const defs = useMemo(() => Object.fromEntries(Object.entries(MODULE_DEFS).map(([type, def]) => [type, offers(side, type) ? def : { ...def, category: null }])), [side])
  return <KolRailModules caseHp={caseHp} totalHp={TOTAL_HP} defs={defs} categories={CATEGORIES} hpToPx={hpToPx} menu={menu} onReturn={onReturn} onDelete={onDelete} {...props} />
}

/* `fieldName`: the field's patch, whose units ride in the file; the rack has no units and leaves it out.
   The Rail's sections are its children (kol-component 0.467.0): the patch table and the presets, no View. */
export function RailRack({ fieldName, rack, routing, current, onPick, adding, onAdding }) {
  const { modulesRef } = useModuleRegistry()
  const modal = useModal()
  const patch = usePatchRouting()
  /* an input holds one cable, and the engine plays the last one listed; a patch may carry two (solarize), the table shows the one that plays */
  const patching = useMemo(() => ({ ...patch, connections: patch.connections.filter((c, i, all) => all.findLastIndex((o) => o.toModuleId === c.toModuleId && o.toPort === c.toPort) === i) }), [patch])
  const library = useLibrary()
  const [caseName] = usePersistedState('caseName', 'Untitled')
  const onExport = () => {
    const caseName = sessionStorage.getItem('caseName')?.replace(/^"|"$/g, '') || 'Untitled'
    const desc = sessionStorage.getItem('caseDescription')?.replace(/^"|"$/g, '') || ''
    const units = fieldName ? readUnits(fieldName) : []
    downloadPatch({ ...snapshotPatch(rack, routing?.connections || [], modulesRef, caseName, desc || undefined), ...(units.length ? { units } : null) })
  }
  const onImport = async () => {
    const patch = await loadPatchFile(modal)
    if (!patch) return
    if (patch.name) sessionStorage.setItem('caseName', JSON.stringify(patch.name))
    if (patch.description) sessionStorage.setItem('caseDescription', JSON.stringify(patch.description))
    if (patch.rows) rack.loadPreset(patch)
    if (patch.connections) routing?.loadPatch(patch.connections)
    if (fieldName) writeUnits(fieldName, patch.units || [], true)
  }
  return (
    <KolRailRack>
      {/* the rack's name, and whether it is Math or Raster */}
      <LabeledControlSection variant="editor" label={library.find((e) => e.id === current)?.name ?? current ?? caseName}
        end={<span className="kol-helper-10 text-meta">{SIDE_WORDS[rack.side]}</span>} />
      <PatchTable rows={rack.rows} registry={modulesRef} patching={patching} defs={MODULE_DEFS} adding={adding} onAdding={(v) => onAdding?.(v)} />
      <RailRackPresets rack={rack} routing={routing} current={current} onPick={onPick} presets={patches} library={library}
        onRemoveSaved={removeFromLibrary} onExport={onExport} onImport={onImport} />
    </KolRailRack>
  )
}
