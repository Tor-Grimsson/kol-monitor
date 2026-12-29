// RackViewport — the core rack canvas with pan, zoom, snap and cables
// Used by both VideoModulo (the Rack screen's canvas) and CreatePage (embedded). The Rack screen hands in the cables'
// visibility and lock (its dock and right Rail set them) and asks for the output frame; Create leaves them out.

import { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react'
import usePersistedState, { persist } from '../hooks/usePersistedState'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useCasePower } from '../hooks/useCasePower.jsx'
import { useRenderLoop } from '../hooks/useRenderLoop'
import { RenderControlProvider } from '../hooks/useRenderControl'
import { useRack } from '../hooks/useRackContext.jsx'
import { HP_PX } from '../modules/utility/eurorack'
import PatchCableOverlay from '../modules/utility/PatchCableOverlay.jsx'
import RackView from './RackView.jsx'
import { useDotGrid, DOT_GRID_SIZE, DOT_GRID_IMAGE } from '../hooks/useDotGrid.js'
import OutputPicture from '../chassis/OutputPicture.jsx'
import FpsChip from '../components/FpsChip.jsx'
import { toggleTransport as toggleTransportOf } from '../hooks/transport.js'
import { useTouchGestures } from '../hooks/useTouchGestures.js'

/* the case's drawn width: its HP, plus the side cheeks (52px) — plan 14 3.1 */
const caseWidth = (hp) => hp * HP_PX + 52
// Floor was 0.5 until touch (2026-09-01), then 0.25 — still 429px for a 1716px rack,
// wider than a 390 phone at any zoom, so the case was always cut on the right
// (user, 2026-09-02: "it's clipping"). 0.1 — the stage's floor — lets it fit.
const MIN_ZOOM = 0.1
const MAX_ZOOM = 2
const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))
/* a wheel has no end event: this long without one, in ms, ends the movement */
const WHEEL_STILL = 150

export default function RackViewport({ style, editMode: editModeOverride, viewLockedRef: viewLockedRefProp, snapPadding = 48, gridRef, onZoomChange, zoomSetterRef, cableVisibility: cableVisibilityProp, cableLocked: cableLockedProp, onCableLocked, output = false, onMoved }) {
  // The grid is the rack's SURFACE, not page chrome — it rides the same zoom and
  // pan the rack does. `zoom` scales the inner element and its `translate`, so the
  // visual pan is panOffset * zoom; the background matches by scaling its cell and
  // offsetting its position by the same product.
  const dotGrid = useDotGrid(true)
  const { modulesRef } = useModuleRegistry()
  const routing = usePatchRouting()
  const { connectionsRef } = routing
  const rackRef = useRef(null)
  const rowRefs = useRef({})
  const rackOuterRef = useRef(null)
  const rack = useRack()
  const { power, timingRef } = useCasePower()
  const [zoom, setZoom] = usePersistedState('rack-zoom', 1)
  const localLockedRef = useRef(false)
  const viewLockedRef = viewLockedRefProp || localLockedRef
  const [ownCableLocked, setOwnCableLocked] = usePersistedState('rack-cableLocked', false)
  const [ownCableVisibility] = usePersistedState('rack-cableVis', 'trans')
  const cableLocked = cableLockedProp ?? ownCableLocked
  const setCableLocked = onCableLocked ?? setOwnCableLocked
  const cableVisibility = cableVisibilityProp ?? ownCableVisibility
  routing.lockedRef.current = cableLocked
  routing.visibilityRef.current = cableVisibility

  const { controlRef } = useRenderLoop(modulesRef, connectionsRef, power, timingRef)

  // Delete (plan 16 W1): the module from the rack or the shelf, and every cable on it — park keeps its cables
  const deleteModule = useCallback((id) => { routing.removeModuleConnections(id); rack.deleteModule(id) }, [routing.removeModuleConnections, rack.deleteModule]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: rack, routing not listed

  // Spacebar + drag to pan; a clean tap (no drag, <250ms) toggles the transport
  const spaceDown = useRef(false)
  const spacePressAt = useRef(0)
  const spaceDragged = useRef(false)
  const [panOffset, setPanOffset] = usePersistedState('rack-pan', { x: 0, y: 0 })
  const [showFps, setShowFps] = useState(false)
  const panStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 })
  const panOffsetRef = useRef(panOffset)
  const zoomRef = useRef(zoom)

  // A MOVEMENT (fingers, wheel, space + drag) writes the drawn rack's and the grid's own style and nothing else: no
  // render, no measuring, no save until `endMove`. `move` holds what was measured once at its start. The rack keeps
  // the CSS zoom it was laid out with (`move.z`) and is scaled as a picture, since a new CSS zoom lays the whole rack
  // out again; the real zoom goes on at the end.
  const move = useRef(null)
  const wheelEnd = useRef(0)
  const hasGrid = useRef(dotGrid)
  // The outer is a centring grid whose one auto track sizes to the rack: while
  // the rack is SMALLER than the box the track stretches and the rack sits at
  // (W − w * z)/2; once it overflows, the track is the rack and start-aligns —
  // origin 0 (measured, not assumed: the negative "unsafe centre" never happens
  // here). Translate rides inside the zoom.
  const originAt = (m, z) => ({ x: Math.max(0, (m.width - m.w * z) / 2), y: Math.max(0, (m.height - m.h * z) / 2) })

  const startMove = useCallback(() => {
    const el = rackRef.current, outer = rackOuterRef.current
    if (move.current || !el || !outer) return
    const cr = outer.getBoundingClientRect(), rr = el.getBoundingClientRect(), z = zoomRef.current
    move.current = { z, left: cr.left, top: cr.top, width: cr.width, height: cr.height, w: rr.width / z, h: rr.height / z, drawn: false }
  }, [])

  const drawGrid = useCallback(() => {
    const el = gridRef ? gridRef.current : rackOuterRef.current
    if (!el || !hasGrid.current) return
    const z = zoomRef.current, p = panOffsetRef.current
    el.style.backgroundSize = `${DOT_GRID_SIZE * z}px ${DOT_GRID_SIZE * z}px`
    el.style.backgroundPosition = `${p.x * z}px ${p.y * z}px`
  }, [gridRef])

  const drawMove = useCallback(() => {
    const m = move.current, z = zoomRef.current, p = panOffsetRef.current
    const from = originAt(m, m.z), to = originAt(m, z)
    const el = rackRef.current
    if (!m.drawn) el.style.willChange = 'transform'
    m.drawn = true
    el.style.transform = `translate(${(to.x - from.x + p.x * z) / m.z}px, ${(to.y - from.y + p.y * z) / m.z}px) scale(${z / m.z})`
    drawGrid()
  }, [drawGrid])

  const moveTo = useCallback((pan, z = zoomRef.current) => {
    startMove()
    if (!move.current) return
    panOffsetRef.current = pan
    zoomRef.current = z
    drawMove()
  }, [startMove, drawMove])

  const endMove = useCallback(() => {
    const m = move.current
    clearTimeout(wheelEnd.current)
    move.current = null
    if (!m?.drawn) return
    const el = rackRef.current, z = zoomRef.current
    let p = panOffsetRef.current
    el.style.willChange = ''
    el.style.zoom = z
    el.style.transform = `translate(${p.x}px, ${p.y}px)`
    if (z !== m.z) {
      /* what the new layout rounds differently goes into the pan, so the rack does not jump */
      const r = el.getBoundingClientRect(), o = originAt(m, z)
      p = { x: p.x + (m.left + o.x + p.x * z - r.left) / z, y: p.y + (m.top + o.y + p.y * z - r.top) / z }
      el.style.transform = `translate(${p.x}px, ${p.y}px)`
      panOffsetRef.current = p
    }
    drawGrid()
    setZoom(z)
    setPanOffset(p)
  }, [drawGrid, setZoom, setPanOffset])

  /* a zoom in one step (the keys, a consumer): on the page first, so the cables are measured in the new layout */
  const zoomTo = useCallback((next) => {
    endMove()
    moveTo(panOffsetRef.current, typeof next === 'function' ? next(zoomRef.current) : next)
    endMove()
  }, [moveTo, endMove])

  /* left in the middle of a movement: the state is gone with the viewport, so the place is saved here */
  useLayoutEffect(() => () => {
    clearTimeout(wheelEnd.current)
    if (!move.current?.drawn) return
    move.current = null
    persist('rack-zoom', zoomRef.current)
    persist('rack-pan', panOffsetRef.current)
  }, [])

  const handlePanDown = useCallback((e) => {
    if (!spaceDown.current) return
    spaceDragged.current = true
    e.preventDefault()
    const el = rackOuterRef.current
    const po = panOffsetRef.current
    panStart.current = { x: e.clientX, y: e.clientY, ox: po.x, oy: po.y }
    el.style.cursor = 'grabbing'
    startMove()

    const onMove = (e) => {
      moveTo({
        x: panStart.current.ox + (e.clientX - panStart.current.x),
        y: panStart.current.oy + (e.clientY - panStart.current.y),
      })
    }
    const onUp = () => {
      el.style.cursor = spaceDown.current ? 'grab' : ''
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      endMove()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }, [startMove, moveTo, endMove])

  // Wheel/trackpad pans the canvas
  const onTouchZoomRef = useRef(() => {})
  useEffect(() => {
    const el = rackOuterRef.current
    if (!el) return
    const onWheel = (e) => {
      e.preventDefault()
      if (viewLockedRef.current) return
      if (e.ctrlKey) {
        // A TRACKPAD PINCH (user 2026-10-02: "two finger pinch to zoom in out"). The browser
        // delivers it as a wheel with ctrlKey set; it takes the touch pinch's own path, so
        // the point under the cursor stays under the cursor.
        onTouchZoomRef.current(Math.exp(-e.deltaY * 0.01), { x: e.clientX, y: e.clientY })
      } else if (e.altKey) {
        moveTo(panOffsetRef.current, clampZoom(zoomRef.current - e.deltaY * 0.002))
      } else {
        const p = panOffsetRef.current
        moveTo({ x: p.x - e.deltaX, y: p.y - e.deltaY })
      }
      clearTimeout(wheelEnd.current)
      wheelEnd.current = setTimeout(endMove, WHEEL_STILL)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: viewLockedRef not listed; moveTo and endMove are stable

  // Two fingers pan + pinch-zoom (touch only — see useTouchGestures). Screen
  // delta ÷ zoom so the rack sticks to the fingers.
  const onTouchPan = useCallback((dx, dy) => {
    const p = panOffsetRef.current, z = zoomRef.current
    moveTo({ x: p.x + dx / z, y: p.y + dy / z })
  }, [moveTo])
  // Anchored on the fingers: predict the origin at z0 and z1 and shift pan so
  // the content point under the midpoint stays put.
  const onTouchZoom = useCallback((f, mid) => {
    startMove()
    const m = move.current
    if (!m) return
    const z0 = zoomRef.current, z1 = clampZoom(z0 * f), p = panOffsetRef.current
    const o0 = originAt(m, z0), o1 = originAt(m, z1)
    const mx = mid.x - m.left, my = mid.y - m.top
    moveTo({ x: p.x + (mx - o1.x) / z1 - (mx - o0.x) / z0, y: p.y + (my - o1.y) / z1 - (my - o0.y) / z0 }, z1)
  }, [startMove, moveTo])
  /* the wheel listener (pinch) reads the touch path through a ref, set after render — `onTouchZoom` is stable */
  useLayoutEffect(() => { onTouchZoomRef.current = onTouchZoom }, [onTouchZoom])
  useTouchGestures(rackOuterRef, { onPan: onTouchPan, onZoom: onTouchZoom, onStart: startMove, onEnd: endMove })

  // A consumer's zoom control (Create's − % + bar) drives THIS zoom, and reads
  // it back — one store, the one the keys, wheel and pinch already write.
  useEffect(() => { onZoomChange?.(zoom) }, [zoom, onZoomChange])
  useEffect(() => { if (zoomSetterRef) zoomSetterRef.current = zoomTo }, [zoomSetterRef, zoomTo])

  // Keybindings: space pan, 1-9 snap, +/-/0 zoom, F fps, Z fit height
  useEffect(() => {
    const noInput = (e) => !e.target.closest('input, textarea')
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && noInput(e)) {
        e.preventDefault()
        spaceDown.current = true
        spacePressAt.current = performance.now()
        spaceDragged.current = false
        if (rackOuterRef.current) rackOuterRef.current.style.cursor = 'grab'
      }
      if (noInput(e) && !e.metaKey && !e.ctrlKey && '=+-0zZ123456789'.includes(e.key)) endMove()
      if (noInput(e) && !e.metaKey && !e.ctrlKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomTo(z => Math.min(MAX_ZOOM, z + 0.1)) }
        if (e.key === '-') { e.preventDefault(); zoomTo(z => Math.max(MIN_ZOOM, z - 0.1)) }
        if (e.key === '0') { e.preventDefault(); zoomTo(1) }
        // F: the fps readout (plan 16 W6.2, fxr's key)
        if (e.key === 'f' || e.key === 'F') { e.preventDefault(); setShowFps(v => !v) }
        // Z: fit height — the whole rack's height in the view (snapPadding top and bottom), then snap 7 once it has laid out
        if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault()
          const el = rackRef.current
          const outer = rackOuterRef.current
          if (!el || !outer) return
          const h = el.getBoundingClientRect().height / zoomRef.current
          zoomTo(clampZoom((outer.getBoundingClientRect().height - 2 * snapPadding) / h))
          requestAnimationFrame(() => requestAnimationFrame(() => {
            endMove()
            const rect = el.getBoundingClientRect()
            const cr = outer.getBoundingClientRect()
            const z = zoomRef.current
            setPanOffset(prev => ({ x: prev.x + (cr.left + snapPadding - rect.left) / z, y: prev.y + (cr.top + snapPadding - rect.top) / z }))
          }))
        }
      }
      // Snap view: 7 8 9 = top, 4 5 6 = middle, 1 2 3 = bottom
      if (noInput(e) && !e.metaKey && !e.ctrlKey && '123456789'.includes(e.key)) {
        e.preventDefault()
        const el = rackRef.current
        const outer = rackOuterRef.current
        if (!el || !outer) return
        const rect = el.getBoundingClientRect()
        const cr = outer.getBoundingClientRect()
        const vw = cr.width
        const vh = cr.height
        const p = snapPadding
        const targets = {
          7: { x: cr.left + p, y: cr.top + p },
          8: { x: cr.left + (vw - rect.width) / 2, y: cr.top + p },
          9: { x: cr.left + vw - p - rect.width, y: cr.top + p },
          4: { x: cr.left + p, y: cr.top + (vh - rect.height) / 2 },
          5: { x: cr.left + (vw - rect.width) / 2, y: cr.top + (vh - rect.height) / 2 },
          6: { x: cr.left + vw - p - rect.width, y: cr.top + (vh - rect.height) / 2 },
          1: { x: cr.left + p, y: cr.top + vh - p - rect.height },
          2: { x: cr.left + (vw - rect.width) / 2, y: cr.top + vh - p - rect.height },
          3: { x: cr.left + vw - p - rect.width, y: cr.top + vh - p - rect.height },
        }
        const t = targets[e.key]
        const dx = (t.x - rect.left) / zoomRef.current
        const dy = (t.y - rect.top) / zoomRef.current
        setPanOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }))
      }
    }
    // Transport: a clean space tap toggles the patch's timing roots (hooks/transport.js, shared with the stage)
    const toggleTransport = () => toggleTransportOf(connectionsRef.current, modulesRef)
    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        if (spaceDown.current && !spaceDragged.current && performance.now() - spacePressAt.current < 250) {
          toggleTransport()
        }
        spaceDown.current = false
        if (rackOuterRef.current) rackOuterRef.current.style.cursor = ''
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp) }
  }, [zoomTo, endMove]) // eslint-disable-line react-hooks/exhaustive-deps -- as it stood before plan 24: connectionsRef, modulesRef, setPanOffset, snapPadding not listed

  // Snap to position 7 (top-left) on mount; on mobile under the top row, whose foot `topRef` measures
  const topRef = useRef(null)
  const openedRef = useRef(null)
  const initialSnapRef = useRef(false)
  useEffect(() => {
    if (initialSnapRef.current) return
    const el = rackRef.current
    const outer = rackOuterRef.current
    if (!el || !outer) return
    initialSnapRef.current = true
    requestAnimationFrame(() => requestAnimationFrame(() => {
      endMove()
      const rect = el.getBoundingClientRect()
      const cr = outer.getBoundingClientRect()
      const p = snapPadding
      const dx = (cr.left + p - rect.left) / zoomRef.current
      const dy = (cr.top + (topRef.current?.offsetHeight || p) - rect.top) / zoomRef.current
      setPanOffset(prev => (openedRef.current = { x: prev.x + dx, y: prev.y + dy }))
    }))
  })
  /* is the rack away from where it opened: read off the state, which a movement writes once, at its end */
  useEffect(() => { const o = openedRef.current; onMoved?.(!!o && (Math.abs(o.x - panOffset.x) > 1 || Math.abs(o.y - panOffset.y) > 1)) }, [panOffset, onMoved])

  // `gridRef`: a consumer may host the grid on a bigger box than this viewport
  // (Create paints it on the whole page — user, 2026-08-27: the dots are not
  // clipped, at all). Same cell, same offset, so it still rides zoom and pan.
  useLayoutEffect(() => {
    const el = gridRef?.current
    if (!el || !dotGrid) return
    el.style.setProperty('background-image', DOT_GRID_IMAGE)
    el.style.setProperty('background-size', `${DOT_GRID_SIZE * zoom}px ${DOT_GRID_SIZE * zoom}px`)
    el.style.setProperty('background-position', `${panOffset.x * zoom}px ${panOffset.y * zoom}px`)
  }, [gridRef, dotGrid, zoom, panOffset.x, panOffset.y])

  /* the refs follow the state; a render that lands in the middle of a movement wrote the old place, so it is drawn again */
  useLayoutEffect(() => {
    hasGrid.current = dotGrid
    if (move.current?.drawn) { drawMove(); return }
    zoomRef.current = zoom
    panOffsetRef.current = panOffset
  }, [dotGrid, zoom, panOffset, drawMove])

  /* the output frame's press: the rack slides until that module is in the middle of the view */
  const goTo = useCallback((id) => {
    endMove()
    const outer = rackOuterRef.current, el = rackRef.current?.querySelector(`[data-module-id="${CSS.escape(id)}"]`)
    if (!outer || !el) return
    const r = el.getBoundingClientRect(), c = outer.getBoundingClientRect(), z = zoomRef.current
    setPanOffset((p) => ({ x: p.x + (c.left + c.width / 2 - r.left - r.width / 2) / z, y: p.y + (c.top + c.height / 2 - r.top - r.height / 2) / z }))
  }, [setPanOffset, endMove])

  return (
    <RenderControlProvider value={controlRef}>
      <div
        ref={rackOuterRef}
        onPointerDown={handlePanDown}
        style={{
          flex: 1, minHeight: 0, overflow: 'hidden', display: 'grid', placeItems: 'center', position: 'relative',
          /* every touch on the viewport is ours — including the margin around the
             rack, which on Create is most of the screen. */
          touchAction: 'none',
          ...(dotGrid && !gridRef ? {
            backgroundImage: DOT_GRID_IMAGE,
            backgroundSize: `${DOT_GRID_SIZE * zoom}px ${DOT_GRID_SIZE * zoom}px`,
            backgroundPosition: `${panOffset.x * zoom}px ${panOffset.y * zoom}px`,
          } : null),
          ...style,
        }}
      >
        <span ref={topRef} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 h-(--kol-mobile-work-top) w-px" />
        <div ref={rackRef} className="relative" style={{ zoom, width: caseWidth(rack.caseHp), transform: `translate(${panOffset.x}px, ${panOffset.y}px)`, transformOrigin: '0 0', touchAction: 'none' }}>
          <PatchCableOverlay containerRef={rackRef} cableVisibility={cableVisibility} cableLocked={cableLocked} onCableUnlock={() => setCableLocked(false)} />
          <RackView
            rows={rack.rows}
            caseHp={rack.caseHp}
            editMode={editModeOverride !== undefined ? editModeOverride : rack.editMode}
            onSendToWorkbench={rack.sendToWorkbench}
            onSwapInRow={rack.swapInRow}
            onMoveToRow={rack.moveToRow}
            onDelete={deleteModule}
            rowRefs={rowRefs}
          />
        </div>

        <FpsChip show={showFps} />

        {output && <OutputPicture rows={rack.rows} connections={routing.connections} fieldRef={rackRef} onGo={goTo} />}
      </div>
    </RenderControlProvider>
  )
}
