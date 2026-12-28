// StageCanvas — the full-bleed screen. A bare canvas that taps one module's
// output port and hands it to `drawSignal`, the same renderer every display
// module uses. Not a blown-up display module: no 12HP aspect baked in, no
// panel chrome to hide, and the tap costs the render loop nothing — the loop
// already stashes each module's frame on its registry descriptor
// (`mod.lastOutputs`, useRenderLoop).
//
// Persistence is the partial-alpha clear-fill from ARCHITECTURE §1, not a
// shader. trails 0 = opaque wipe, 100 = never clears. Gamma-curved to match
// the Output/Recorder trails knob.
//
// The ground is the theme's: idle, the screen is black in dark and white in light; under a playing signal it is black
// in both, because the signals' default inks (drawSignal) are white and green.

import { useLayoutEffect, useRef } from 'react'
import { resolveCssColor } from '@kolkrabbi/kol-component'
import { useTheme } from '@kolkrabbi/kol-framework'
import { useCanvasLoop } from '../hooks/useCanvasLoop'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { readScalar } from '../hooks/signals'
import { drawSignal } from '../modules/display/drawSignal'

const BUF_LEN = 128

export default function StageCanvas({ tap, trails = 0 }) {
  const canvasRef = useRef(null)
  const { modulesRef } = useModuleRegistry()
  const historyRef = useRef(new Float32Array(BUF_LEN))
  const writeIdxRef = useRef(0)

  // Hot-path mirrors — the draw callback is registered once and must not close
  // over stale props (same rule modules follow for `process`).
  const tapRef = useRef(tap)
  tapRef.current = tap
  const wipeRef = useRef(1)
  wipeRef.current = 1 - Math.pow(Math.max(0, Math.min(100, trails)) / 100, 0.3)
  // The two grounds, read off the tokens when the theme changes, never per frame
  const { theme } = useTheme()
  const groundsRef = useRef({})
  const lastGroundRef = useRef(null)
  useLayoutEffect(() => {
    groundsRef.current = { idle: resolveCssColor('var(--kol-surface-ab-split)'), playing: resolveCssColor('var(--kol-color-ab-black)') }
  }, [theme])

  useCanvasLoop(canvasRef, () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height

    const t = tapRef.current
    const mod = t && modulesRef.current.get(t.module)
    // A disabled module is skipped by the render loop before `process`, so its
    // lastOutputs is the frame it stopped on — check the ref, not the buffer.
    const signal = mod && (!mod.enabledRef || mod.enabledRef.current) ? mod.lastOutputs?.[t.port] : null

    // a new ground wipes the screen whole, or full trails would keep the old one for good
    const ground = signal ? groundsRef.current.playing : groundsRef.current.idle
    ctx.globalAlpha = ground === lastGroundRef.current ? wipeRef.current : 1
    lastGroundRef.current = ground
    ctx.fillStyle = ground
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
    if (!signal) return

    if (signal.type === 'scalar') {
      historyRef.current[writeIdxRef.current] = readScalar(signal)
      writeIdxRef.current = (writeIdxRef.current + 1) % BUF_LEN
    }

    drawSignal(ctx, signal, 0, 0, w, h, historyRef.current, writeIdxRef.current, BUF_LEN, null, true)
  })

  return (
    <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
  )
}
