// Color — hue, saturation, brightness, contrast, invert, scale and rotate in one pass, blur in two (plan 23, 3.8).
// Mirror did these with CSS filters on a layer; here they are a pass, so the result goes on down the cable. With
// every knob at rest the picture is passed on untouched and nothing is drawn.
import { makeRasterModule } from '../../raster/module.jsx'
import { pass } from '../../raster/engine/engine.js'

const GRADE = `uniform sampler2D src; uniform float hue, sat, bri, con, inv, scale, rot;
vec3 hueShift(vec3 c, float a) { const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float c = cos(rot), s = sin(rot);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) / scale;
  vec2 uv = p / vec2(aspect, 1.0) + 0.5;
  vec4 t = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? vec4(0.0) : texture(src, uv);
  vec3 col = t.a > 0.001 ? t.rgb / t.a : vec3(0.0);
  col = hueShift(col, hue);
  col = mix(vec3(luma(col)), col, sat);
  col = (col - 0.5) * con + 0.5;
  col *= bri;
  col = mix(col, 1.0 - col, inv);
  o = vec4(clamp(col, 0.0, 1.0) * t.a, t.a);
}`
// a separable blur: nine taps one way, then nine the other
const BLUR = `uniform sampler2D src; uniform vec2 dir;
void main() {
  vec4 c = texture(src, vUv) * 0.227027;
  c += (texture(src, vUv + dir * 1.3846) + texture(src, vUv - dir * 1.3846)) * 0.316216;
  c += (texture(src, vUv + dir * 3.2308) + texture(src, vUv - dir * 3.2308)) * 0.070270;
  o = c;
}`

export default makeRasterModule({
  type: 'color', label: 'Color',
  controls: [
    { key: 'hue', label: 'hue', def: 0, min: -180, max: 180, bipolar: true, cv: true },
    { key: 'sat', label: 'sat', def: 100, max: 200, cv: true },
    { key: 'bri', label: 'bri', def: 100, max: 200, cv: true },
    { key: 'con', label: 'con', def: 100, max: 200, cv: true },
    { key: 'inv', label: 'inv', def: 0, cv: true },
    { key: 'scale', label: 'scale', def: 100, min: 10, max: 400, cv: true },
    { key: 'rot', label: 'rot', def: 0, min: -180, max: 180, bipolar: true, cv: true },
    { key: 'blur', label: 'blur', def: 0, cv: true },
  ],
  screen: 'out', layout: { cols: 2 },
  ins: [{ port: 'in', type: 'raster' }],
  outs: [{ port: 'out' }],
  process({ inputs, v, kit, state }) {
    let frame = inputs.in?.value
    if (!frame) return null
    const u = state.u ?? (state.u = { dir: [0, 0] }), ins = state.ins ?? (state.ins = {})
    state.flip = !state.flip
    const graded = Math.abs(v.hue) > 0.5 || Math.abs(v.sat - 100) > 0.5 || Math.abs(v.bri - 100) > 0.5 || Math.abs(v.con - 100) > 0.5 || v.inv > 0.5 || Math.abs(v.scale - 100) > 0.5 || Math.abs(v.rot) > 0.5
    if (graded) {
      const target = kit.frame(state.flip ? 'ga' : 'gb')
      if (!target) return null
      u.hue = (v.hue * Math.PI) / 180; u.sat = v.sat / 100; u.bri = v.bri / 100; u.con = v.con / 100; u.inv = v.inv / 100; u.scale = v.scale / 100; u.rot = (v.rot * Math.PI) / 180
      ins.src = frame
      pass(GRADE, ins, u, target)
      frame = target
    }
    if (v.blur > 0.5) {
      const mid = kit.frame('mid'), target = kit.frame(state.flip ? 'ba' : 'bb')
      if (!mid || !target) return null
      const r = (v.blur / 100) * 6
      ins.src = frame; u.dir[0] = r / 960; u.dir[1] = 0
      pass(BLUR, ins, u, mid)
      ins.src = mid; u.dir[0] = 0; u.dir[1] = r / 540
      pass(BLUR, ins, u, target)
      frame = target
    }
    return { out: frame }
  },
})
