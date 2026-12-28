// Mix — four pictures into one, each with a level and a blend, in one pass (plan 23, 3.5). `a` is the bottom layer.
// The sixteen blends are the ones a browser's canvas has, written as shader maths on premultiplied colour.
import { makeRasterModule } from '../../raster/module.jsx'
import { pass } from '../../raster/engine/engine.js'

export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'dodge', 'burn', 'hard', 'soft', 'diff', 'excl', 'hue', 'sat', 'color', 'lum']
const blendOptions = BLENDS.map((label, value) => ({ value, label }))
const CH = ['a', 'b', 'c', 'd']

const FRAG = `uniform sampler2D a, b, c_, d;
uniform vec4 level; uniform vec4 mode;
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
vec3 clipColor(vec3 c) { float l = lum(c), n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b));
  if (n < 0.0) c = l + (c - l) * l / max(1e-5, l - n);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / max(1e-5, x - l);
  return c; }
vec3 setLum(vec3 c, float l) { return clipColor(c + (l - lum(c))); }
float sat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
vec3 setSat(vec3 c, float s) { float n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b)); return x > n ? (c - n) * s / (x - n) : vec3(0.0); }
vec3 blend(float m, vec3 cb, vec3 cs) {
  if (m < 0.5) return cs;
  if (m < 1.5) return cb * cs;
  if (m < 2.5) return cb + cs - cb * cs;
  if (m < 3.5) return mix(2.0 * cb * cs, 1.0 - 2.0 * (1.0 - cb) * (1.0 - cs), step(0.5, cb));
  if (m < 4.5) return min(cb, cs);
  if (m < 5.5) return max(cb, cs);
  if (m < 6.5) return mix(min(vec3(1.0), cb / max(vec3(1e-5), 1.0 - cs)), vec3(1.0), step(1.0, cs)) * step(1e-5, cb);
  if (m < 7.5) return mix(1.0 - min(vec3(1.0), (1.0 - cb) / max(vec3(1e-5), cs)), vec3(0.0), step(cs, vec3(0.0)));
  if (m < 8.5) return mix(2.0 * cb * cs, 1.0 - 2.0 * (1.0 - cb) * (1.0 - cs), step(0.5, cs));
  if (m < 9.5) { vec3 d = mix(((16.0 * cb - 12.0) * cb + 4.0) * cb, sqrt(cb), step(0.25, cb)); return mix(cb - (1.0 - 2.0 * cs) * cb * (1.0 - cb), cb + (2.0 * cs - 1.0) * (d - cb), step(0.5, cs)); }
  if (m < 10.5) return abs(cb - cs);
  if (m < 11.5) return cb + cs - 2.0 * cb * cs;
  if (m < 12.5) return setLum(setSat(cs, sat(cb)), lum(cb));
  if (m < 13.5) return setLum(setSat(cb, sat(cs)), lum(cb));
  if (m < 14.5) return setLum(cs, lum(cb));
  return setLum(cb, lum(cs));
}
// one layer over what is under it: both premultiplied, the blend done on straight colour
vec4 over(vec4 under, vec4 top, float lvl, float m) {
  top *= lvl;
  if (top.a < 1e-5) return under;
  vec3 cs = top.rgb / top.a, cb = under.a > 1e-5 ? under.rgb / under.a : vec3(0.0);
  vec3 mixed = top.rgb * (1.0 - under.a) + under.rgb * (1.0 - top.a) + top.a * under.a * blend(m, cb, cs);
  return vec4(mixed, top.a + under.a - top.a * under.a);
}
void main() {
  vec4 c = vec4(0.0);
  c = over(c, texture(a, vUv), level.x, mode.x);
  c = over(c, texture(b, vUv), level.y, mode.y);
  c = over(c, texture(c_, vUv), level.z, mode.z);
  c = over(c, texture(d, vUv), level.w, mode.w);
  o = c;
}`

export default makeRasterModule({
  type: 'mix', label: 'Mix', screen: 'out',
  controls: CH.flatMap((ch) => [
    { key: `l${ch}`, label: `lvl ${ch}`, def: 100, cv: true },
    { key: `b${ch}`, label: `mode ${ch}`, def: 0, options: blendOptions },
  ]),
  // a channel is a row, its level beside its blend; `a` is the bottom layer, with nothing under it to blend with
  view() { return this.controls.filter((c) => c.key !== 'ba') },
  rows: () => CH.map((ch) => [`l${ch}`, `b${ch}`]),
  layout: { cols: 2 },
  ins: CH.map((port) => ({ port, type: 'raster' })),
  outs: [{ port: 'out' }],
  process({ inputs, v, kit, state }) {
    const target = kit.target()
    if (!target) return null
    const u = state.u ?? (state.u = { level: [0, 0, 0, 0], mode: [0, 0, 0, 0] })
    const ins = state.ins ?? (state.ins = {})
    CH.forEach((ch, i) => { u.level[i] = inputs[ch] ? v[`l${ch}`] / 100 : 0; u.mode[i] = v[`b${ch}`]; ins[ch === 'c' ? 'c_' : ch] = inputs[ch]?.value ?? null })
    pass(FRAG, ins, u, target)
    return { out: target }
  },
})
