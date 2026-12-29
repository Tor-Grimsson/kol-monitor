// VideoModulo — the Rack screen (plan 22, 3.1): the rack in KOL's chassis. The left Rail is where you are (the module
// catalog, the patch's modules, the case), the right Rail is settings (view, patch table, presets), the dock holds the
// rack's keys, the output frame its picture. kol-fxr's `src/monitor/rack/VideoModulo.jsx` is the reference for what sits
// where; `field/FieldPage.jsx` is the same frame around the open field. The viewport, the case and the engine are the
// rack's own.
import { useRef, useState, useEffect, useCallback } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useParams } from 'react-router-dom'
import usePersistedState from '../hooks/usePersistedState'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useCasePower } from '../hooks/useCasePower.jsx'
import { useRack } from '../hooks/useRackContext.jsx'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { useKeybindings } from '../hooks/useKeybindings'
import { toggleTransport } from '../hooks/transport.js'
import { patches } from '../data/patches'
import { isSavedId, findSaved, useOpened } from '../hooks/useLibraryStore'
import { migratePatch } from '../hooks/migratePatch'
import { editsOf } from '../hooks/patchEdits.js'
import { TYPE_WORDS } from '../pages/files.jsx'
import RackViewport from './RackViewport.jsx'
import ModuleSearch from './ModuleSearch.jsx'
import { RailModules, RailRack } from '../chassis/Rails.jsx'
import { useRailsOpen } from '../chassis/useRailsOpen.js'
import WorkScreen from '../chassis/WorkScreen.jsx'

const nextVis = (v) => (v === 'on' ? 'off' : v === 'off' ? 'trans' : 'on')

/* ADD MODULE IS THE SEARCH MODAL (user 2026-10-02: *"didnt we just make a search modal?"*) —
 * `ModuleSearch`, shared with Create, categories first (plan 14 W2). */


function VideoModuloInner() {
  const { presetName } = useParams()
  /* a patch that comes from Work on mobile brings what was changed there */
  const { state } = useLocation()
  const [moved, setMoved] = useState(false)
  const routing = usePatchRouting()
  const { toggleAll } = useCasePower()
  const rack = useRack()
  const { modulesRef } = useModuleRegistry()
  /* `[` the left Rail, `]` and `H` the right Rail, `D` both */
  const { left: leftOpen, setLeft: setLeftOpen, right: rightOpen, setRight: setRightOpen, close: closeRails } = useRailsOpen()
  const [displayHidden, setDisplayHidden] = useState(false)
  const [viewLocked, setViewLocked] = useState(false)
  const viewLockedRef = useRef(false)
  const [cableLocked, setCableLocked] = usePersistedState('rack-cableLocked', false)
  const [cableVisibility, setCableVisibility] = usePersistedState('rack-cableVis', 'trans')
  const [output, setOutput] = usePersistedState('rack-output', true)
  const [showLibrarySearch, setShowLibrarySearch] = useState(false)
  /* `P`: the right Rail's patch table, its add row open */
  const [adding, setAdding] = useState(false)
  const setShowPatchTable = useCallback((f) => { setAdding(f); setRightOpen(true); setDisplayHidden(false) }, [setRightOpen])
  /* the preset or saved patch the right Rail lights */
  const [current, setCurrent] = useState(presetName)
  useEffect(() => { setCurrent(presetName) }, [presetName])
  useOpened(presetName)

  if (import.meta.env.DEV) window.__rack = rack // dev only: scripts/check-raster.mjs adds and removes modules through it
  const rackRef2 = useRef(rack)
  rackRef2.current = rack

  useKeybindings({ setSidebarOpen: setRightOpen, setViewLocked, viewLockedRef, rackStateRef: rackRef2, toggleAll, setCableLocked, setCableVisibility, setDisplayHidden, setShowLibrarySearch, setShowPatchTable, setOutput })

  // Load preset from URL param on mount, or init if bare /rack
  const presetLoadedRef = useRef(null)
  useEffect(() => {
    const key = presetName || '__init__'
    if (presetLoadedRef.current === key) return
    presetLoadedRef.current = key
    let p
    if (presetName === 'custom') {
      try { p = migratePatch(JSON.parse(sessionStorage.getItem('customPatch'))) } catch { /* not a patch */ }
    } else if (isSavedId(presetName)) {
      p = findSaved(presetName)?.data // a saved patch from the library (plan 13 W7)
    } else if (presetName) {
      const key = presetName.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
      p = patches[key] || patches[presetName]
    } else {
      // Only load init if rack has no modules (fresh or after reset)
      const hasModules = rack.rows.some(r => r.modules.length > 0)
      /* an empty Raster rack stays the empty Raster rack he started */
      if (hasModules || rack.side === 'raster') return
      p = patches.init
    }
    p = editsOf(state?.edits) ?? p
    if (!p) return
    /* the loaded patch names the case, so Save keeps its name instead of "Untitled" */
    if (presetName && presetName !== 'custom') sessionStorage.setItem('caseName', JSON.stringify(p.name || presetName))
    requestAnimationFrame(() => {
      /* a module reads its values as it is mounted, so the same patch loaded over itself has to leave the rack first */
      if (state?.edits) flushSync(() => rack.loadPreset({ ...p, rows: [] }))
      rack.loadPreset(p)
      if (p.connections) routing.loadPatch(p.connections)
    })
  }, [presetName, rack, routing, state])

  // Delete (plan 16 W1): the module and every cable on it; park keeps its cables
  const deleteModule = useCallback((id) => { routing.removeModuleConnections(id); rack.deleteModule(id) }, [routing.removeModuleConnections, rack.deleteModule]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack, routing not listed

  const tools = [
    { id: 'run', icon: 'play', label: 'Run or stop', kbd: 'Space', onClick: () => toggleTransport(routing.connectionsRef.current, modulesRef) },
    { divider: true },
    { id: 'modules', icon: 'edit', label: 'Modules', kbd: 'E', lit: rack.editMode, onClick: () => rack.setEditMode(!rack.editMode) },
    { id: 'mute', icon: 'speaker', label: 'Mute all', kbd: 'M', onClick: toggleAll },
    { id: 'lock', icon: 'lock', label: 'Lock', kbd: 'L', lit: viewLocked, onClick: () => setViewLocked((v) => { viewLockedRef.current = !v; return !v }) },
    { id: 'cables', icon: `cable-${cableVisibility}`, label: 'Cable visibility', kbd: 'O', onClick: () => setCableVisibility(nextVis) },
    { id: 'cablelock', icon: cableLocked ? 'cable-lock' : 'cable-unlock', label: 'Cable lock', kbd: 'C', lit: cableLocked, onClick: () => setCableLocked((v) => !v) },
    { id: 'show', icon: displayHidden ? 'eye-off' : 'eye-on', label: 'Show', kbd: 'D', desk: true, onClick: () => setDisplayHidden((v) => !v) },
    { id: 'output', icon: 'desktop-play', label: 'Output in the corner', kbd: 'W', lit: output, onClick: () => setOutput((v) => !v) },
    { divider: true },
    { id: 'add', icon: 'search', label: 'Search modules…', kbd: '⌘K', onClick: () => setShowLibrarySearch(true) },
  ]

  /* mobile's foot; the rest of the tools are behind More */
  const foot = [
    { ...tools[0], label: 'Run' },
    { id: 'left', icon: 'grid', label: 'Modules', onClick: () => setLeftOpen(true) },
    { id: 'right', icon: 'table', label: 'Patch', onClick: () => setRightOpen(true) },
    { id: 'output', icon: 'desktop-play', label: 'Output', lit: output, onClick: () => setOutput((v) => !v) },
    { id: 'add', icon: 'search', label: 'Search', onClick: () => setShowLibrarySearch(true) },
  ]

  return (
    <WorkScreen title={findSaved(current)?.name ?? current ?? 'Rack'} sub={TYPE_WORDS[rack.side] ?? TYPE_WORDS.raster} moved={moved} tools={tools} foot={foot} onClose={closeRails}
      left={!displayHidden && leftOpen && (
        <RailModules
          side={rack.side}
          modules={rack.workbench}
          rows={rack.rows}
          caseHp={rack.caseHp}
          onSetCaseHp={rack.setCaseHp}
          onAddModule={rack.addModule}
          onReturn={rack.returnFromWorkbench}
          onPark={rack.sendToWorkbench}
          onDelete={deleteModule}
          onAddRow={rack.addRow}
          onRemoveRow={rack.removeRow}
          onSetRowHeight={rack.setRowHeight}
        />
      )}
      right={!displayHidden && rightOpen && (
        <RailRack
          rack={rack}
          routing={routing}
          current={current}
          onPick={setCurrent}
          adding={adding}
          onAdding={setAdding}
        />
      )}
    >
      {/* the transform makes this box the frame the viewport's fixed parts (the fps readout) hang on */}
        <div data-rack-stage className="relative flex h-full overflow-hidden" style={{ transform: 'translateZ(0)' }}>
          <RackViewport viewLockedRef={viewLockedRef} onMoved={setMoved}
            cableVisibility={cableVisibility} cableLocked={cableLocked} onCableLocked={setCableLocked} output={output} />
        </div>
      <ModuleSearch side={rack.side} open={showLibrarySearch} onClose={() => setShowLibrarySearch(false)} rows={rack.rows} capacity={rack.caseHp} onAdd={rack.addModule} />
    </WorkScreen>
  )
}

export default function VideoModulo() {
  return <VideoModuloInner />
}
