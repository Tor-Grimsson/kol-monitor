// OutlineBody — one body for any module on the open field (plan 21, 2.2). Inputs down the left, outputs down the
// right, the controls between them, a screen above when the module has one. The card is as big as its content.
// Local to the field (his word 2026-12-27): the layout is here and the look in `look.js`. The parts are the rack's own
// (the wired jack, the knob seam, kol-hardware's toggle and LED); on the field their tokens draw them as outlines
// (monitor-overrides.css).
//
// What a body is made of, as `bodies.js` hands it over:
//   ins      [{ port, label, active, signalRef }]
//   outs     [{ port, label, signalRef }]
//   knobs    [{ label, value, onChange, min, max, bipolar, defaultValue, cv: { port, active, signalRef } }]
//   flips    [{ labelA, labelB, value, onChange, led: { on, color } }]   a two-way switch, up is `labelA` and true
//   toggles  [{ label, value, onChange }]
//   selects  [{ label, value, onChange, options: [{ value, label }] }]
//   leds     [{ label, on, color }]
//   buttons  [{ label, onClick }]
//   screen   { canvasRef, width, height, attrs }   the module's own canvas, drawn by its engine; `attrs` its data attributes
//   steps    { values, gates, current, stops, onStep(i, value), onGate(i, gate) }   a row of step faders, each with its three-way gate and LED
//   faders   [{ label, value, onChange, on: { value, onChange } }]   upright faders with a track, each with its on switch
//   columns  how many controls sit side by side (default 3)
import { FlipToggle, LedToggle, LED } from '@kolkrabbi/kol-hardware'
import JackSocket from '../modules/utility/JackSocket'
import Knob from '../modules/parametric/Knob'
import Fader from '../modules/parametric/Fader'
import { useFieldUnit } from './FieldContext.jsx'
import { WORD, OPTION, MARK } from './look.js'

const word = WORD
const show = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(1)) : v)

/* the dot that marks a part as shown on its unit's closed face; drawn only while the unit is entered */
function Mark({ unit, k }) {
  if (!unit?.marking) return null
  const on = unit.shown.has(k)
  return <button type="button" data-mark={k} aria-pressed={on} aria-label="Show on the closed unit" onClick={() => unit.onMark(k)}
    className={`${MARK} size-1.5 shrink-0 cursor-pointer`} />
}

function Port({ type, id, port, label, active, signalRef, unit }) {
  return (
    <div className={`flex items-center gap-1.5 ${type === 'out' ? 'flex-row-reverse' : ''}`}>
      <JackSocket type={type} port={port} moduleId={id} active={active} signalRef={signalRef} size="sm" />
      <span className={word}>{label ?? port}</span>
      <Mark unit={unit} k={`${id}:${type}:${port}`} />
    </div>
  )
}

const GATE_LED = ['green', 'yellow', 'red']

/* a row of step faders: a 1px track, an outlined cap dragged up and down, the playing step's cap lit */
function Steps({ values, gates, current, stops = 10, onStep, onGate }) {
  const drag = (i, e) => {
    e.preventDefault()
    const y0 = e.clientY, v0 = values[i]
    const move = (ev) => onStep(i, Math.round(Math.max(0, Math.min(stops - 1, v0 + ((y0 - ev.clientY) * 0.8) / 10))))
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  return (
    <div data-steps className="flex justify-center gap-3">
      {values.map((v, i) => (
        <div key={i} className="flex flex-col items-center gap-2">
          <div data-step={i} onPointerDown={(e) => drag(i, e)} className="relative h-24 w-3 cursor-ns-resize touch-none">
            <div data-step-track className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-(--kol-ui-line-strong)" />
            <div className={`absolute inset-x-0 h-3 rounded-[1px] border ${i === current ? 'border-(--kol-ctl-led-red) bg-(--kol-ctl-led-red)' : 'border-(--kol-fg-48) bg-(--kol-surface-primary)'}`}
              style={{ bottom: `calc(${((v + 1) / (stops + 1)) * 100}% - 6px)` }} />
          </div>
          <FlipToggle value={gates[i]} onChange={(g) => onGate(i, g)} positions={3} />
          <LED active size="sm" color={i === current ? 'red' : GATE_LED[gates[i]] ?? 'red'} />
        </div>
      ))}
    </div>
  )
}

export default function OutlineBody({ id, ins = [], outs = [], knobs = [], flips = [], toggles = [], selects = [], leds = [], buttons = [], screen, steps, faders = [], columns = 3 }) {
  const unit = useFieldUnit()
  /* in a closed unit: only the parts marked as shown. The screen stays mounted and hidden, its engine draws on. */
  if (unit?.compact) {
    const has = (k) => unit.shown.has(`${id}:${k}`)
    ins = ins.filter((p) => has(`in:${p.port}`))
    outs = outs.filter((p) => has(`out:${p.port}`))
    knobs = knobs.filter((k) => has(`knob:${k.label}`) || (k.cv && has(`in:${k.cv.port}`)))
    flips = toggles = selects = leds = faders = buttons = []
    steps = null
  }
  const controls = knobs.length + flips.length + toggles.length + selects.length + leds.length + buttons.length
  return (
    <div data-module-parts className={`flex flex-col gap-2 ${unit?.compact ? '' : 'p-1.5'}`}>
      {screen && (
        <canvas {...screen.attrs} ref={screen.canvasRef} width={screen.width ?? 320} height={screen.height ?? 180}
          className={`rounded-(--kol-radius-4) border border-(--kol-ui-line) ${unit?.compact ? 'hidden' : 'block'}`} style={{ width: screen.width ?? 320, height: screen.height ?? 180 }} />
      )}
      {steps && <Steps {...steps} />}
      {faders.length > 0 && (
        <div data-faders className="flex justify-center gap-4">
          {faders.map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1.5">
              <Fader value={f.value} onChange={f.onChange} direction="vertical" height={96} />
              <span className={word}>{f.label}</span>
              {f.on && <LedToggle value={!!f.on.value} size="sm" onChange={() => f.on.onChange(!f.on.value)} />}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-stretch gap-4">
        {ins.length > 0 && (
          <div className="flex flex-col justify-center gap-2">
            {ins.map((p) => <Port key={p.port} type="in" id={id} unit={unit} {...p} />)}
          </div>
        )}
        {controls > 0 && (
          <div className="grid flex-1 items-start justify-items-center gap-x-3 gap-y-2" style={{ gridTemplateColumns: `repeat(${Math.min(columns, controls)}, auto)` }}>
            {selects.map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-1" style={{ gridColumn: '1 / -1' }}>
                <span className={word}>{s.label}</span>
                {/* a long list steps through its options, one shown (plan 23, 4.2: sixteen blends, twelve units) */}
                {s.options.length > 6 && (() => {
                  const at = Math.max(0, s.options.findIndex((o) => o.value === s.value)), go = (d) => s.onChange(s.options[(at + d + s.options.length) % s.options.length].value)
                  return (
                    <div data-select-step className="flex items-center gap-1">
                      <button type="button" aria-label="Previous" onClick={() => go(-1)} className={`${WORD} ${OPTION} cursor-pointer px-1.5 py-0.5`}>‹</button>
                      <span aria-pressed="true" className={`${WORD} ${OPTION} min-w-16 px-1.5 py-0.5 text-center`}>{s.options[at].label ?? s.options[at].value}</span>
                      <button type="button" aria-label="Next" onClick={() => go(1)} className={`${WORD} ${OPTION} cursor-pointer px-1.5 py-0.5`}>›</button>
                    </div>
                  )
                })()}
                <div className={`flex-wrap justify-center gap-1 ${s.options.length > 6 ? 'hidden' : 'flex'}`}>
                  {s.options.map((o) => (
                    <button key={o.value} type="button" onClick={() => s.onChange(o.value)} aria-pressed={s.value === o.value}
                      className={`${WORD} ${OPTION} cursor-pointer px-1.5 py-0.5`}>
                      {o.label ?? o.value}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {knobs.map(({ cv, label, ...k }) => (
              <div key={label} className="flex flex-col items-center gap-0.5">
                <div className="flex items-center gap-1">
                  {cv && <JackSocket type="in" port={cv.port} moduleId={id} active={cv.active} signalRef={cv.signalRef} size="sm" />}
                  <Knob size="sm" {...k} />
                </div>
                <span className="flex items-center gap-1"><span className={word}>{label}</span><Mark unit={unit} k={`${id}:knob:${label}`} /></span>
                <span className={`${WORD} text-(--kol-fg-body)! tabular-nums`}>{show(k.value)}</span>
              </div>
            ))}
            {flips.map((f, i) => (
              <div key={i} className="flex items-center gap-1">
                {f.led && <LED active={!!f.led.on} size="sm" color={f.led.color} />}
                <FlipToggle value={!!f.value} onChange={f.onChange} labelA={f.labelA} labelB={f.labelB} />
              </div>
            ))}
            {toggles.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <LedToggle value={!!t.value} size="sm" onChange={() => t.onChange(!t.value)} />
                <span className={word}>{t.label}</span>
              </div>
            ))}
            {buttons.map((b) => (
              <button key={b.label} type="button" onClick={b.onClick} className={`${word} rounded-(--kol-radius-4) border border-(--kol-ui-line) px-2 py-1`}>{b.label}</button>
            ))}
            {leds.map((l) => (
              <div key={l.label} className="flex flex-col items-center gap-1">
                <LED active={!!l.on} size="sm" color={l.color} />
                <span className={word}>{l.label}</span>
              </div>
            ))}
          </div>
        )}
        {outs.length > 0 && (
          <div className="ml-auto flex flex-col justify-center gap-2">
            {outs.map((p) => <Port key={p.port} type="out" id={id} unit={unit} {...p} />)}
          </div>
        )}
      </div>
    </div>
  )
}
