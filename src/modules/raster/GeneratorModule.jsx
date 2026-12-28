// Generator — one module, four slots, each holding one of seven engines (plan 23, 3.7), as Mirror ruled it. The
// slots are layered with screen. Its type is `rastergen`: `generator` is Gen Lofi's and is in saved patches. `o1` to `o4` are each slot alone and `out` is the stack. The face shows one slot.
import { makeRasterModule } from '../../raster/module.jsx'
import { pass, upload } from '../../raster/engine/engine.js'
import { getSize } from '../../raster/size.js'
import { GEN_ENGINES, GEN_KNOBS, GEN_ORDER, drawParticles } from '../../raster/units/gen.js'

const SLOTS = [0, 1, 2, 3]
const MOD_PAGE = 4
const engineOptions = GEN_ORDER.map((value) => ({ value, label: GEN_ENGINES[value].label }))
const knobKey = (s, i) => `g${s}k${i}`
const PER = GEN_KNOBS + 4 // a slot: its engine, seven knobs, a level, a hue and a saturation

const controls = [{ key: 'slot', label: 'slot', def: 0, options: [...SLOTS.map((value) => ({ value, label: String(value + 1) })), { value: MOD_PAGE, label: 'mod' }] }]
for (const s of SLOTS) {
  controls.push({ key: `e${s}`, label: 'engine', def: s === 0 ? 'field' : 'off', options: engineOptions })
  for (let i = 0; i < GEN_KNOBS; i++) controls.push({ key: knobKey(s, i), label: `k${i}`, def: null })
  controls.push({ key: `lv${s}`, label: 'level', def: 100 }, { key: `hu${s}`, label: 'hue', def: 0, max: 360 }, { key: `sa${s}`, label: 'sat', def: 0 })
}

const STACK = `uniform sampler2D a, b, c_, d;
void main() { vec4 x = texture(a, vUv), y = texture(b, vUv), z = texture(c_, vUv), w = texture(d, vUv);
  o = vec4(1.0 - (1.0 - x.rgb) * (1.0 - y.rgb) * (1.0 - z.rgb) * (1.0 - w.rgb), 1.0 - (1.0 - x.a) * (1.0 - y.a) * (1.0 - z.a) * (1.0 - w.a)); }`
const TINT = `uniform sampler2D src; uniform vec3 tint; uniform float level; void main() { vec4 c = texture(src, vUv); o = vec4(c.rgb * tint, c.a) * level; }`
const NAMES = ['a', 'b', 'c_', 'd']

function hsv(h, s, into) {
  const f = (n) => { const k = (n + h / 60) % 6; return 1 - s * Math.max(0, Math.min(k, 4 - k, 1)) }
  into[0] = f(5); into[1] = f(3); into[2] = f(1)
  return into
}

export default makeRasterModule({
  type: 'rastergen', label: 'Gen Picture', screen: 'out', mods: 4,
  layout: { cols: 5, selectCols: 2, screen: 'fill' },
  controls,
  modPage: (v) => v.slot === MOD_PAGE,
  modTargets: (v) => SLOTS.flatMap((s) => (GEN_ENGINES[v[`e${s}`]] ?? GEN_ENGINES.off).knobs.map((k, i) => ({ k, i })).filter(({ k }) => !k.options).map(({ k, i }) => ({ value: knobKey(s, i), label: `${s + 1} ${k.label}` }))),
  view(v) {
    if (v.slot === MOD_PAGE) return [controls[0]]
    const s = v.slot, at = 1 + s * PER, engine = GEN_ENGINES[v[`e${s}`]] ?? GEN_ENGINES.off
    return [controls[0], controls[at], ...engine.knobs.map((k, i) => ({ ...k, key: knobKey(s, i) })), ...(engine.knobs.length ? controls.slice(at + 1 + GEN_KNOBS, at + PER) : [])]
  },
  outs: [{ port: 'out' }, ...SLOTS.map((s) => ({ port: `o${s + 1}` }))],
  process({ v, kit, dt, state }) {
    const target = kit.target()
    if (!target) return null
    const [w, h] = getSize()
    state.flip = !state.flip
    state.slots ??= SLOTS.map(() => ({ p: {}, u: { tint: [1, 1, 1] }, T: 0, s: {} }))
    const stack = state.stack ?? (state.stack = {})
    const out = { out: target }
    for (const s of SLOTS) {
      const engine = GEN_ENGINES[v[`e${s}`]], slot = state.slots[s]
      stack[NAMES[s]] = null
      if (!engine || (!engine.frag && !engine.canvas)) continue
      const p = slot.p
      for (let i = 0; i < engine.knobs.length; i++) { const k = engine.knobs[i], x = v[knobKey(s, i)]; p[k.key] = x === null || x === undefined ? k.def : x }
      // the slot's own time: it adds up by the speed, so a change of speed never jumps the picture
      const speed = (p.speed ?? 30) / 30
      slot.T += dt * speed
      const frame = kit.frame(`g${s}${state.flip ? 'a' : 'b'}`)
      if (!frame) continue
      const u = slot.u
      u.T = slot.T; u.level = v[`lv${s}`] / 100; hsv(v[`hu${s}`], v[`sa${s}`] / 100, u.tint)
      if (engine.canvas) {
        const pic = kit.frame(`p${s}`)
        if (!pic) continue
        upload(pic, drawParticles(slot.s, p, slot.T, dt, w / h))
        slot.in ??= {}; slot.in.src = pic
        pass(TINT, slot.in, u, frame)
      } else pass(engine.frag, null, engine.uniforms(p, u), frame)
      stack[NAMES[s]] = frame
      out[`o${s + 1}`] = frame
    }
    pass(STACK, stack, null, target)
    return out
  },
})
