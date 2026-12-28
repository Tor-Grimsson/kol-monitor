// The raster module pattern (plan 23, W3), on ARCHITECTURE §4: `useModule`, refs on the hot path, `init`,
// `saveStateRef`. Every raster module is a description handed to `makeRasterModule`:
//
//   type, label          the registry key and the name on the frame
//   controls             [{ key, label, def, min, max, step, bipolar, options, toggle, cv }]  every saved value
//   view(values)         the controls on the face right now (a paged face shows one group); default all of them
//   ins, outs            [{ port, label, type }]   outs are always pictures
//   mods                 how many `m` inputs it has (3.9): each points at one knob with a depth
//   modPage(values)      a paged face shows where the `m` inputs point on a page of their own; default always
//   modTargets(values)   the knobs an `m` input can point at, [{ value, label }]; default the knobs on the face
//   bypass               { in, out }
//   screen               the out it shows on its own screen, or none
//   file                 { accept, label, pick(file, { state, set }) }   a file button and a drop on the module
//   buttons(values, { set, setMany })   further buttons on the face, [{ label, onClick, lit }] (plan 26, 1.1)
//   face                 'style': the face on the house style (plan 27); unset, the face of plan 26 until W2
//   layout               how the face is laid out (plan 26, 1.1), read by the rack face and the field body alike:
//                        { cols: knobs in a row, selectCols: selects in a row, buttonCols: buttons in a row, knobRows, selectRows: rows kept even when
//                          the picked unit has fewer, stack: a select's name above it, screen: 'fill' lets the
//                          screen take the room the rows leave (the default is the picture's own shape) }
//   rows(values)         the rows by hand, [[key, key], ...], when chunking by `cols` is not the face (Mix: a channel a cell)
//   dispose(state)       when the module is taken away
//   `state.note` is shown as a fault line on the face, `state.info` as a plain one.
//   process(ctx)         ctx = { inputs, v, kit, dt, t, state, wired, outWired } → { port: frame }
//
// The work is done in `process`, in the loop's order, so the module after it reads this frame.
import { useEffect, useMemo, useRef, useState } from 'react'
import Face from '../field/Face.jsx'
import Module from '../modules/utility/Module'
import { useCanvasLoop } from '../hooks/useCanvasLoop'
import { useModuleBypass } from '../hooks/useModuleBypass'
import { useModuleEnabled } from '../hooks/useModuleEnabled.js'
import { useModule, useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { useConnectedPorts } from '../hooks/usePatchRouting.jsx'
import { raster, readScalar } from '../hooks/signals'
import { drawRaster } from '../modules/display/drawSignal'
import { supported } from './engine/engine.js'
import { useRasterKit } from './engine/kit.js'
import RasterFace from './faces/RasterFace.jsx'
import RasterFaceBefore from './faces/RasterFaceBefore.jsx'

const NO_PORTS = new Set()
const NONE = '—'
const clamp = (n, lo, hi) => (n < lo ? lo : n > hi ? hi : n)

export function makeRasterModule(def) {
  const controls = def.controls ?? []
  const byKey = Object.fromEntries(controls.map((c) => [c.key, c]))
  const mods = def.mods ?? 0
  // plan 27, W1: FX alone wears the face on the house style (`face: 'style'`); the rest follow in W2
  const Hardware = def.face === 'style' ? RasterFace : RasterFaceBefore
  const defaults = Object.fromEntries(controls.map((c) => [c.key, 'def' in c ? c.def : c.options ? c.options[0].value : c.toggle ? false : c.min ?? 0]))
  for (let i = 1; i <= mods; i++) { defaults[`m${i}t`] = ''; defaults[`m${i}d`] = 50 }
  const view = def.view ? (values) => def.view(values) : () => controls
  const layout = { cols: 3, selectCols: 1, knobRows: 0, selectRows: 0, stack: false, screen: 'video', buttonCols: 5, ...def.layout }
  const chunk = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out }
  const inputs = {}
  for (const p of def.ins ?? []) inputs[p.port] = p.type === 'raster' ? { type: 'raster' } : p.type === 'any' ? { type: 'any' } : { type: p.type }
  for (const c of controls) if (c.cv) inputs[c.key] = { type: 'scalar', cv: 'offset' }
  for (let i = 1; i <= mods; i++) inputs[`m${i}`] = { type: 'scalar', cv: 'offset' }
  const outputs = Object.fromEntries((def.outs ?? []).map((p) => [p.port, { type: 'raster' }]))
  const inPorts = Object.keys(inputs)

  function Panel({ label, enabled, onToggle, bypass, onBypass, onFile, fileRef, ...spec }) {
    const take = (e) => { const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); e.stopPropagation(); onFile(f) }
    return (
      <Module label={label} enabled={enabled} onToggle={onToggle} bypass={bypass} onBypass={onBypass}>
        {def.file && onFile
          ? <div className="contents" onDragOver={(e) => e.preventDefault()} onDrop={take}>
              <Face type={def.type} hardware={Hardware} {...spec} />
              <input ref={fileRef} type="file" accept={def.file.accept} data-raster-file={spec.id} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
            </div>
          : <Face type={def.type} hardware={Hardware} {...spec} />}
      </Module>
    )
  }

  // the face's parts from the values, shared by the live module and its preview
  function spec(id, values, set, wired, refs, canvasRef, note, info, fileRef, setMany) {
    const shown = view(values).filter((c) => c.label)
    const knobKeys = shown.filter((c) => !c.options && !c.toggle)
    const part = (c) => ({ name: c.key, label: c.label ?? c.key, value: values[c.key] ?? c.def, onChange: (v) => set(c.key, v) })
    const selects = shown.filter((c) => c.options).map((c) => ({ ...part(c), options: c.options }))
    const knobs = knobKeys.map((c) => ({ ...part(c), min: c.min ?? 0, max: c.max ?? 100, step: c.step, bipolar: c.bipolar, defaultValue: c.def ?? byKey[c.key]?.def,
      cv: byKey[c.key]?.cv ? { port: c.key, active: wired.has(c.key), signalRef: refs.ins[c.key] } : undefined }))
    const toggles = shown.filter((c) => c.toggle).map(part)
    const ins = (def.ins ?? []).map((p) => ({ port: p.port, label: p.label ?? p.port, active: wired.has(p.port), signalRef: refs.ins[p.port] }))
    const onModPage = mods > 0 && (def.modPage ? def.modPage(values) : true)
    const targets = def.modTargets ? def.modTargets(values) : knobKeys.map((c) => ({ value: c.key, label: c.label ?? c.key }))
    for (let i = 1; i <= mods; i++) {
      ins.push({ port: `m${i}`, label: `m${i}`, active: wired.has(`m${i}`), signalRef: refs.ins[`m${i}`] })
      if (!onModPage) continue
      // where this input points: one of the knobs on the face now, and how far it moves it
      selects.push({ name: `m${i}t`, label: `m${i}`, value: values[`m${i}t`], onChange: (v) => set(`m${i}t`, v), options: [{ value: '', label: NONE }, ...targets] })
      knobs.push({ name: `m${i}d`, label: `dep ${i}`, value: values[`m${i}d`], onChange: (v) => set(`m${i}d`, v), min: -100, max: 100, bipolar: true, defaultValue: 50 })
    }
    const outs = (def.outs ?? []).map((p) => ({ port: p.port, label: p.label ?? p.port, signalRef: refs.outs[p.port] }))
    const leds = note ? [{ label: note, on: true, color: 'red' }] : info ? [{ label: info, on: false }] : []
    const buttons = def.file ? [{ label: def.file.label, onClick: () => fileRef?.current?.click() }] : []
    if (def.buttons) buttons.push(...def.buttons(values, { set, setMany: setMany ?? (() => {}) }))
    // the rows of the face: by hand when the module names them, else selects then knobs, chunked by the layout
    const kinds = [['select', selects], ['knob', knobs], ['toggle', toggles]]
    const byPart = {}
    for (const [kind, list] of kinds) for (const x of list) byPart[x.name] = { kind, ...x }
    let rows
    if (def.rows) rows = def.rows(values).map((keys) => ({ kind: 'mixed', parts: keys.map((k) => byPart[k]).filter(Boolean) })).filter((r) => r.parts.length)
    else {
      const sel = chunk(selects.map((x) => ({ kind: 'select', ...x })), layout.selectCols).map((parts) => ({ kind: 'select', parts }))
      while (sel.length < layout.selectRows) sel.push({ kind: 'select', parts: [] })
      const kn = chunk([...knobs.map((x) => ({ kind: 'knob', ...x })), ...toggles.map((x) => ({ kind: 'toggle', ...x }))], layout.cols).map((parts) => ({ kind: 'knob', parts }))
      while (kn.length < layout.knobRows) kn.push({ kind: 'knob', parts: [] })
      rows = [...sel, ...kn]
    }
    for (const parts of chunk(buttons.map((b) => ({ kind: 'button', ...b })), layout.buttonCols)) rows.push({ kind: 'mixed', parts })
    return { id, selects, knobs, toggles, leds, buttons, ins, outs, rows, layout, columns: layout.cols,
      screen: def.screen ? { canvasRef, width: 240, height: 135, attrs: { 'data-raster-screen': def.type } } : undefined }
  }

  const still = { ins: Object.fromEntries(inPorts.map((p) => [p, { current: null }])), outs: Object.fromEntries(Object.keys(outputs).map((p) => [p, { current: null }])) }

  function Preview({ id, init }) {
    return <Panel label={def.label} enabled={false} onToggle={() => {}} {...spec(id, { ...defaults, ...init }, () => {}, NO_PORTS, still, { current: null }, null, null, null)} />
  }

  function Live({ id, init }) {
    const [values, setValues] = useState(() => ({ ...defaults, ...init }))
    const [note, setNote] = useState(null)
    const [info, setInfo] = useState(null)
    const infoRef = useRef(null)
    const fileRef = useRef(null)
    const [enabled, setEnabled] = useModuleEnabled()
    const [bypass, setBypass] = useModuleBypass(false)
    const wired = useConnectedPorts(id)
    const kit = useRasterKit()
    const registry = useModuleRegistry()
    const canvasRef = useRef(null)
    const valuesRef = useRef(values); valuesRef.current = values
    const wiredRef = useRef(wired); wiredRef.current = wired
    const noteRef = useRef(null)
    const state = useRef({}).current
    const eff = useRef({}).current
    const refs = useMemo(() => ({ ins: Object.fromEntries(inPorts.map((p) => [p, { current: null }])), outs: Object.fromEntries(Object.keys(outputs).map((p) => [p, { current: null }])) }), [])
    const set = (key, v) => setValues((s) => (s[key] === v ? s : { ...s, [key]: v }))
    const setMany = (next) => setValues((s) => ({ ...s, ...next }))
    const say = (text) => { if (noteRef.current !== text) { noteRef.current = text; setNote(text) } }

    const saveStateRef = useRef(values); saveStateRef.current = values
    const tell = (text) => { if (infoRef.current !== text) { infoRef.current = text; setInfo(text) } }
    useEffect(() => { state.gone = false; return () => def.dispose?.(state) }, [state])
    const onFile = def.file ? (file) => def.file.pick(file, { state, set }) : undefined

    useModule({
      id, stateRef: saveStateRef, inputs, outputs, bypass: def.bypass,
      process: (ins, dt, t) => {
        const vals = valuesRef.current
        for (const p of inPorts) refs.ins[p].current = ins[p]
        // the knobs as the loop hears them: the value, plus its own CV, plus any `m` input pointed at it
        for (const k in vals) eff[k] = vals[k]
        for (const c of controls) if (c.cv && ins[c.key]) eff[c.key] = clamp(vals[c.key] + (readScalar(ins[c.key]) / 100) * ((c.max ?? 100) - (c.min ?? 0)), c.min ?? 0, c.max ?? 100)
        for (let i = 1; i <= mods; i++) {
          const key = vals[`m${i}t`], sig = ins[`m${i}`], c = key && byKey[key]
          if (!c || !sig) continue
          eff[key] = clamp(eff[key] + (readScalar(sig) / 100) * (vals[`m${i}d`] / 100) * ((c.max ?? 100) - (c.min ?? 0)), c.min ?? 0, c.max ?? 100)
        }
        if (!supported()) { say('needs WebGL2'); return null }
        const frames = def.process({ inputs: ins, v: eff, kit, dt, t, state, wired: wiredRef.current, outWired: registry.modulesRef.current.get(id)?.outWired ?? NO_PORTS, id }) ?? {}
        say(kit.full ? 'out of video memory' : state.note ?? null)
        tell(state.info ?? null)
        const out = {}
        for (const p in outputs) { const f = frames[p]; out[p] = f ? (f.type === 'raster' ? f : raster(f)) : null; refs.outs[p].current = out[p] }
        return out
      },
    })

    useCanvasLoop(canvasRef, () => {
      const canvas = canvasRef.current
      if (!canvas || !def.screen) return
      const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height
      if (!w || !h) return
      ctx.clearRect(0, 0, w, h)
      const sig = enabled ? refs.outs[def.screen]?.current : null
      if (sig) drawRaster(ctx, sig, 0, 0, w, h)
    })

    return <Panel label={def.label} enabled={enabled} onToggle={() => setEnabled(!enabled)} bypass={def.bypass ? bypass : undefined} onBypass={def.bypass ? () => setBypass(!bypass) : undefined}
      onFile={onFile} fileRef={fileRef} {...spec(id, values, set, wired, refs, canvasRef, note, info, fileRef, setMany)} />
  }

  return function RasterModule({ id = `${def.type}1`, init, preview }) {
    return preview ? <Preview id={id} init={init} /> : <Live id={id} init={init} />
  }
}
