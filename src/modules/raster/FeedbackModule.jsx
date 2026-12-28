// Feedback — the picture over its own past (plan 23, 3.4). One pass over the module's last frame: the old picture
// fades, in alpha as well as colour, and the brighter of old and new is kept, so a trail shows behind a picture
// with no holes in it too (Mirror laid the new one over, which hides the trail behind any full picture). Decay is a rate per second, so a trail is as
// long at 30 frames a second as at 60. Freeze holds the frame.
import { makeRasterModule } from '../../raster/module.jsx'
import { frameOk, pass } from '../../raster/engine/engine.js'

const FRAG = `uniform sampler2D src, last; uniform float keep, mixAmt;
void main() {
  vec4 n = texture(src, vUv), old = texture(last, vUv) * keep;
  vec4 fb = max(n, old);
  o = mix(n, fb, mixAmt);
}`

export default makeRasterModule({
  type: 'feedback', label: 'Feedback',
  controls: [
    { key: 'decay', label: 'decay', def: 20, cv: true },
    { key: 'mix', label: 'mix', def: 100, cv: true },
    { key: 'freeze', label: 'freeze', toggle: true, def: false },
  ],
  screen: 'out', layout: { cols: 1 },
  ins: [{ port: 'in', type: 'raster' }],
  outs: [{ port: 'out' }],
  process({ inputs, v, kit, dt, state }) {
    if (v.freeze && frameOk(state.held)) return { out: state.held }
    const src = inputs.in?.value ?? null
    const target = kit.target()
    if (!target) return null
    const last = kit.last()
    state.held = target
    const u = state.u ?? (state.u = {}), ins = state.ins ?? (state.ins = {})
    // at 100 the old picture is gone in one turn; below it, what is left after one sixtieth of a second
    u.keep = v.decay >= 99.5 ? 0 : Math.pow(1 - v.decay / 100, dt * 60)
    u.mixAmt = v.mix / 100
    ins.src = src; ins.last = last
    pass(FRAG, ins, u, target)
    return { out: target }
  },
})
