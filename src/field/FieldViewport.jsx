// FieldViewport — the open field (plan 21 W1): every module of the patch as a free card, with pan, zoom, cables.
// The gestures and the zoom technique are the rack's (rack/RackViewport.jsx), so the cable overlay holds.
import { memo, useRef, useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react'
import { Breadcrumb, Button } from '@kolkrabbi/kol-component'
import useMarquee from '@kolkrabbi/kol-component/hooks/useMarquee'
import UnitCard from './UnitCard.jsx'
import usePersistedState from '../hooks/usePersistedState'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useCasePower } from '../hooks/useCasePower.jsx'
import { useRenderLoop } from '../hooks/useRenderLoop'
import { RenderControlProvider } from '../hooks/useRenderControl'
import { useRack } from '../hooks/useRackContext.jsx'
import { ModuleInitContext } from '../hooks/useModuleEnabled'
import { MODULE_DEFS } from '../modules/registry'
import PatchCableOverlay from '../modules/utility/PatchCableOverlay.jsx'
import { useDotGrid, DOT_GRID_SIZE, DOT_GRID_IMAGE } from '../hooks/useDotGrid.js'
import FpsChip from '../components/FpsChip.jsx'
import { toggleTransport as toggleTransportOf } from '../hooks/transport.js'
import { useTouchGestures } from '../hooks/useTouchGestures.js'
import { useModuleMenu } from '../rack/ModuleMenu.jsx'
import { FieldContext, FieldCardContext, FieldUnitContext } from './FieldContext.jsx'
import { readUnits, writeUnits, UNITS_EVENT, chainOf, group, ungroup, toggleShown } from './units.js'
import { readPositions, writePositions, fillPositions, flowPositions, cardSize } from './fieldLayout.js'
import { hasBody } from './bodies.js'
import OutputPicture from '../chassis/OutputPicture.jsx'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 2
/* the box the cables measure against: cards sit anywhere in or out of it, the overlay's SVG overflows it */
const BOX = 2000

const EMPTY = new Set()
const PAD = 10
const HEAD = 22

const FieldCard = memo(function FieldCard({ mod, x, y, hidden, selected, compact, marking, shownKey, unitId, onMark, onGrab, onOpenMenu }) {
  const def = MODULE_DEFS[mod.type]
  const card = useRef(null)
  if (!card.current) card.current = { id: mod.id, onGrab: (e) => onGrab(mod.id, e) }
  /* the card's place in the levels; `shownKey` is the unit's shown list as one string, so the memo holds */
  const unit = useMemo(() => (compact || marking
    ? { compact, marking, shown: shownKey ? new Set(shownKey.split('|')) : EMPTY, onMark: (k) => onMark(unitId, k) }
    : null), [compact, marking, shownKey, unitId, onMark])
  if (!def) return null
  const Comp = def.component
  /* a module with an outline body is as big as its content; the others keep their rack size */
  const size = hasBody(mod.type) ? {} : { width: cardSize(mod).w, height: cardSize(mod).h }
  return (
    <div data-module-id={mod.id} data-field-card data-marquee-key={hidden || compact ? undefined : mod.id} data-compact={compact || undefined} data-selected={selected || undefined} onContextMenu={(e) => onOpenMenu(e, { mod })}
      className={selected ? 'outline-fg-88 rounded-lg outline outline-1 outline-offset-4' : undefined}
      style={{ position: 'absolute', left: x, top: y, display: hidden ? 'none' : undefined, ...size }}>
      <FieldCardContext.Provider value={card.current}>
        <FieldUnitContext.Provider value={unit}>
          <ModuleInitContext.Provider value={mod.state}>
            <Comp id={mod.id} init={mod.state} />
          </ModuleInitContext.Provider>
        </FieldUnitContext.Provider>
      </FieldCardContext.Provider>
    </div>
  )
})

export default function FieldViewport({ name = 'untitled', viewLockedRef: viewLockedRefProp, onZoomChange, zoomSetterRef, cableVisibility = 'trans', cableLocked = false, onCableLocked, output = true, onMoved }) {
  /* off unless turned on elsewhere this session (his word 2026-12-27); no `g` here, G groups */
  const dotGrid = useDotGrid(false, false)
  const { modulesRef } = useModuleRegistry()
  const routing = usePatchRouting()
  const { connectionsRef } = routing
  const fieldRef = useRef(null)
  const outerRef = useRef(null)
  const rack = useRack()
  const { power, timingRef } = useCasePower()
  const [zoom, setZoom] = usePersistedState('field-zoom', 1)
  const localLockedRef = useRef(false)
  const viewLockedRef = viewLockedRefProp || localLockedRef
  routing.lockedRef.current = cableLocked
  routing.visibilityRef.current = cableVisibility

  const { controlRef } = useRenderLoop(modulesRef, connectionsRef, power, timingRef)

  const deleteModule = useCallback((id) => { routing.removeModuleConnections(id); rack.deleteModule(id) }, [routing.removeModuleConnections, rack.deleteModule]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack, routing not listed
  const menu = useModuleMenu({ onDelete: deleteModule })

  /* WHERE THE CARDS SIT: read for this patch, and every module without a place is given one */
  const [positions, setPositions] = useState(() => readPositions(name))
  const positionsRef = useRef(positions)
  positionsRef.current = positions
  const nameRef = useRef(name)
  useEffect(() => { if (nameRef.current !== name) { nameRef.current = name; setPositions(readPositions(name)) } }, [name])
  useEffect(() => { setPositions((p) => fillPositions(rack.rows, p)) }, [rack.rows, name])
  /* a patch with no kept places is laid out a second time by the cards' drawn sizes, once they are drawn */
  const flowedRef = useRef(null)
  useEffect(() => {
    const ids = rack.rows.flatMap((r) => r.modules.map((m) => m.id))
    if (!ids.length || flowedRef.current === name || Object.keys(readPositions(name)).length) return
    /* after the fonts: a card measured in the fallback face is narrower than it ends up */
    let off = false
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      const box = fieldRef.current
      if (off || !box || !ids.every((i) => box.querySelector(`[data-module-id="${CSS.escape(i)}"]`))) return
      flowedRef.current = name
      setPositions(flowPositions(rack.rows, (i) => { const el = box.querySelector(`[data-module-id="${CSS.escape(i)}"]`); return el && { w: el.offsetWidth, h: el.offsetHeight } }))
    }))
    return () => { off = true }
  }, [rack.rows, name, positions])
  /* THE LEVELS (plan 21 W3): the patch's units, the level being looked at (the units entered, root first),
     and the cards picked for grouping */
  const [units, setUnits] = useState(() => readUnits(name))
  const unitsRef = useRef(units)
  unitsRef.current = units
  const [path, setPath] = useState([])
  const pathRef = useRef(path)
  pathRef.current = path
  const [selected, setSelected] = useState([])
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const compactRef = useRef(new Set())
  const commitUnits = useCallback((next) => { setUnits(next); writeUnits(nameRef.current, next) }, [])
  useEffect(() => { setUnits(readUnits(name)); setPath([]); setSelected([]) }, [name])
  useEffect(() => {
    const onUnits = (e) => { if (e.detail === nameRef.current) { setUnits(readUnits(nameRef.current)); setPath([]); setSelected([]) } }
    window.addEventListener(UNITS_EVENT, onUnits)
    return () => window.removeEventListener(UNITS_EVENT, onUnits)
  }, [])
  const level = path[path.length - 1] ?? null

  const groupSelected = useCallback(() => {
    const sel = selectedRef.current
    if (!sel.length) return
    const us = unitsRef.current
    const unitIds = sel.filter((i) => us.some((u) => u.id === i))
    const moduleIds = sel.filter((i) => !unitIds.includes(i))
    const made = group(us, { moduleIds, unitIds, parent: pathRef.current[pathRef.current.length - 1] ?? null, connections: connectionsRef.current })
    /* the unit takes the place of the first card picked */
    const pos = { ...positionsRef.current, [made.id]: positionsRef.current[sel[0]] || { x: 0, y: 0 } }
    setPositions(pos); writePositions(nameRef.current, pos)
    commitUnits(made.units); setSelected([])
  }, [commitUnits]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: connectionsRef not listed
  const ungroupSelected = useCallback(() => {
    let us = unitsRef.current
    for (const i of selectedRef.current) us = ungroup(us, i)
    commitUnits(us); setSelected([])
  }, [commitUnits])
  const enterUnit = useCallback((id) => { setPath((p) => [...p, id]); setSelected([]) }, [])
  const leaveTo = useCallback((depth) => { setPath((p) => p.slice(0, depth)); setSelected([]) }, [])
  const onMark = useCallback((unitId, key) => commitUnits(toggleShown(unitsRef.current, unitId, key)), [commitUnits])

  /* where each closed unit's shown parts sit inside it, by their drawn sizes: `{ [unit]: { w, h, slots } }` */
  const [boxes, setBoxes] = useState({})

  const [layoutKey, setLayoutKey] = useState(0)
  useEffect(() => { setLayoutKey((k) => k + 1) }, [positions, zoom, units, path, boxes])

  const [panOffset, setPanOffset] = usePersistedState('field-pan', { x: 48, y: 48 })
  /* on mobile the field opens under the top row, whose foot `topRef` measures, and says when it is away from there */
  const topRef = useRef(null)
  const openedRef = useRef(null)
  useLayoutEffect(() => {
    const top = topRef.current?.offsetHeight ?? 0
    openedRef.current = { x: 48, y: 48 + top }
    if (top) setPanOffset((p) => (p.x === 48 && p.y === 48 ? openedRef.current : p))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it opens
  useEffect(() => { const o = openedRef.current; onMoved?.(Math.abs(o.x - panOffset.x) > 1 || Math.abs(o.y - panOffset.y) > 1) }, [panOffset, onMoved])
  const panOffsetRef = useRef(panOffset)
  panOffsetRef.current = panOffset
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const [showFps, setShowFps] = useState(false)

  /* DRAG A CARD by its name: the screen's delta over the zoom, kept on release */
  const onGrab = useCallback((id, e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault(); e.stopPropagation()
    /* Cmd (or Ctrl) + press on a name picks the card, or drops it, for G: Shift is the cables' key.
       A card in a closed unit is not dragged. */
    if (e.metaKey || e.ctrlKey) { setSelected((sel) => (sel.includes(id) ? sel.filter((i) => i !== id) : [...sel, id])); return }
    if (compactRef.current.has(id)) return
    /* as objects on an artboard (his word 2026-12-27): a press on a card that is not picked picks it alone; a drag on
       a picked card moves every picked card */
    const picked = selectedRef.current.includes(id)
    if (!picked) setSelected([id])
    const ids = picked ? selectedRef.current.filter((i) => !compactRef.current.has(i)) : [id]
    const from = Object.fromEntries(ids.map((i) => [i, positionsRef.current[i] || { x: 0, y: 0 }]))
    const start = { x: e.clientX, y: e.clientY }
    let last = from
    const onMove = (ev) => {
      const z = zoomRef.current
      const dx = (ev.clientX - start.x) / z, dy = (ev.clientY - start.y) / z
      last = Object.fromEntries(ids.map((i) => [i, { x: Math.round(from[i].x + dx), y: Math.round(from[i].y + dy) }]))
      const at = last
      setPositions((p) => ({ ...p, ...at }))
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      /* `last`, not the rendered state: the final move may not have rendered yet */
      writePositions(nameRef.current, { ...positionsRef.current, ...last })
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [])

  /* SPACE + DRAG pans; a clean tap of space toggles the transport */
  const spaceDown = useRef(false)
  const spacePressAt = useRef(0)
  const spaceDragged = useRef(false)
  const handlePanDown = useCallback((e) => {
    if (!spaceDown.current) return
    spaceDragged.current = true
    e.preventDefault()
    const el = outerRef.current
    const po = panOffsetRef.current
    const start = { x: e.clientX, y: e.clientY }
    el.style.cursor = 'grabbing'
    const onMove = (ev) => { const z = zoomRef.current; setPanOffset({ x: po.x + (ev.clientX - start.x) / z, y: po.y + (ev.clientY - start.y) / z }) }
    const onUp = () => {
      el.style.cursor = spaceDown.current ? 'grab' : ''
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setPanOffset not listed

  /* DRAG ON THE EMPTY FIELD draws a band and picks what it touches (KOL's `useMarquee`, the band its `.kol-marquee`);
     with Cmd, Ctrl or Shift it adds to what is picked. A press on the empty field picks nothing. Space still pans. */
  const pickBase = useRef([])
  const onBand = useCallback((keys, additive) => setSelected(additive ? [...new Set([...pickBase.current, ...keys])] : keys), [])
  const marquee = useMarquee({ onSelect: onBand })
  const handleFieldDown = useCallback((e) => {
    if (spaceDown.current) return handlePanDown(e)
    if (e.button !== 0 || e.target.closest('[data-field-card], [data-unit-card], [data-field-levels], [data-floating], button, input')) return
    const additive = e.metaKey || e.ctrlKey || e.shiftKey
    pickBase.current = additive ? selectedRef.current : []
    if (!additive) setSelected([])
    marquee.props.onPointerDown(e)
  }, [handlePanDown, marquee.props.onPointerDown]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: marquee.props not listed

  /* ZOOM about a point on screen: the field's origin is the viewport's top left, and the pan rides inside the
     zoom, so the content under the point is `m / z - pan`; keep it there */
  const zoomAt = useCallback((f, mid) => {
    const z0 = zoomRef.current
    const z1 = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z0 * f))
    zoomRef.current = z1
    const cr = outerRef.current.getBoundingClientRect()
    const mx = mid.x - cr.left, my = mid.y - cr.top
    setPanOffset((p) => ({ x: p.x + mx / z1 - mx / z0, y: p.y + my / z1 - my / z0 }))
    setZoom(z1)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setPanOffset, setZoom not listed
  const zoomAtRef = useRef(zoomAt)
  useLayoutEffect(() => { zoomAtRef.current = zoomAt }, [zoomAt])
  const centre = () => { const cr = outerRef.current.getBoundingClientRect(); return { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2 } }

  useEffect(() => {
    const el = outerRef.current
    if (!el) return
    const onWheel = (e) => {
      e.preventDefault()
      if (viewLockedRef.current) return
      if (e.ctrlKey) zoomAtRef.current(Math.exp(-e.deltaY * 0.01), { x: e.clientX, y: e.clientY })
      else if (e.altKey) zoomAtRef.current(Math.exp(-e.deltaY * 0.002), { x: e.clientX, y: e.clientY })
      else setPanOffset((p) => ({ x: p.x - e.deltaX / zoomRef.current, y: p.y - e.deltaY / zoomRef.current }))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setPanOffset, viewLockedRef not listed

  const onTouchPan = useCallback((dx, dy) => setPanOffset((p) => ({ x: p.x + dx / zoomRef.current, y: p.y + dy / zoomRef.current })), []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setPanOffset not listed
  useTouchGestures(outerRef, { onPan: onTouchPan, onZoom: zoomAt })

  /* a consumer's zoom control (the right Rail's) drives THIS zoom and reads it back */
  useEffect(() => { onZoomChange?.(zoom) }, [zoom, onZoomChange])
  useEffect(() => { if (zoomSetterRef) zoomSetterRef.current = (z) => zoomAtRef.current((typeof z === 'function' ? z(zoomRef.current) : z) / zoomRef.current, centre()) }, [zoomSetterRef])

  useEffect(() => {
    const noInput = (e) => !e.target.closest?.('input, textarea')
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && noInput(e)) {
        e.preventDefault()
        spaceDown.current = true
        spacePressAt.current = performance.now()
        spaceDragged.current = false
        if (outerRef.current) outerRef.current.style.cursor = 'grab'
      }
      if (noInput(e) && !e.metaKey && !e.ctrlKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomAtRef.current((zoomRef.current + 0.1) / zoomRef.current, centre()) }
        if (e.key === '-') { e.preventDefault(); zoomAtRef.current((zoomRef.current - 0.1) / zoomRef.current, centre()) }
        if (e.key === '0') { e.preventDefault(); zoomAtRef.current(1 / zoomRef.current, centre()) }
        if (e.key === 'f' || e.key === 'F') { e.preventDefault(); setShowFps((v) => !v) }
        /* G groups the picked cards into a unit, Shift+G takes a picked unit apart, U leaves the unit */
        if (e.key === 'g') { e.preventDefault(); groupRef.current() }
        if (e.key === 'G') { e.preventDefault(); ungroupRef.current() }
        if (e.key === 'u' || e.key === 'U') { e.preventDefault(); setPath((p) => p.slice(0, -1)); setSelected([]) }
      }
    }
    const onKeyUp = (e) => {
      if (e.code !== 'Space') return
      if (spaceDown.current && !spaceDragged.current && performance.now() - spacePressAt.current < 250) toggleTransportOf(connectionsRef.current, modulesRef)
      spaceDown.current = false
      if (outerRef.current) outerRef.current.style.cursor = ''
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: connectionsRef, modulesRef not listed

  const groupRef = useRef(groupSelected)
  groupRef.current = groupSelected
  const ungroupRef = useRef(ungroupSelected)
  ungroupRef.current = ungroupSelected

  /* the output frame's press: bring that card to the middle of the view */
  const goTo = useCallback((id) => {
    const el = fieldRef.current?.querySelector(`[data-module-id="${CSS.escape(id)}"]`)
    const outer = outerRef.current
    if (!el || !outer) return
    const r = el.getBoundingClientRect(), cr = outer.getBoundingClientRect(), z = zoomRef.current
    setPanOffset((p) => ({ x: p.x + (cr.left + cr.width / 2 - (r.left + r.width / 2)) / z, y: p.y + (cr.top + cr.height / 2 - (r.top + r.height / 2)) / z }))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setPanOffset not listed

  /* keyed by row and id: four presets carry the same module id in two rows */
  const modules = rack.rows.flatMap((r) => r.modules.map((mod) => ({ mod, key: `${r.id}:${mod.id}` })))

  /* WHERE EACH MODULE IS DRAWN at this level: as its own card when its unit is the level; inside a closed unit
     of this level, showing its shown parts; or not at all. It stays mounted either way, so its engine runs. */
  const live = new Set(modules.map((m) => m.mod.id))
  const closed = units.filter((u) => u.parent === level)
  const view = {}
  const held = {}
  for (const { mod } of modules) {
    const chain = chainOf(units, mod.id)
    const under = path.every((id, i) => chain[i] === id)
    if (under && chain.length === path.length) { view[mod.id] = { at: 'level', marking: path.length > 0, unit: level }; continue }
    if (!under) { view[mod.id] = { at: 'none' }; continue }
    const top = chain[path.length], own = units.find((u) => u.id === chain[chain.length - 1])
    const parts = hasBody(mod.type) && own.shown.some((k) => k.startsWith(`${mod.id}:`))
    view[mod.id] = { at: parts ? 'unit' : 'none', top, unit: own.id }
    if (parts) (held[top] ||= []).push(mod.id)
  }
  compactRef.current = new Set(Object.keys(view).filter((id) => view[id].at === 'unit'))
  const shownOf = (id) => units.find((u) => u.id === id)?.shown.join('|') ?? ''
  const boxOf = (id) => boxes[id] || { w: 120, h: 40, slots: {} }

  /* measure the shown parts and stack them inside their unit */
  useLayoutEffect(() => { // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: setBoxes not listed
    const root = fieldRef.current
    if (!root) return
    const next = {}
    for (const u of closed) {
      let y = PAD, w = 120 - 2 * PAD
      const slots = {}
      for (const id of held[u.id] || []) {
        const el = root.querySelector(`[data-module-id="${CSS.escape(id)}"]`)
        if (!el) continue
        slots[id] = { x: PAD, y: HEAD + y }
        y += el.offsetHeight + 8
        w = Math.max(w, el.offsetWidth)
      }
      next[u.id] = { w: w + 2 * PAD, h: Math.max(40, y - 8 + PAD), slots }
    }
    if (JSON.stringify(next) !== JSON.stringify(boxes)) setBoxes(next)
  })

  /* a cable to a jack that is not drawn ends on the closed unit that holds it; with no such unit it is left out */
  const resolve = useCallback((moduleId, dir, el) => {
    if (el && el.offsetParent !== null) return el
    const top = viewRef.current[moduleId]?.top
    return (top && fieldRef.current?.querySelector(`[data-unit-card="${CSS.escape(top)}"] [data-unit-anchor="${dir}"]`)) || null
  }, [])
  const viewRef = useRef(view)
  viewRef.current = view

  const crumbs = [{ id: null, name: 'Root' }, ...path.map((id) => ({ id, name: units.find((u) => u.id === id)?.name ?? id }))]

  return (
    <RenderControlProvider value={controlRef}>
      <FieldContext.Provider value={true}>
        <div ref={(el) => { outerRef.current = el; marquee.ref.current = el }} data-field onPointerDown={handleFieldDown} onClickCapture={marquee.props.onClickCapture}
          style={{
            flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden', position: 'relative', touchAction: 'none',
            ...(dotGrid ? {
              backgroundImage: DOT_GRID_IMAGE,
              backgroundSize: `${DOT_GRID_SIZE * zoom}px ${DOT_GRID_SIZE * zoom}px`,
              backgroundPosition: `${panOffset.x * zoom}px ${panOffset.y * zoom}px`,
            } : null),
          }}>
          <div ref={fieldRef} className="absolute top-0 left-0" style={{ zoom, width: BOX, height: BOX, transform: `translate(${panOffset.x}px, ${panOffset.y}px)`, touchAction: 'none' }}>
            <PatchCableOverlay containerRef={fieldRef} cableVisibility={cableVisibility} cableLocked={cableLocked} onCableUnlock={() => onCableLocked?.(false)} layoutKey={layoutKey} resolve={resolve} />
            {closed.map((u) => {
              const p = positions[u.id] || { x: 0, y: 0 }, b = boxOf(u.id)
              /* a closed unit is the field's `UnitCard`; the member cards are placed over it, below */
              return <UnitCard key={u.id} id={u.id} label={u.name} x={p.x} y={p.y} width={b.w} height={b.h} count={u.members.filter((m) => live.has(m)).length + units.filter((x) => x.parent === u.id).length}
                selected={selected.includes(u.id)} onGrab={(e) => onGrab(u.id, e)} onEnter={() => enterUnit(u.id)} />
            })}
            {modules.map(({ mod, key }) => {
              const v = view[mod.id]
              let p = positions[mod.id]
              if (!p) return null
              if (v.at === 'unit') { const up = positions[v.top] || { x: 0, y: 0 }, slot = boxOf(v.top).slots[mod.id] || { x: PAD, y: HEAD + PAD }; p = { x: up.x + slot.x, y: up.y + slot.y } }
              return <FieldCard key={key} mod={mod} x={p.x} y={p.y} hidden={v.at === 'none'} selected={selected.includes(mod.id)}
                compact={v.at === 'unit'} marking={!!v.marking} unitId={v.unit ?? null} shownKey={v.unit ? shownOf(v.unit) : ''}
                onMark={onMark} onGrab={onGrab} onOpenMenu={menu.openAt} />
            })}
          </div>
          {/* where you are in the levels, and what the picked cards can become */}
          <span ref={topRef} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 h-(--kol-mobile-work-top) w-px" />
          <div data-field-levels className="absolute top-3 left-3 mobile:top-[calc(var(--kol-mobile-work-top)+8px)] mobile:left-4 flex items-center gap-3">
            <Breadcrumb aria-label="Levels" items={crumbs.map((c, i) => ({ label: c.name, onPress: () => leaveTo(i) }))} />
            {selected.length > 0 && <Button size="xs" data-group onClick={groupSelected}>Group {selected.length}</Button>}
            {selected.some((i) => units.some((u) => u.id === i)) && <Button size="xs" data-ungroup onClick={ungroupSelected}>Ungroup</Button>}
          </div>
          {marquee.rect && <div data-field-band className="kol-marquee" style={marquee.rect} />}
          {menu.element}
          <FpsChip show={showFps} />
          {output && <OutputPicture rows={rack.rows} connections={routing.connections} fieldRef={fieldRef} onGo={goTo} />}
        </div>
      </FieldContext.Provider>
    </RenderControlProvider>
  )
}
