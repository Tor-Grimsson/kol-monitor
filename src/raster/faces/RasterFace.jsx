// RasterFace — the rack face of a raster module, on the style Monitor's module faces already have (plan 27). Every
// choice here is read off `docs`' style table (plan 27, "The style, read from the source"; kol-hardware's 56 faces):
//
//   sections        a thin rule between them: screen and choices, knobs, toggles, jacks      (Divider, 25 faces)
//   a screen        takes the room the rest leaves                                           (Monitor, Raster, Slit-Echo)
//   two ways        a flip switch, its two words along it                                    (FlipToggle, 9 faces)
//   on and off      an LED toggle, its word beside the light, toggles in a row of their own  (LedToggle, 18 faces)
//   a few things    words side by side, the picked one lit red, the rest dim                 (Dither)
//   a long list     a small menu                                                             (MenuDropdown: Colorizer, SVG)
//   a knob with CV  its jack above it, knobs in one wrapped row                              (ModuleCvKnob, 11 faces)
//   jacks           one centred row at the bottom under a rule, inputs then outputs          (Dither, Gen Hifi)
//
// A module hands over its parts (`makeRasterModule`) and decides nothing here. Local (his word 2026-12-27).
// Until plan 27's W2, only FX wears it; the other seven keep `RasterFaceBefore.jsx`.
import { ControlKnob, FlipToggle, KnobCv, LabeledJack, LED, LedToggle } from '@kolkrabbi/kol-hardware'
import { Divider, LabeledControl, MenuDropdown } from '@kolkrabbi/kol-component'
import JackSocket from '../../modules/utility/JackSocket'

const WORD = 'kol-hw-label uppercase leading-none'
const LIT = { color: 'var(--kol-ctl-led-red)' }, DIM = { color: 'var(--kol-fg-24)' }
const ROW = 'flex flex-wrap items-end justify-center gap-x-2 gap-y-1.5'
const FEW = 6 // up to this many named things are words side by side; more is a menu
const name = (o) => o.label ?? String(o.value)
const onOff = (p) => p.options.length === 2 && name(p.options[0]) === 'off' && name(p.options[1]) === 'on'

/* a few named things: words side by side, the picked one lit (Dither's engine and filter) */
function Words({ part: p }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
      {p.options.map((o) => (
        <span key={String(o.value)} role="button" aria-pressed={p.value === o.value} onClick={() => p.onChange(o.value)}
          className={`${WORD} cursor-pointer`} style={p.value === o.value ? LIT : DIM}>{name(o)}</span>
      ))}
    </div>
  )
}

function Choice({ part: p }) {
  const n = p.options.length
  const body = n === 2
    ? <FlipToggle variant="horizontal" value={p.value === p.options[0].value} onChange={(first) => p.onChange(p.options[first ? 0 : 1].value)} labelA={name(p.options[0])} labelB={name(p.options[1])} />
    : n <= FEW
      ? <Words part={p} />
      : <MenuDropdown size="xs" variant="grey" className="uppercase" ariaLabel={p.label} value={p.value} options={p.options.map((o) => ({ value: o.value, label: name(o) }))} onChange={p.onChange} />
  return (
    <div data-ctl={n === 2 ? 'flip' : n <= FEW ? 'words' : 'menu'} data-n={n} data-name={p.name} data-value={String(p.value)}>
      <LabeledControl variant="panel" label={p.label}>{body}</LabeledControl>
    </div>
  )
}

export default function RasterFace({ id, screen, selects = [], knobs = [], toggles = [], buttons = [], leds = [], ins = [], outs = [] }) {
  // an off and on choice is a toggle, with the other toggles
  const lights = [...selects.filter(onOff).map((p) => ({ name: p.name, label: p.label, value: p.value === p.options[1].value, onChange: (on) => p.onChange(p.options[on ? 1 : 0].value) })), ...toggles]
  const choices = selects.filter((p) => !onOff(p))
  // the first choice is the face's page (slot, page): it stands alone above the rest
  const page = choices[0]?.options.length > 2 ? choices[0] : null, rest = page ? choices.slice(1) : choices
  const jack = (type) => (j) => <LabeledJack key={`${type}:${j.port}`} jackComponent={JackSocket} type={type} port={j.port} moduleId={id} active={j.active} signalRef={j.signalRef} label={j.label ?? j.port} />
  const sections = [
    (page || rest.length > 0) && (
      <div key="choices" data-section="choices" className="flex flex-col items-center gap-2">
        {page && <Choice part={page} />}
        {rest.length > 0 && <div className={ROW}>{rest.map((p) => <Choice key={p.name} part={p} />)}</div>}
      </div>
    ),
    knobs.length > 0 && (
      <div key="knobs" data-section="knobs" className={ROW}>
        {knobs.map((k) => {
          const knob = { value: k.value, onChange: k.onChange, label: k.label, min: k.min, max: k.max, step: k.step, bipolar: k.bipolar, defaultValue: k.defaultValue }
          return (
            <div key={k.name ?? k.label} data-ctl="knob" data-cv={k.cv ? '' : undefined}>
              {k.cv
                ? <KnobCv direction="vertical" jackComponent={JackSocket} moduleId={id} port={k.cv.port} active={k.cv.active} signalRef={k.cv.signalRef} {...knob} />
                : <ControlKnob variant="panel" size="xs" {...knob} />}
            </div>
          )
        })}
      </div>
    ),
    (lights.length > 0 || buttons.length > 0 || leds.length > 0) && (
      <div key="lights" data-section="toggles" className="flex flex-col items-center gap-1.5">
        {lights.length > 0 && <div className={ROW}>{lights.map((t) => <div key={t.name ?? t.label} data-ctl="toggle" data-name={t.name} data-value={String(t.value)}><LedToggle size="sm" horizontal label={t.label} value={t.value} onChange={t.onChange} /></div>)}</div>}
        {/* a module's own buttons (FX's memories) are words too: one that holds something is lit */}
        {buttons.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
            {buttons.map((b) => <span key={b.label} data-ctl="word" role="button" aria-pressed={!!b.lit} onClick={b.onClick} className={`${WORD} cursor-pointer`} style={b.lit ? LIT : DIM}>{b.label}</span>)}
          </div>
        )}
        {leds.map((l) => (
          <div key={l.label} data-ctl="led" className="flex items-center justify-center gap-1">
            <LED active={l.on} size="sm" color={l.color} />
            <span className={`${WORD} text-fg-32`}>{l.label}</span>
          </div>
        ))}
      </div>
    ),
  ].filter(Boolean)
  return (
    <div data-raster-face="style" className="flex h-full flex-col justify-between gap-1 px-1 py-0.5">
      {screen && (
        <canvas ref={screen.canvasRef} width={screen.width} height={screen.height} {...screen.attrs}
          className="min-h-0 w-full flex-1 rounded-[2px] border-[length:var(--kol-hw-line)] border-fg-08 object-cover" />
      )}
      {sections.map((s, i) => [i > 0 ? <div key={`rule${i}`} data-rule="section"><Divider className="px-1" /></div> : null, s])}
      <div data-rule="jacks"><Divider className="px-1" /></div>
      <div data-section="jacks" className="flex shrink-0 items-center justify-center gap-1.5">
        {ins.map(jack('in'))}
        {outs.map(jack('out'))}
      </div>
    </div>
  )
}
