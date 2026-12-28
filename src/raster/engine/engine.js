// The raster engine (plan 23, W2): one WebGL2 context for the whole app, frames at the working size, and passes.
// Plain JS. A picture stays on the graphics card from the first raster module to the display; nothing here reads a
// pixel back and nothing runs on the CPU.
//
// Orientation, one rule: a frame's row 0 is the bottom of the picture and uv (0,0) its bottom left. Uploads are flipped
// to that on the way in, and the blit to the engine's canvas puts row 0 at the canvas's bottom, so nothing else flips.
// Colour is premultiplied by alpha everywhere: uploads, frames, the canvas.
import { getSize } from '../size.js'

const VERT = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vUv;
out vec4 o;
uniform vec2 uRes;
uniform float uTime;
uniform float uFrame;
// a hash of position and the frame number: the engine's only noise, the same on every run
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hashT(vec2 p) { return hash(p + fract(uFrame * .0137) * 289.0); }
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
`
const COPY = `uniform sampler2D src; void main() { o = texture(src, vUv); }`

export const RING_BUDGET = 512e6 // 512 MB of history across every ring

let canvas = null
let gl = null
let lost = false
let generation = 0
let programs = new Map()
let blank = null
let ringBytes = 0
let textures = 0
let contexts = 0
const clock = { t: 0, frame: 0 }

function boot() {
  if (canvas) return gl
  if (typeof document === 'undefined') return null
  canvas = document.createElement('canvas')
  canvas.width = getSize()[0]; canvas.height = getSize()[1]
  gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false })
  if (!gl) return null
  contexts++
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; start() })
  start()
  return gl
}

// everything made on the context is made again here: after a lost context nothing from before is valid
function start() {
  generation++
  programs = new Map()
  ringBytes = 0
  textures = 0
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST)
  blank = tex2d(1, 1)
}

function tex2d(w, h) {
  const tex = gl.createTexture(); textures++
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

export const ready = () => !!boot() && !lost
export const supported = () => { boot(); return !!gl }

/* A frame: a texture and the framebuffer that draws into it. `gen` tells a frame made before a lost context. */
export function makeFrame(w = getSize()[0], h = getSize()[1]) {
  if (!ready()) return null
  const tex = tex2d(w, h)
  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  return { tex, fbo, w, h, gen: generation }
}
export const frameOk = (f, w = getSize()[0], h = getSize()[1]) => !!f && f.gen === generation && f.w === w && f.h === h
export function freeFrame(f) {
  if (!f || f.gen !== generation || !gl) return
  gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fbo); textures--
}

function program(frag) {
  let p = programs.get(frag)
  if (p) return p
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const vs = make(gl.VERTEX_SHADER, VERT), fs = make(gl.FRAGMENT_SHADER, HEAD + frag)
  const prog = gl.createProgram()
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('[raster] shader failed:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog))
    p = null
  } else {
    const uniforms = {}
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(prog, i); const name = u.name.replace(/\[0\]$/, ''); uniforms[name] = { loc: gl.getUniformLocation(prog, u.name), type: u.type, size: u.size } }
    p = { prog, uniforms }
  }
  programs.set(frag, p)
  return p
}

/* One pass: `frag` drawn over `target` (a frame, or null for the engine's canvas). `inputs` are frames or rings by
   sampler name, an empty one reads as transparent black. `uniforms` are numbers or arrays by name. */
export function pass(frag, inputs, uniforms, target, view) {
  if (!ready()) return
  const p = program(frag)
  if (!p) return
  // `view`: draw into this much of the target's corner, not all of it
  const w = view ? view[0] : target ? target.w : canvas.width, h = view ? view[1] : target ? target.h : canvas.height
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null)
  gl.viewport(0, 0, w, h)
  gl.useProgram(p.prog)
  let unit = 0
  for (const name in p.uniforms) {
    const u = p.uniforms[name]
    if (u.type === gl.SAMPLER_2D || u.type === gl.SAMPLER_2D_ARRAY) {
      const src = inputs?.[name]
      gl.activeTexture(gl.TEXTURE0 + unit)
      if (u.type === gl.SAMPLER_2D) gl.bindTexture(gl.TEXTURE_2D, src && src.gen === generation && src.tex && !src.layers ? src.tex : blank)
      else gl.bindTexture(gl.TEXTURE_2D_ARRAY, src && src.gen === generation && src.layers ? src.tex : null)
      gl.uniform1i(u.loc, unit++)
      continue
    }
    const v = name === 'uRes' ? [w, h] : name === 'uTime' ? clock.t : name === 'uFrame' ? clock.frame : uniforms?.[name]
    if (v === undefined || v === null) continue
    if (u.type === gl.FLOAT) { if (u.size > 1) gl.uniform1fv(u.loc, v); else gl.uniform1f(u.loc, v) }
    else if (u.type === gl.INT || u.type === gl.BOOL) { if (u.size > 1) gl.uniform1iv(u.loc, v); else gl.uniform1i(u.loc, v) }
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v)
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v)
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v)
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

export const copy = (from, to) => pass(COPY, { src: from }, null, to)

/* A picture from outside (a 2D canvas, a video, an image) into a frame, scaled to it. */
export function upload(frame, source) {
  if (!ready() || !frameOk(frame, frame?.w, frame?.h)) return
  const sw = source.videoWidth || source.naturalWidth || source.width, sh = source.videoHeight || source.naturalHeight || source.height
  if (!sw || !sh) return
  gl.bindTexture(gl.TEXTURE_2D, frame.tex)
  if (sw === frame.w && sh === frame.h) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source); return }
  // another size: into a texture of its own, then one pass scales it to cover the frame
  const key = `${sw}x${sh}`
  if (!frame.stage || frame.stage.key !== key || frame.stage.gen !== generation) {
    if (frame.stage && frame.stage.gen === generation) { gl.deleteTexture(frame.stage.tex); textures-- }
    frame.stage = { tex: tex2d(sw, sh), key, gen: generation, w: sw, h: sh }
  }
  gl.bindTexture(gl.TEXTURE_2D, frame.stage.tex)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
  const fa = frame.w / frame.h, sa = sw / sh
  pass(COVER, { src: frame.stage }, { scale: sa > fa ? [fa / sa, 1] : [1, sa / fa] }, frame)
}
const COVER = `uniform sampler2D src; uniform vec2 scale; void main() { o = texture(src, (vUv - .5) * scale + .5); }`

/* A ring: one texture array of past frames. `push` copies a frame in (never draws into a layer); a pass samples it. */
export function makeRing(count, w, h) {
  if (!ready()) return null
  const bytes = count * w * h * 4
  if (ringBytes + bytes > RING_BUDGET) return null
  const tex = gl.createTexture(); textures++
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, w, h, count)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  ringBytes += bytes
  return { tex, layers: count, w, h, bytes, head: -1, filled: 0, gen: generation, small: null }
}
export const ringOk = (r) => !!r && r.gen === generation
export function freeRing(r) {
  if (!r || r.gen !== generation || !gl) return
  gl.deleteTexture(r.tex); textures--; ringBytes -= r.bytes
  if (r.small) freeFrame(r.small)
}
export function pushRing(ring, frame) {
  if (!ready() || !ringOk(ring) || !frame || frame.gen !== generation) return
  let from = frame
  if (frame.w !== ring.w || frame.h !== ring.h) {
    if (!frameOk(ring.small, ring.w, ring.h)) ring.small = makeFrame(ring.w, ring.h)
    copy(frame, ring.small); from = ring.small
  }
  ring.head = (ring.head + 1) % ring.layers
  ring.filled = Math.min(ring.layers, ring.filled + 1)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, ring.tex)
  gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, ring.head, 0, 0, ring.w, ring.h)
}

/* The frame on the engine's own canvas, for a display to draw from. Valid until the next call. */
export function present(frame, w, h) {
  if (!ready() || !frame || frame.gen !== generation) return null
  if (canvas.width !== frame.w || canvas.height !== frame.h) { canvas.width = frame.w; canvas.height = frame.h }
  // with a size (plan 26, 4.1): the whole picture drawn that small into the canvas's bottom left corner, for the one
  // reader that takes a picture off the card. It reads those few pixels, never the frame.
  if (w && h) pass(COPY, { src: frame }, null, null, [Math.min(w, canvas.width), Math.min(h, canvas.height)])
  else copy(frame, null)
  return canvas
}

/* The loop's time, set once a frame by the render loop. Nothing here reads the wall clock. */
export function setClock(t) { clock.t = t; clock.frame = Math.floor(t * 60 + 1e-6) }
export const getClock = () => clock

export const stats = () => ({ contexts, textures, ringBytes, generation, lost })
export const context = () => (boot(), gl)
