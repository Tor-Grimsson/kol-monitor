// FieldPage — the open field (plan 21): the patch with no rack, in KOL's chassis. The left Rail adds and lists
// modules, the right Rail holds the view, the patch table and the presets, the dock holds the keys. The engine,
// the registry, the routing and the render loop are the rack's, unchanged. kol-fxr's Monitor screen
// (`src/monitor/rack/VideoModulo.jsx`) is the worked example of the chassis.
import { useRef, useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import usePersistedState from '../hooks/usePersistedState'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useCasePower } from '../hooks/useCasePower.jsx'
import { useRack } from '../hooks/useRackContext.jsx'
import { DEFAULT_ROWS } from '../hooks/useRackState'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { useKeybindings } from '../hooks/useKeybindings'
import { toggleTransport } from '../hooks/transport.js'
import { patches } from '../data/patches'
import { isSavedId, findSaved, useOpened } from '../hooks/useLibraryStore'
import { migratePatch } from '../hooks/migratePatch'
import ModuleSearch from '../rack/ModuleSearch.jsx'
import FieldViewport from './FieldViewport.jsx'
import { RailModules, RailRack } from '../chassis/Rails.jsx'
import { useRailsOpen } from '../chassis/useRailsOpen.js'
import WorkScreen from '../chassis/WorkScreen.jsx'

const nextVis = (v) => (v === 'on' ? 'off' : v === 'off' ? 'trans' : 'on')
/* no case on the field: a row never fills, so the rail's Add always finds room */
const NO_CASE = 100000

export default function FieldPage() {
  const { presetName } = useParams()
  const routing = usePatchRouting()
  const { toggleAll } = useCasePower()
  const rack = useRack()
  const { modulesRef } = useModuleRegistry()
  /* `[` the left Rail, `]` the right Rail, `H` the right Rail (its rack key), `D` both */
  const { left: leftOpen, setLeft: setLeftOpen, right: rightOpen, setRight: setRightOpen, close: closeRails } = useRailsOpen()
  const [displayHidden, setDisplayHidden] = useState(false)
  const [viewLocked, setViewLocked] = useState(false)
  const viewLockedRef = useRef(false)
  const [cableLocked, setCableLocked] = usePersistedState('field-cableLocked', false)
  const [cableVisibility, setCableVisibility] = usePersistedState('field-cableVis', 'on')
  const [output, setOutput] = usePersistedState('field-output', true)
  const [showSearch, setShowSearch] = useState(false)
  const [moved, setMoved] = useState(false)
  const [adding, setAdding] = useState(false)
  const setShowPatchTable = useCallback((f) => { setAdding(f); setRightOpen(true); setDisplayHidden(false) }, [setRightOpen])
  const [current, setCurrent] = useState(presetName)
  useEffect(() => { setCurrent(presetName) }, [presetName])
  useOpened(presetName)

  const rackRef = useRef(rack)
  rackRef.current = rack

  useKeybindings({ setSidebarOpen: setRightOpen, setViewLocked, viewLockedRef, rackStateRef: rackRef, toggleAll, setCableLocked, setCableVisibility, setDisplayHidden, setShowLibrarySearch: setShowSearch, setShowPatchTable, setOutput })

  /* no case here, whatever the patch says */
  useEffect(() => { if (rack.caseHp !== NO_CASE) rack.setCaseHp(NO_CASE) }, [rack.caseHp, rack.setCaseHp]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack not listed

  /* the patch in the address, or init on a bare `/field` with nothing on it */
  const loadedRef = useRef(null)
  useEffect(() => {
    const key = presetName || '__init__'
    if (loadedRef.current === key) return
    loadedRef.current = key
    let p
    if (presetName === 'custom') {
      try { p = migratePatch(JSON.parse(sessionStorage.getItem('customPatch'))) } catch { /* no custom patch */ }
    } else if (isSavedId(presetName)) {
      p = findSaved(presetName)?.data
    } else if (presetName) {
      p = patches[presetName.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] || patches[presetName]
    } else {
      if (rack.rows.some((r) => r.modules.length > 0)) return
      p = patches.init
    }
    if (!p) return
    requestAnimationFrame(() => {
      /* a patch with no rows of its own (ref) sits on the rack's default rows; the field starts empty, so hand them over */
      rack.loadPreset(p.rows ? p : { ...p, rows: DEFAULT_ROWS })
      if (p.connections) routing.loadPatch(p.connections)
    })
  }, [presetName, rack, routing])

  const deleteModule = useCallback((id) => { routing.removeModuleConnections(id); rack.deleteModule(id) }, [routing.removeModuleConnections, rack.deleteModule]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack, routing not listed

  const tools = [
    { id: 'run', icon: 'play', label: 'Run or stop', kbd: 'Space', onClick: () => toggleTransport(routing.connectionsRef.current, modulesRef) },
    { divider: true },
    { id: 'mute', icon: 'speaker', label: 'Mute all', kbd: 'M', onClick: toggleAll },
    { id: 'lock', icon: 'lock', label: 'Lock', kbd: 'L', lit: viewLocked, onClick: () => setViewLocked((v) => { viewLockedRef.current = !v; return !v }) },
    { id: 'cables', icon: `cable-${cableVisibility}`, label: 'Cable visibility', kbd: 'O', onClick: () => setCableVisibility(nextVis) },
    { id: 'cablelock', icon: cableLocked ? 'cable-lock' : 'cable-unlock', label: 'Cable lock', kbd: 'C', lit: cableLocked, onClick: () => setCableLocked((v) => !v) },
    { id: 'show', icon: displayHidden ? 'eye-off' : 'eye-on', label: 'Show', kbd: 'D', desk: true, onClick: () => setDisplayHidden((v) => !v) },
    { id: 'output', icon: 'desktop-play', label: 'Output in the corner', kbd: 'W', lit: output, onClick: () => setOutput((v) => !v) },
    { divider: true },
    { id: 'add', icon: 'search', label: 'Search modules…', kbd: '⌘K', onClick: () => setShowSearch(true) },
  ]

  /* mobile's foot; the rest of the tools are behind More */
  const foot = [
    { ...tools[0], label: 'Run' },
    { id: 'left', icon: 'grid', label: 'Modules', onClick: () => setLeftOpen(true) },
    { id: 'right', icon: 'table', label: 'Patch', onClick: () => setRightOpen(true) },
    { id: 'output', icon: 'desktop-play', label: 'Output', lit: output, onClick: () => setOutput((v) => !v) },
    { id: 'add', icon: 'search', label: 'Search', onClick: () => setShowSearch(true) },
  ]

  return (
    <WorkScreen title={findSaved(current)?.name ?? current ?? 'Field'} moved={moved} tools={tools} foot={foot} onClose={closeRails}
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
        <RailRack fieldName={current || 'init'}
          rack={rack}
          routing={routing}
          current={current}
          onPick={setCurrent}
          adding={adding}
          onAdding={setAdding}
        />
      )}
    >
      <div data-field-stage className="relative flex h-full overflow-hidden" style={{ transform: 'translateZ(0)' }}>
        <FieldViewport onMoved={setMoved} name={current || 'init'} viewLockedRef={viewLockedRef}
          cableVisibility={cableVisibility} cableLocked={cableLocked} onCableLocked={setCableLocked} output={output} />
      </div>
      <ModuleSearch side={rack.side} open={showSearch} onClose={() => setShowSearch(false)} rows={rack.rows} capacity={rack.caseHp} onAdd={rack.addModule} />
    </WorkScreen>
  )
}
