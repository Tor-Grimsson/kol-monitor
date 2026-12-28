// RasterFace — the rack face of every raster module (plan 23, 4.1; laid out by plan 26, 1.1), put together here from
// kol-hardware's own parts. A module hands over its rows (`makeRasterModule`: `layout`, or `rows` by hand) and this
// draws them as kol-hardware's own faces are drawn: the screen on top at the picture's shape, the rows spread down
// the panel, each knob with its CV jack beside it, the jacks along the bottom with the inputs left and the outputs
// right. The open field's `OutlineBody` draws the same description. Local (his word 2026-12-27).
import { ControlKnob, KnobCv, LabeledJack, LED, LedToggle, ModuleJacks } from '@kolkrabbi/kol-hardware'
import { Stepper } from '@kolkrabbi/kol-component'
import JackSocket from '../../modules/utility/JackSocket'

const WORD = 'kol-hw-label text-fg-32 uppercase leading-none'
const LINE = 'border-[length:var(--kol-hw-line)]'

function Part({ id, part: p, stack }) {
  if (p.kind === 'select') {
    const name = (o) => o.label ?? String(o.value)
    const at = p.options.find((o) => o.value === p.value) ?? p.options[0]
    return (
      <label data-ctl="select" className={`flex items-center gap-1 ${stack ? 'flex-col' : ''}`}>
        <span data-word className={WORD}>{p.label}</span>
        <Stepper size="xs" className="uppercase" options={p.options.map(name)} value={name(at)}
          onChange={(e) => p.onChange((p.options.find((o) => name(o) === e.target.value) ?? p.options[0]).value)} />
      </label>
    )
  }
  if (p.kind === 'knob') {
    const knob = { value: p.value, onChange: p.onChange, label: p.label, min: p.min, max: p.max, step: p.step, bipolar: p.bipolar, defaultValue: p.defaultValue }
    return (
      <div data-ctl="knob" className="flex justify-center">
        {p.cv
          ? <KnobCv jackComponent={JackSocket} moduleId={id} port={p.cv.port} active={p.cv.active} signalRef={p.cv.signalRef} {...knob} />
          : <ControlKnob variant="panel" size="xs" {...knob} />}
      </div>
    )
  }
  if (p.kind === 'toggle') return <div data-ctl="toggle" className="flex justify-center"><LedToggle size="sm" label={p.label} value={p.value} onChange={p.onChange} /></div>
  return (
    <button data-ctl="button" type="button" onClick={p.onClick} aria-pressed={p.lit ? 'true' : undefined}
      className={`${WORD} ${LINE} rounded-[2px] px-1.5 py-1 hover:text-fg-96 ${p.lit ? 'border-fg-96 text-fg-96!' : 'border-fg-32'}`}>{p.label}</button>
  )
}

/* a row of the face: knobs sit on the face's column grid, anything else is a centred line. A row with nothing in it
   keeps its height, so a paged face stands still when the unit changes. */
function Row({ id, row, layout }) {
  if (row.kind === 'knob') {
    return (
      <div data-row="knob" className="grid min-h-11 items-end" style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))` }}>
        {row.parts.map((p) => <Part key={p.name ?? p.label} id={id} part={p} />)}
      </div>
    )
  }
  return (
    <div data-row={row.kind} className={`flex items-center justify-center gap-x-2 gap-y-1 ${row.kind === 'select' && !layout.stack ? 'min-h-5' : ''} ${row.kind === 'mixed' ? 'flex-wrap' : ''}`}>
      {row.parts.map((p) => <Part key={p.name ?? p.label} id={id} part={p} stack={layout.stack} />)}
    </div>
  )
}

export default function RasterFace({ id, screen, rows = [], leds = [], ins = [], outs = [], layout = { cols: 3 } }) {
  const fill = !!screen && layout.screen === 'fill'
  const jack = (type) => (j) => <LabeledJack key={j.port} jackComponent={JackSocket} type={type} port={j.port} moduleId={id} active={j.active} signalRef={j.signalRef} label={j.label ?? j.port} size="sm" />
  return (
    <div data-raster-face className="flex h-full flex-col gap-1.5 pb-1">
      {/* the screen: the picture's own shape with the rows spread below it, or (`fill`) all the room the rows leave,
          the picture cropped to it */}
      {screen && (
        <canvas ref={screen.canvasRef} width={screen.width} height={screen.height} {...screen.attrs}
          className={`w-full rounded-[2px] ${LINE} border-fg-08 ${fill ? 'min-h-0 flex-1 object-cover' : 'aspect-video shrink-0'}`} />
      )}
      <div data-rows className={`flex flex-col ${fill ? 'shrink-0 gap-1' : 'min-h-0 flex-1 justify-evenly gap-1'}`}>
        {rows.map((row, i) => <Row key={i} id={id} row={row} layout={layout} />)}
        {leds.map((l) => (
          <div key={l.label} data-row="led" className="flex items-center justify-center gap-1">
            <LED active={l.on} size="sm" color={l.color} />
            <span data-word className={WORD}>{l.label}</span>
          </div>
        ))}
      </div>
      <div data-row="jacks" className="flex shrink-0 items-end justify-between gap-1">
        <ModuleJacks>{ins.map(jack('in'))}</ModuleJacks>
        <ModuleJacks>{outs.map(jack('out'))}</ModuleJacks>
      </div>
    </div>
  )
}
