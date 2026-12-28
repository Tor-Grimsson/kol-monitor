// Dev only (plan 23, 2.4): what `scripts/check-raster.mjs` reads the engine through. The read back lives here and not
// in `src/raster/engine`, which never reads a pixel.
import { context, makeFrame, stats, upload } from './engine/engine.js'
import { getSize, setSize } from './size.js'

/* a frame's pixels, top row first, as a canvas reads them */
export function readFrame(frame) {
  const gl = context()
  if (!gl || !frame) return null
  const data = new Uint8Array(frame.w * frame.h * 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame.fbo)
  gl.readPixels(0, 0, frame.w, frame.h, gl.RGBA, gl.UNSIGNED_BYTE, data)
  const out = new Uint8Array(data.length), row = frame.w * 4
  for (let y = 0; y < frame.h; y++) out.set(data.subarray((frame.h - 1 - y) * row, (frame.h - y) * row), y * row)
  return { w: frame.w, h: frame.h, data: out }
}

/* a short summary a check can compare: a hash, how many pixels are lit, how many colours, the mean brightness */
export function summary(frame, { colours = false } = {}) {
  const px = readFrame(frame)
  if (!px) return null
  const d = px.data
  let hash = 2166136261, lit = 0, sum = 0
  const seen = colours ? new Set() : null
  for (let i = 0; i < d.length; i += 4) {
    hash = Math.imul(hash ^ d[i], 16777619); hash = Math.imul(hash ^ d[i + 1], 16777619); hash = Math.imul(hash ^ d[i + 2], 16777619); hash = Math.imul(hash ^ d[i + 3], 16777619)
    const l = d[i] + d[i + 1] + d[i + 2]
    if (l > 24) lit++
    sum += l
    if (seen) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])
  }
  return { w: px.w, h: px.h, hash: hash >>> 0, lit, mean: sum / (d.length / 4) / 3, colours: seen ? seen.size : undefined }
}

/* how many pixels of the left half differ from the right half flipped (or the top from the bottom) */
export function unmirrored(frame, vertical = false) {
  const px = readFrame(frame)
  if (!px) return -1
  const { w, h, data: d } = px
  let n = 0
  for (let y = 0; y < (vertical ? h / 2 : h); y++) for (let x = 0; x < (vertical ? w : w / 2); x++) {
    const a = (y * w + x) * 4, b = vertical ? ((h - 1 - y) * w + x) * 4 : (y * w + (w - 1 - x)) * 4
    if (d[a] !== d[b] || d[a + 1] !== d[b + 1] || d[a + 2] !== d[b + 2]) n++
  }
  return n
}

/* the colour at a point, 0..1 from the top left */
export function pixel(frame, x, y) {
  const px = readFrame(frame)
  if (!px) return null
  const i = (Math.min(px.h - 1, Math.floor(y * px.h)) * px.w + Math.min(px.w - 1, Math.floor(x * px.w))) * 4
  return [px.data[i], px.data[i + 1], px.data[i + 2], px.data[i + 3]]
}

/* fixed test pictures, as raster signals. `corners`: red top left, green top right, blue bottom left, yellow bottom
   right. `noise`: every pixel a colour of its own. `ramp`: black to white left to right. `grey`: one level, `n` of 255. `bar`: a white upright bar at `n` of 1. */
const cards = new Map()
let cardCanvas = null
export function card(name, n = 0) {
  const [w, h] = getSize()
  const key = `${name}:${n}:${w}`
  let f = cards.get(key)
  if (f && f.gen === stats().generation) return { type: 'raster', value: f }
  cardCanvas ??= document.createElement('canvas')
  cardCanvas.width = w; cardCanvas.height = h
  const ctx = cardCanvas.getContext('2d')
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h)
  if (name === 'corners') { [['#f00', 0, 0], ['#0f0', 1, 0], ['#00f', 0, 1], ['#ff0', 1, 1]].forEach(([c, x, y]) => { ctx.fillStyle = c; ctx.fillRect(x * w / 2, y * h / 2, w / 2, h / 2) }) }
  else if (name === 'ramp') { const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h) }
  else if (name === 'colours') { const g = ctx.createLinearGradient(0, 0, w, 0); ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f'].forEach((c, i) => g.addColorStop(i / 5, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); const d = ctx.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,0.8)'); ctx.fillStyle = d; ctx.fillRect(0, 0, w, h) }
  else if (name === 'grey') { ctx.fillStyle = `rgb(${n},${n},${n})`; ctx.fillRect(0, 0, w, h) }
  else if (name === 'white') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h) }
  else if (name === 'noise') {
    // every pixel its own colour, the same on every run (plan 26: Pixel Sort and Displace are read on it)
    const img = ctx.createImageData(w, h), d = img.data
    let seed = 0x2545f491 ^ n
    for (let i = 0; i < d.length; i += 4) {
      for (let c = 0; c < 3; c++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; d[i + c] = seed & 255 }
      d[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }
  else if (name === 'bar') { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(n * (w - 40)), 0, 40, h) }
  f = makeFrame(w, h)
  upload(f, cardCanvas)
  if (cards.size > 300) cards.clear()
  cards.set(key, f)
  return { type: 'raster', value: f }
}

/* make a module in the rack put out test pictures: `fn(t, frame)` returns the signal for its `out` */
export function source(id, fn) {
  const mod = window.__loop?.modulesRef.current.get(id)
  if (!mod) return false
  let n = 0
  mod.process = (ins, dt, t) => { const out = { out: fn(t, n++) }; mod.lastOutputs = out; return out }
  return true
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__raster = { readFrame, summary, pixel, unmirrored, stats, context, makeFrame, upload, getSize, setSize, card, source,
    glError: () => context()?.getError() ?? 0,
    out: (id, port = 'out') => window.__loop?.modulesRef.current.get(id)?.lastOutputs?.[port]?.value ?? null }
}
