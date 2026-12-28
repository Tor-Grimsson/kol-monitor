// FX — a picture through four slots, each one unit with its own knobs (plan 23, 3.2). A slot at rest is skipped, not
// drawn. Every slot keeps two frames of its own and alternates, so a cable looped back reads last turn's picture.
// The face shows one slot at a time, behind `slot`; `mod` is where the `m` inputs point, `mem` the nine memories
// (plan 26, 3.4): each holds the four slots' units and knob values, a press loads one, STORE then a press stores.
import { makeRasterModule } from '../../raster/module.jsx'
import { copy, pass } from '../../raster/engine/engine.js'
import { getSize } from '../../raster/size.js'
import { FX_ORDER, FX_UNITS, MAX_KNOBS } from '../../raster/units/fx.js'

const SLOTS = [0, 1, 2, 3]
const unitOptions = FX_ORDER.map((value) => ({ value, label: FX_UNITS[value].label }))
const knobKey = (s, i) => `s${s}k${i}`

// every saved value: which slot the face shows, each slot's unit, and seven knob values a slot
const MOD_PAGE = 4, MEM_PAGE = 5, MEMORIES = 9
const controls = [{ key: 'slot', label: 'slot', def: 0, options: [...SLOTS.map((value) => ({ value, label: String(value + 1) })), { value: MOD_PAGE, label: 'mod' }, { value: MEM_PAGE, label: 'mem' }] }]
for (const s of SLOTS) {
  controls.push({ key: `u${s}`, label: 'unit', def: 'none', options: unitOptions })
  for (let i = 0; i < MAX_KNOBS; i++) controls.push({ key: knobKey(s, i), label: `k${i}`, def: null })
}

// the memories, saved with the patch, and whether the next press stores (neither is a control on the face)
controls.push({ key: 'mem', def: null }, { key: 'arm', def: false })
// what a memory holds: every slot's unit and knob values
const HELD = SLOTS.flatMap((s) => [`u${s}`, ...Array.from({ length: MAX_KNOBS }, (_, i) => knobKey(s, i))])

// a slot's knob values by the unit's own names; a knob never touched reads the unit's default
function params(v, s, unit, into) {
  for (let i = 0; i < unit.knobs.length; i++) { const k = unit.knobs[i], x = v[knobKey(s, i)]; into[k.key] = x === null || x === undefined ? k.def : x }
  return into
}

export default makeRasterModule({
  type: 'fx', label: 'FX', mods: 4, bypass: { in: 'in', out: 'out' }, face: 'style',
  // slot and unit, a unit's own selects, then its knobs four a row; the screen takes the room a short unit leaves
  screen: 'out', layout: { cols: 4, buttonCols: 5, screen: 'fill' },
  controls,
  modPage: (values) => values.slot === MOD_PAGE,
  // an `m` input can point at any knob of any slot's unit
  modTargets: (values) => SLOTS.flatMap((s) => (FX_UNITS[values[`u${s}`]] ?? FX_UNITS.none).knobs.filter((k) => !k.options).map((k) => ({ value: knobKey(s, (FX_UNITS[values[`u${s}`]]).knobs.indexOf(k)), label: `${s + 1} ${k.label}` }))),
  buttons(values, { set, setMany }) {
    if (values.slot !== MEM_PAGE) return []
    const mem = values.mem ?? []
    const press = (n) => {
      if (values.arm) { const next = Array.from({ length: MEMORIES }, (_, i) => mem[i] ?? null); next[n] = Object.fromEntries(HELD.map((k) => [k, values[k]])); setMany({ mem: next, arm: false }) }
      else if (mem[n]) setMany(mem[n]) // an empty one does nothing
    }
    return [...Array.from({ length: MEMORIES }, (_, n) => ({ label: String(n + 1), lit: !!mem[n], onClick: () => press(n) })), { label: 'store', lit: !!values.arm, onClick: () => set('arm', !values.arm) }]
  },
  view(values) {
    if (values.slot === MOD_PAGE || values.slot === MEM_PAGE) return [controls[0]]
    const s = values.slot, unit = FX_UNITS[values[`u${s}`]] ?? FX_UNITS.none
    return [controls[0], { ...controls[1 + s * (MAX_KNOBS + 1)] }, ...unit.knobs.map((k, i) => ({ ...k, key: knobKey(s, i) }))]
  },
  ins: [{ port: 'in', type: 'raster' }],
  outs: [{ port: 'out' }],
  process({ inputs, v, kit, dt, t, state }) {
    let frame = inputs.in?.value
    if (!frame) return null
    const [w, h] = getSize()
    state.flip = !state.flip
    state.slots ??= SLOTS.map(() => ({ p: {}, u: {}, s: {} }))
    for (const s of SLOTS) {
      const unit = FX_UNITS[v[`u${s}`]]
      if (!unit || !unit.frag) continue
      const slot = state.slots[s], p = params(v, s, unit, slot.p)
      if (unit.tick) unit.tick(slot.s, p, dt)
      let ring = null
      if (unit.ring) {
        // the ring records the slot's input whether or not the unit is at rest, so turning a knob finds the past there
        ring = kit.ring(`ring${s}`, unit.ring, w, h)
        if (!ring) continue
        kit.feed(ring, frame, t)
      }
      if (unit.rest(p)) { slot.s.kept = false; continue }
      const target = kit.frame(`s${s}${state.flip ? 'a' : 'b'}`)
      if (!target) continue
      if (unit.passes) {
        // a unit of several passes (plan 26, 2.1) works between two frames it keeps for itself, and its last one is
        // copied to the slot's out frame: the out is never a frame the unit is still working in
        const st = slot.s, fa = kit.frame(`s${s}pa`), fb = kit.frame(`s${s}pb`)
        if (!fa || !fb) continue
        if (st.fa !== fa || st.fb !== fb) { st.fa = fa; st.fb = fb; st.kept = false } // new frames hold nothing
        if (unit.take(st, p, dt)) { copy(frame, fa); st.at = 0 }
        for (let n = unit.passes(st, p, dt); n > 0; n--) {
          slot.in = { src: st.at ? fb : fa, now: frame }
          pass(unit.frag, slot.in, unit.uniforms(p, slot.u, st, null, t, dt), st.at ? fa : fb)
          st.at = 1 - st.at
        }
        // `over`: the picture and what the unit keeps, put together (Smear)
        if (unit.over) pass(unit.over, { src: st.at ? fb : fa, now: frame }, slot.u, target)
        else copy(st.at ? fb : fa, target)
        frame = target
        continue
      }
      slot.in = { src: frame, ring, last: unit.needsLast ? kit.frame(`s${s}${state.flip ? 'b' : 'a'}`) : null }
      if (unit.inputs) slot.in[unit.inputName] = unit.inputs(slot.s)
      pass(unit.frag, slot.in, unit.uniforms(p, slot.u, slot.s, ring, t, dt), target)
      frame = target
    }
    return { out: frame }
  },
})
