// Rasterize — the way across from the math side to the raster side (plan 23, 3.1). The signal on `in` is drawn with
// `drawSignal` on a 2D canvas at the working size and uploaded once a frame. The ground is clear, so a display or a
// Mix under it shows through.
import { makeRasterModule } from '../../raster/module.jsx'
import { getSize } from '../../raster/size.js'
import { upload } from '../../raster/engine/engine.js'
import { drawSignal } from '../display/drawSignal'

const BUF_LEN = 128

export default makeRasterModule({
  type: 'rasterize', label: 'Rasterize',
  screen: 'out', layout: { screen: 'fill' },
  ins: [{ port: 'in', type: 'any' }, { port: 'pen', type: 'pen' }],
  outs: [{ port: 'out' }],
  process({ inputs, kit, state }) {
    const [w, h] = getSize()
    if (!state.canvas) { state.canvas = document.createElement('canvas'); state.history = new Float32Array(BUF_LEN); state.at = 0 }
    const canvas = state.canvas
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    const sig = inputs.in
    state.history[state.at] = sig?.type === 'scalar' ? sig.value : 0
    state.at = (state.at + 1) % BUF_LEN
    const target = kit.target()
    if (!target) return null
    const ctx = state.ctx ?? (state.ctx = canvas.getContext('2d'))
    ctx.clearRect(0, 0, w, h)
    if (sig) drawSignal(ctx, sig, 0, 0, w, h, state.history, state.at, BUF_LEN, inputs.pen, true)
    upload(target, canvas)
    return { out: target }
  },
})
