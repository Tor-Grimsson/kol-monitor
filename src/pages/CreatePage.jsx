import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Button, ControlGroup, ControlSlider, Input, LabeledControl, LabeledControlSection, MODULE_DRAG, Rail, RailHeader } from '@kolkrabbi/kol-component'
import { MODULE_DEFS } from '../modules/registry'
import { SIDE_WORDS, sideOf } from '../modules/sides.js'
import { RailModules } from '../chassis/Rails.jsx'
import WorkScreen from '../chassis/WorkScreen.jsx'
import { useRailsOpen } from '../chassis/useRailsOpen.js'
import RackViewport from '../rack/RackViewport.jsx'
import ModuleSearch, { findCompatibleRow } from '../rack/ModuleSearch.jsx'
import usePersistedState from '../hooks/usePersistedState'
import { useRack } from '../hooks/useRackContext.jsx'
import { findFreeOffset } from '../hooks/useRackState.js'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { TYPE_WORDS } from './files.jsx'
import { toggleTransport } from '../hooks/transport.js'

/* the last arrival's key, kept for the page's life: a reload starts the case again, as the rack itself does */
let arrivalKey = null

/**
 * CreatePage — `/create` in KOL's chassis (plan 22, 3.3), the same frame as the rack and the field: the case being built
 * is the canvas, the module catalog the left Rail, the case's own settings (its name, HP, rows, zoom, Open in Rack) the
 * right Rail, the tools the dock. The rack store, the rows and HP, the arrival reset and `?insert=` are as they were on
 * `StudioCreate`.
 */
export default function CreatePage() {
  const navigate = useNavigate()
  const [caseName, setCaseName] = usePersistedState('caseName', 'Untitled')
  const [caseDescription, setCaseDescription] = usePersistedState('caseDescription', 'Design a new case')
  const { left, setLeft, right, setRight, close: closeRails } = useRailsOpen()
  const [showCase, setShowCase] = useState(true)
  const [showSearch, setShowSearch] = useState(false)
  const [moved, setMoved] = useState(false)

  /* THE ZOOM IS THE VIEWPORT'S (RackViewport's keys, wheel and pinch write it): the Rail's readout reads it back through
     `onZoomChange` and writes it through `zoomSetterRef` — one store */
  const [zoom, setZoom] = useState(1)
  const zoomSetterRef = useRef(null)
  const onZoomChange = useCallback((z) => setZoom(z), [])
  const zoomTo = (z) => zoomSetterRef.current?.(Math.min(2, Math.max(0.1, z)))

  const rack = useRack()
  const routing = usePatchRouting()
  const { modulesRef } = useModuleRegistry()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  /* Runs per ARRIVAL (location.key), not per mount: Create tapped in the rail while already on Create is a new key on
     the same component — a new case. RETURNING is not: history back lands on the same key it left, so a key seen before
     keeps the case (a module's page → Back, 2026-09-02). `from=rack` / `from=create` / `insert=` keep it too. */
  useLayoutEffect(() => {
    const from = searchParams.get('from')
    const returning = arrivalKey === location.key
    arrivalKey = location.key
    if (!returning && from !== 'rack' && from !== 'create' && !searchParams.get('insert')) {
      rack.resetRack(searchParams.get('side') === 'raster' ? 'raster' : 'math') // `?side=`: Home's two ways to start (plan 28, 6.2)
      routing.loadPatch([])
      setShowCase(true) // a new arrival shows the case, same commit
    }
  }, [location.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const rows = rack.rows

  /* `/create?insert=<type>` — the module page's INSERT (2026-09-02): add it once, then clean the URL so a reload does not add it again */
  const insertDone = useRef(false), pendingInsert = useRef(null)
  const roomFor = (type) => { const def = MODULE_DEFS[type]; return def && rows.find((r) => r.height === (def.u === 1 ? '1u' : '3u') && findFreeOffset(r.modules, def.hp, rack.caseHp) !== null) }
  useEffect(() => {
    const type = searchParams.get('insert')
    if (!type || insertDone.current) return
    insertDone.current = true
    const row = roomFor(type)
    if (row) rack.addModule(type, row.id)
    /* no row has room (a docs page opened fresh still holds the full default rack): an empty case of the module's
       side, and the module goes in once its rows are there */
    else if (MODULE_DEFS[type]) { rack.resetRack(sideOf(type) === 'raster' ? 'raster' : 'math'); routing.loadPatch([]); pendingInsert.current = type }
    navigate('/create?from=create', { replace: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const type = pendingInsert.current, row = type && roomFor(type)
    if (row) { pendingInsert.current = null; rack.addModule(type, row.id) }
  }, [rows]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Cmd+K: Add module, as on the rack */
  useEffect(() => {
    const onKey = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setShowSearch((v) => !v) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const deleteModule = useCallback((id) => { routing.removeModuleConnections(id); rack.deleteModule(id) }, [routing.removeModuleConnections, rack.deleteModule]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack, routing not listed
  const totalModules = rows.reduce((s, r) => s + r.modules.length, 0)

  const tools = [
    { id: 'run', icon: 'play', label: 'Run or stop', kbd: 'Space', onClick: () => toggleTransport(routing.connectionsRef.current, modulesRef) },
    { divider: true },
    { id: 'case', icon: 'grid', label: 'Case preview', lit: showCase, onClick: () => setShowCase((v) => !v) },
    { divider: true },
    { id: 'add', icon: 'search', label: 'Search modules…', kbd: '⌘K', onClick: () => setShowSearch(true) },
  ]

  /* mobile's foot; the rest of the tools are behind More */
  const foot = [
    { ...tools[0], label: 'Run' },
    { id: 'left', icon: 'grid', label: 'Modules', onClick: () => setLeft(true) },
    { id: 'right', icon: 'settings-01', label: 'Case', onClick: () => setRight(true) },
    { id: 'add', icon: 'search', label: 'Search', onClick: () => setShowSearch(true) },
  ]

  return (
      <WorkScreen title={caseName} sub={TYPE_WORDS[rack.side] ?? TYPE_WORDS.raster} moved={moved} tools={tools} foot={foot} onClose={closeRails}
        left={left && (
          <RailModules
            side={rack.side}
            draggable
            modules={rack.workbench}
            rows={rows}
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
        right={right && (
          <Rail mode="docked" side="right" aria-label="Case" header={<RailHeader docked title="Case" subtitle={totalModules} />}>
            <LabeledControlSection variant="editor">
              <Input text value={caseName} onChange={(e) => setCaseName(e.target.value)} suffix={SIDE_WORDS[rack.side]} aria-label="Name" />
              <Input text value={caseDescription} onChange={(e) => setCaseDescription(e.target.value)} aria-label="Description" />
              <Button variant="primary" size="xs" onClick={() => navigate('/rack')}>Open in Rack</Button>
            </LabeledControlSection>
            <LabeledControlSection variant="editor" label="HP" collapsible>
              {/* HP is the rack's — the KOL group draws the readout */}
              <ControlGroup min={40} max={200} step={2} value={rack.caseHp} onChange={rack.setCaseHp} readout="text" formatValue={(v) => `${v}HP`} aria-label="Case HP" className="w-full"><ControlSlider /></ControlGroup>
            </LabeledControlSection>
            <LabeledControlSection variant="editor" label="Rows" collapsible>
              <div className="flex gap-2">
                <Button size="xs" variant="primary" onClick={() => rack.addRow('1u')}>Add 1U row</Button>
                <Button size="xs" variant="primary" onClick={() => rack.addRow('3u')}>Add 3U row</Button>
              </div>
              {rows.map((r, i) => (
                <Button key={r.id} size="xs" variant="primary" iconRight="trash" className="self-start" onClick={() => rack.removeRow(r.id)}>{`Row ${i + 1}, ${r.height.toUpperCase()}`}</Button>
              ))}
            </LabeledControlSection>
            {/* the rack's own zoom row (kol-component `RailRack`), at the viewport's limits */}
            <LabeledControlSection variant="editor" label="View">
              <LabeledControl horizontal label="Zoom">
                <Button size="xs" iconOnly="minus" aria-label="Zoom out" onClick={() => zoomTo(zoom - 0.1)} />
                <Input size="xs" value={String(Math.round(zoom * 100))} suffix="%" inputMode="numeric" aria-label="Zoom" className="min-w-0 flex-1"
                  onCommit={(v) => { const n = parseInt(v, 10); if (!isNaN(n)) zoomTo(n / 100) }} />
                <Button size="xs" iconOnly="plus" aria-label="Zoom in" onClick={() => zoomTo(zoom + 0.1)} />
              </LabeledControl>
            </LabeledControlSection>
          </Rail>
        )}
      >
        {/* the rack's own ground. The transform makes this box the frame the viewport's fixed parts (the fps readout)
            hang on */}
          {/* a Library row dragged from the left Rail lands in the first row with room, as its Add does */}
          <div data-create-stage className="relative flex h-full overflow-hidden" style={{ transform: 'translateZ(0)' }}
            onDragOver={(e) => { if (e.dataTransfer.types.includes(MODULE_DRAG)) e.preventDefault() }}
            onDrop={(e) => {
              const type = e.dataTransfer.getData(MODULE_DRAG); const def = MODULE_DEFS[type]
              if (!def) return
              e.preventDefault()
              const row = findCompatibleRow(rows, { id: type, ...def }, rack.caseHp)
              if (row) rack.addModule(type, row.id)
            }}>
            {showCase && <RackViewport editMode={false} onZoomChange={onZoomChange} zoomSetterRef={zoomSetterRef} onMoved={setMoved} />}
          </div>
        <ModuleSearch side={rack.side} open={showSearch} onClose={() => setShowSearch(false)} rows={rows} capacity={rack.caseHp} onAdd={rack.addModule} />
      </WorkScreen>
  )
}
