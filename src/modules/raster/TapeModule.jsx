// Tape — a frame delay with four heads (plan 23, 3.3). The tape is a ring of 64 frames at 640×360, two seconds long.
// Four heads read it at 1/4, 2/4, 3/4 and 4/4 of TIME; each has a level, a mode and a tint. What goes back on the
// tape is the input by REC plus the heads by REPEATS, so an echo repeats. The heads are weighed, not summed: four
// heads at full level are one picture's worth, so the loop cannot run away to white at any setting (Mirror summed
// them, 2.4 pictures' worth at its own defaults). A head's own out is the head alone, at its level. The tape wears: AGE fades the repeats to
// grey, CRINKLE tears rows sideways, WOW drifts the time, SPRING wobbles the picture, CLR cuts the lows.
// Mirror's Tape is the list of controls; the maths is written for this engine: every time is in seconds of the
// tape's own clock, which stops on HOLD, and the wear is a hash of row and tape frame, the same on every run.
import { makeRasterModule } from '../../raster/module.jsx'
import { pass } from '../../raster/engine/engine.js'
import { RING_GLSL, ringUniforms } from '../../raster/units/ring.js'

export const TAPE_FRAMES = 64, TAPE_W = 640, TAPE_H = 360, TAPE_REACH = 2
const HEADS = [1, 2, 3, 4]
const MODES = ['play', 'hold', 'rev', 'skip', 'pause'].map((label, value) => ({ value, label }))
const PALETTES = [null,
  [[1, 0.1, 0.1], [0.1, 1, 0.1], [0.2, 0.2, 1], [1, 0.85, 0.2]],
  [[0, 1, 1], [1, 0, 1], [1, 1, 0], [1, 1, 1]],
  [[1, 1, 1], [0.7, 0.7, 0.7], [0.4, 0.4, 0.4], [0.2, 0.2, 0.2]]]
const PAGES = [{ value: 0, label: 'tape' }, { value: 1, label: 'heads' }, { value: 2, label: 'wear' }, { value: 3, label: 'mod' }]

const FRAG = RING_GLSL + `uniform sampler2DArray ring; uniform sampler2D src, inf0, inf1, inf2, inf3;
uniform vec4 level, ages, frozen; uniform vec3 tint[4];
uniform float spring, crinkle, clr, aged, a, b, tapeFrame, only, weigh;
vec4 head(int k, vec2 uv) {
  vec4 c = frozen[k] > 0.5 ? (k == 0 ? texture(inf0, uv) : k == 1 ? texture(inf1, uv) : k == 2 ? texture(inf2, uv) : texture(inf3, uv)) : past(ring, uv, ages[k]);
  return vec4(c.rgb * tint[k], c.a) * level[k];
}
void main() {
  // the tape's wear moves whole rows sideways: a slow wobble, and now and then a row torn hard
  vec2 uv = vUv;
  float row = floor(vUv.y * 270.0);
  if (spring > 0.001) uv.x -= sin(row * 0.12 + tapeFrame * 0.125) * spring * 0.02;
  if (crinkle > 0.001 && hash(vec2(row, tapeFrame)) < crinkle * 0.04) uv.x -= (hash(vec2(tapeFrame, row)) - 0.5) * 0.2 * crinkle;
  uv.x = clamp(uv.x, 0.0, 1.0);
  if (only > -0.5) { o = head(int(only), uv); return; }
  vec4 s = (head(0, uv) + head(1, uv) + head(2, uv) + head(3, uv)) * weigh;
  if (clr > 0.001) s.rgb = max(vec3(0.0), s.rgb - clr);
  if (aged > 0.001) s.rgb = mix(s.rgb, vec3(dot(s.rgb, vec3(.3, .59, .11))), aged);
  o = clamp(texture(src, vUv) * a + s * b, 0.0, 1.0);
}`

export default makeRasterModule({
  type: 'tape', label: 'Tape', screen: 'out', mods: 4,
  layout: { cols: 4, selectCols: 2, screen: 'fill' },
  controls: [
    { key: 'page', label: 'page', def: 0, options: PAGES },
    { key: 'time', label: 'time', def: 40, min: 5, max: 200 }, // hundredths of a second
    { key: 'speed', label: 'speed', def: 100, min: 25, max: 200 },
    { key: 'repeats', label: 'rpt', def: 35 },
    { key: 'dry', label: 'dry', def: 60 }, { key: 'wet', label: 'wet', def: 60 }, { key: 'rec', label: 'rec', def: 100 },
    { key: 'hold', label: 'hold', toggle: true, def: false },
    ...HEADS.map((k, i) => ({ key: `h${k}`, label: `lvl ${k}`, def: [100, 70, 45, 25][i] })),
    ...HEADS.map((k) => ({ key: `hm${k}`, label: `mode ${k}`, def: 0, options: MODES })),
    { key: 'palette', label: 'tint', def: 0, options: ['none', '70s', 'neon', 'mono'].map((label, value) => ({ value, label })) },
    { key: 'age', label: 'age', def: 0 }, { key: 'crinkle', label: 'crnk', def: 0 }, { key: 'clr', label: 'clr', def: 0 }, { key: 'wow', label: 'wow', def: 0 }, { key: 'spring', label: 'sprg', def: 0 },
  ],
  modPage: (v) => v.page === 3,
  modTargets() { return this.controls.filter((c) => !c.options && !c.toggle).map((c) => ({ value: c.key, label: c.label })) },
  view(v) {
    const c = this.controls, by = (...keys) => keys.map((k) => c.find((x) => x.key === k))
    return [c[0], ...(v.page === 0 ? by('time', 'speed', 'repeats', 'dry', 'wet', 'rec', 'hold') : v.page === 1 ? by('h1', 'h2', 'h3', 'h4', 'hm1', 'hm2', 'hm3', 'hm4') : v.page === 2 ? by('palette', 'age', 'crinkle', 'clr', 'wow', 'spring') : [])]
  },
  ins: [{ port: 'in', type: 'raster' }],
  outs: [{ port: 'out' }, ...HEADS.map((k) => ({ port: `h${k}` }))],
  process({ inputs, v, kit, dt, state, outWired }) {
    const src = inputs.in?.value ?? null
    const ring = kit.ring('tape', TAPE_FRAMES, TAPE_W, TAPE_H)
    const target = kit.target()
    if (!ring || !target) return null
    // the tape's own clock: it stops on HOLD, and everything the tape does is timed by it
    if (!v.hold) state.tt = (state.tt ?? 0) + dt
    const tt = state.tt ?? 0
    const u = state.u ?? (state.u = { level: [0, 0, 0, 0], ages: [0, 0, 0, 0], frozen: [0, 0, 0, 0], tint: new Float32Array(12) })
    const ins = state.ins ?? (state.ins = {})
    ringUniforms(ring, tt, u)
    if (ring.wrote < 0) u.uRingPhase = 0
    const base = Math.min(TAPE_REACH, (v.time / 100) * (100 / v.speed) * (1 + Math.sin(tt * 1.5) * 0.35 * (v.wow / 100)))
    const tint = PALETTES[v.palette]
    state.inf ??= [false, false, false, false]
    for (let i = 0; i < 4; i++) {
      const mode = v[`hm${i + 1}`]
      let age = base * (i + 1) / 4
      if (mode === 3) age = Math.min(TAPE_REACH, age * 2)
      if (mode === 2) age *= 1 - ((tt * 0.6) % 1)
      u.ages[i] = age
      u.level[i] = mode === 4 ? 0 : v[`h${i + 1}`] / 100
      u.frozen[i] = 0
      for (let c = 0; c < 3; c++) u.tint[i * 3 + c] = tint ? tint[i][c] : 1
    }
    u.weigh = 1 / Math.max(1, u.level[0] + u.level[1] + u.level[2] + u.level[3])
    u.spring = v.spring / 100; u.crinkle = v.crinkle / 100; u.clr = (v.clr / 100) * (96 / 255); u.aged = v.age / 100
    u.tapeFrame = Math.floor(tt * 60 + 1e-6)
    ins.src = src; ins.ring = ring
    // a head on hold keeps the frame it had when it was set to hold
    for (let i = 0; i < 4; i++) {
      const holds = v[`hm${i + 1}`] === 1
      if (holds && !state.inf[i]) {
        const keep = kit.frame(`inf${i}`, TAPE_W, TAPE_H), lv = u.level[i]
        u.only = i; u.level[i] = 1; u.spring = 0; u.crinkle = 0
        u.tint.fill(1, i * 3, i * 3 + 3)
        pass(FRAG, ins, u, keep)
        u.level[i] = lv; u.spring = v.spring / 100; u.crinkle = v.crinkle / 100
        for (let c = 0; c < 3; c++) u.tint[i * 3 + c] = tint ? tint[i][c] : 1
      }
      state.inf[i] = holds
      ins[`inf${i}`] = holds ? kit.frame(`inf${i}`, TAPE_W, TAPE_H) : null
    }
    for (let i = 0; i < 4; i++) u.frozen[i] = state.inf[i] ? 1 : 0
    // what goes out
    u.only = -1; u.a = v.dry / 100; u.b = v.wet / 100
    pass(FRAG, ins, u, target)
    const out = { out: target }
    // a head's own out is drawn only while a cable is on it
    state.flip = !state.flip
    for (let i = 0; i < 4; i++) {
      if (!outWired.has(`h${i + 1}`)) continue
      const hf = kit.frame(`h${i}${state.flip ? 'a' : 'b'}`, TAPE_W, TAPE_H)
      u.only = i
      pass(FRAG, ins, u, hf)
      out[`h${i + 1}`] = hf
    }
    // what goes back on the tape, on the ring's tick
    if (!v.hold && (ring.wrote < 0 || tt < ring.wrote || tt - ring.wrote >= 1 / 30 - 1e-6)) {
      const rec = kit.frame('rec', TAPE_W, TAPE_H)
      u.only = -1; u.a = v.rec / 100; u.b = (v.repeats / 100) * (1 - (v.age / 100) * 0.3)
      pass(FRAG, ins, u, rec)
      kit.feed(ring, rec, tt)
    }
    return out
  },
})
