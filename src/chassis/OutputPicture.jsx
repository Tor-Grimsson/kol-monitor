// OutputPicture — the patch's picture in the canvas's corner (plan 21, 1.3; shared since plan 22). A press takes the view to that card; a drag moves it, any edge or corner resizes it.
// The frame is KOL's `OutputFrame` (kol-shell 0.183.0), which moves, resizes and remembers its place itself. The engine half is here: which module's picture it is, and the copy once a frame.
import { useMemo, useRef } from 'react'
import { useCanvasLoop } from '../hooks/useCanvasLoop'
import { OutputFrame } from '@kolkrabbi/kol-shell'
import { MODULE_DEFS } from '../modules/registry'

const SCREENS = ['output', 'console', 'monitor', 'slitEcho', 'kaleidoscope', 'recorder', 'oscilloscope', 'scope', 'fx', 'feedback', 'color']

/* the module whose picture it is: the first kind in SCREENS that has a cable in, the last of that kind in the patch */
export function pictureModule(rows, connections) {
  const fed = new Set(connections.map((c) => c.toModuleId))
  const all = rows.flatMap((r) => r.modules).filter((m) => fed.has(m.id))
  for (const type of SCREENS) { const m = all.findLast((x) => x.type === type); if (m) return m }
  return null
}

export default function OutputPicture({ rows, connections, fieldRef, onGo }) {
  const mod = useMemo(() => pictureModule(rows, connections), [rows, connections])
  return mod && <Frame key={mod.id} mod={mod} fieldRef={fieldRef} onGo={onGo} />
}

function Frame({ mod, fieldRef, onGo }) {
  const ref = useRef(null)
  const label = MODULE_DEFS[mod.type]?.label ?? 'Output'
  useCanvasLoop(ref, () => {
    const to = ref.current, from = fieldRef.current?.querySelector(`[data-module-id="${CSS.escape(mod.id)}"] canvas`)
    if (!to?.width || !from?.width || !from.height) return
    const ratio = `${from.width} / ${from.height}`
    if (to.style.aspectRatio !== ratio) to.style.aspectRatio = ratio
    to.getContext('2d').drawImage(from, 0, 0, to.width, to.height)
  })
  /* bottom left, so the framerate has the bottom right */
  return <OutputFrame corner="bottom-left" storageKey="monitor-output" label={label} onGo={() => onGo(mod.id)} canvasRef={ref} />
}
