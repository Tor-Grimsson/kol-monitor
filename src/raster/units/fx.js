// The FX units (plan 23, 3.2). Each is one pass: a fragment body, the knobs it has, when it is at rest (a setting
// that changes nothing, so the pass is skipped), and its uniforms from the knob values. Mirror's `CANVAS_FX_DEFS`
// is the starting list of units and knobs; the bodies are written for this engine: time in seconds from the loop,
// noise as a hash of position and frame, colour premultiplied.
//
// A knob is `{ key, label, def, min, max, step }`; one with `options` is a select. A unit has at most seven.
import { frameOk, makeFrame, upload } from '../engine/engine.js'
import { RING_GLSL, ringUniforms } from './ring.js'

// ASCII's glyphs, dark to bright, drawn once into one strip
export const ASCII_RAMP = ' .:-=+*#%@'
const ATLAS_CELL = 32, ATLAS_W = ATLAS_CELL * ASCII_RAMP.length
let atlasCanvas = null
function asciiAtlas() {
  if (atlasCanvas) return atlasCanvas
  atlasCanvas = document.createElement('canvas'); atlasCanvas.width = ATLAS_W; atlasCanvas.height = ATLAS_CELL
  const ctx = atlasCanvas.getContext('2d')
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ATLAS_W, ATLAS_CELL) // inks: canvas
  ctx.fillStyle = '#fff'; ctx.font = `${ATLAS_CELL}px monospace`; ctx.textBaseline = 'top' // inks: canvas
  for (let i = 0; i < ASCII_RAMP.length; i++) ctx.fillText(ASCII_RAMP[i], i * ATLAS_CELL + ATLAS_CELL * 0.2, 0)
  return atlasCanvas
}

const yes = [{ value: 0, label: 'off' }, { value: 1, label: 'on' }]
const axis = [{ value: 0, label: 'x' }, { value: 1, label: 'y' }]

export const SLIT_FRAMES = 32

// Pixel Sort: the most passes a second, the most in one frame, and the longest hold in seconds
export const SORT_RATE = 480, SORT_MOST = 32, SORT_HOLD = 10

// Smear: how many times a second its history fades
const SMEAR_RATE = 30

// a tiled picture: its size across and up, and where it has drifted to, in parts of the picture
const TILE_FRAG = `uniform sampler2D src; uniform vec2 tile, pos;
void main() { o = texture(src, fract((vUv - pos - 0.5) / tile + 0.5)); }`

const WAVES = [
  (t) => Math.sin(t),
  (t) => Math.asin(Math.sin(t)) * (2 / Math.PI),
  (t) => Math.sign(Math.sin(t)),
  (t) => 2 * (t / (2 * Math.PI) - Math.floor(0.5 + t / (2 * Math.PI))),
]

// Breathe's curves, there and back alike (Mirror's seven, gsap's `inOut` forms), 0..1 in and out
const pw = (n) => (t) => (t < 0.5 ? Math.pow(2 * t, n) / 2 : 1 - Math.pow(2 - 2 * t, n) / 2)
export const EASES = [
  ['sine', (t) => 0.5 - Math.cos(Math.PI * t) / 2],
  ['quad', pw(2)], ['cubic', pw(3)], ['quart', pw(4)],
  ['expo', (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : 1 - Math.pow(2, 10 - 20 * t) / 2)],
  ['back', (t) => { const c = 1.70158 * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (2 * t - 2) + c) + 2) / 2 }],
  ['elastic', (t) => { const c = (2 * Math.PI) / 4.5; return t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c)) / 2 : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c)) / 2 + 1 }],
]
const ORIGINS = [['mid', [0.5, 0.5]], ['tl', [0, 1]], ['tr', [1, 1]], ['bl', [0, 0]], ['br', [1, 0]]]
export const breatheTime = (speed) => 5.5 - (Math.min(100, speed) / 100) * 5

export const FX_UNITS = {
  none: { label: '—', knobs: [], rest: () => true },

  threshold: {
    label: 'Threshold',
    knobs: [{ key: 'level', label: 'lvl', def: 50 }],
    rest: () => false,
    frag: `uniform sampler2D src; uniform float level;
void main() { vec4 c = texture(src, vUv); o = vec4(vec3(luma(c.rgb) >= level ? 1.0 : 0.0), 1.0); }`,
    uniforms: (p, u) => { u.level = Math.max(0.004, p.level / 100); return u },
  },

  chromatic: {
    label: 'RGB Split',
    knobs: [{ key: 'x', label: 'x', def: 5, max: 50 }, { key: 'y', label: 'y', def: 0, max: 50 }],
    rest: (p) => p.x < 0.5 && p.y < 0.5,
    // offsets are in pixels of a 960 wide picture, so the look holds at every working size
    frag: `uniform sampler2D src; uniform vec2 offset;
void main() {
  vec2 d = offset / vec2(960.0, 540.0);
  vec4 r = texture(src, vUv - d), g = texture(src, vUv), b = texture(src, vUv + d);
  o = vec4(r.r, g.g, b.b, max(g.a, max(r.a, b.a)));
}`,
    uniforms: (p, u) => { u.offset = [p.x, p.y]; return u },
  },

  analog: {
    label: 'Analog TV',
    knobs: [{ key: 'split', label: 'split', def: 25 }, { key: 'skew', label: 'skew', def: 20 }, { key: 'roll', label: 'roll', def: 0 }, { key: 'vhs', label: 'vhs', def: 0 }, { key: 'crt', label: 'crt', def: 0 }, { key: 'wob', label: 'wob', def: 0 }, { key: 'tear', label: 'tear', def: 0 }],
    rest: (p) => p.split < 0.5 && p.skew < 0.5 && p.roll < 0.5 && p.vhs < 0.5 && p.crt < 0.5 && p.wob < 0.5 && p.tear < 0.5,
    // the roll is a position that adds up with the loop's time, so a slow frame slows it and never jumps it
    tick: (s, p, dt) => { s.roll = ((s.roll ?? 0) + dt * (p.roll / 100) * 0.8) % 1 },
    frag: `uniform sampler2D src;
uniform float split, skew, roll, vhs, crt, wob, tear;
float h1(float n) { return hash(vec2(n, 7.0)); }
void main() {
  vec2 uv = vUv;
  uv.y = fract(uv.y + roll);
  if (skew > 0.001) uv.x += sin(floor(uv.y * 24.0) * 0.7 + uTime * 2.2) * skew * 0.06;
  // the wobbulator: a wave down the raster that bends every line
  if (wob > 0.001) uv.x += sin(uv.y * 18.0 + uTime * 3.0) * wob * 0.05;
  // a tear throws whole bands sideways, the same bands for two frames
  if (tear > 0.001) uv.x += (h1(floor(uv.y * 32.0) + floor(uFrame * 0.5) * 61.0) - 0.5) * tear * 0.25;
  if (vhs > 0.001) {
    float head = smoothstep(0.10, 0.0, uv.y);
    uv.x += (h1(floor(uv.y * 200.0) + floor(uFrame * 0.4) * 17.0) - 0.5) * vhs * 0.12 * head;
    // dropout streaks: a few lines a frame lose their signal
    float line = floor(uv.y * 270.0);
    if (h1(line + floor(uFrame * 0.5) * 131.0) > 1.0 - vhs * 0.02) uv.x += 0.03 * vhs;
  }
  uv = clamp(uv, 0.0, 1.0);
  vec4 c = texture(src, uv);
  if (split > 0.001) {
    float d = split * 0.02;
    vec4 r = texture(src, clamp(uv + vec2(d, 0.0), 0.0, 1.0)), b = texture(src, clamp(uv - vec2(d, 0.0), 0.0, 1.0));
    c = vec4(r.r, c.g, b.b, max(c.a, max(r.a, b.a)));
  }
  if (crt > 0.001) {
    float line = 0.5 + 0.5 * sin(vUv.y * 540.0 * 3.14159);
    c.rgb *= 1.0 - crt * 0.35 * (1.0 - line);
    float col = mod(floor(vUv.x * 960.0), 3.0);
    vec3 mask = col < 1.0 ? vec3(1.0, 0.85, 0.85) : col < 2.0 ? vec3(0.85, 1.0, 0.85) : vec3(0.85, 0.85, 1.0);
    c.rgb *= mix(vec3(1.0), mask, crt);
    vec2 d = vUv - 0.5;
    c.rgb *= 1.0 - crt * 0.7 * dot(d, d);
  }
  o = c;
}`,
    uniforms: (p, u, s) => { u.split = p.split / 100; u.skew = p.skew / 100; u.roll = s.roll ?? 0; u.vhs = p.vhs / 100; u.crt = p.crt / 100; u.wob = p.wob / 100; u.tear = p.tear / 100; return u },
  },

  slitscan: {
    label: 'Slitscan',
    // depth is how far back the last band reads, in hundredths of the ring's reach; space is the echo spacing likewise
    knobs: [{ key: 'depth', label: 'depth', def: 60 }, { key: 'bands', label: 'bands', def: 24, min: 2, max: 64, step: 1 }, { key: 'axis', label: 'axis', def: 0, options: axis },
      { key: 'trail', label: 'trail', def: 0 }, { key: 'echo', label: 'echo', def: 0 }, { key: 'space', label: 'space', def: 30 }, { key: 'fade', label: 'fade', def: 60 }],
    rest: (p) => p.depth < 0.5 && p.trail < 0.5 && p.echo < 0.5,
    ring: SLIT_FRAMES,
    needsLast: true,
    frag: RING_GLSL + `uniform sampler2DArray ring; uniform sampler2D last;
uniform float depth, bands, axis, trail, echoes, space, fade, reach, dt;
void main() {
  float pos = axis > 0.5 ? vUv.x : 1.0 - vUv.y;
  float band = floor(pos * bands) / max(1.0, bands - 1.0);
  float age = band * depth * reach;
  vec4 c = past(ring, vUv, age);
  // relay hops: the same band again, further back and weaker each time
  float gain = 1.0;
  for (int i = 1; i <= 4; i++) {
    if (float(i) > echoes) break;
    gain *= fade;
    c = max(c, past(ring, vUv, age + float(i) * space * reach) * gain);
  }
  // persistence: last turn's picture fades by a rate per second, so it looks the same at any frame rate
  if (trail > 0.001) c = max(c, texture(last, vUv) * pow(trail, dt * 60.0));
  o = c;
}`,
    uniforms: (p, u, s, ring, t, dt) => {
      ringUniforms(ring, t, u)
      u.depth = p.depth / 100; u.bands = Math.max(2, Math.round(p.bands)); u.axis = p.axis; u.trail = Math.min(0.98, (p.trail / 100) * 0.98)
      u.echoes = Math.round((p.echo / 100) * 4); u.space = p.space / 100 / 4; u.fade = p.fade / 100; u.reach = ring.reach; u.dt = dt
      return u
    },
  },

  // Smear (plan 28, 1.1): the picture over its own fading history. The unit keeps the history in two frames of its own;
  // the picture is added to it every frame and it fades on a fixed tick of the loop's time, so eight bit rounding is
  // the same at any frame rate. `fade` is tenths of a second until a hundredth is left, `amt` how much of the picture
  // covers the history. Where the picture is clear the history shows in full.
  smear: {
    label: 'Smear',
    knobs: [{ key: 'amt', label: 'amt', def: 50 }, { key: 'fade', label: 'fade', def: 20 }],
    rest: (p) => p.fade < 0.5,
    take: (s) => { if (s.kept) return false; s.kept = true; s.acc = 0; return true },
    passes: (s, p, dt) => {
      s.acc += dt * SMEAR_RATE
      s.ticks = Math.floor(s.acc + 1e-6)
      s.acc = Math.max(0, s.acc - s.ticks)
      return 1
    },
    // a tick takes at least one level off, or a dark trail would never go
    frag: `uniform sampler2D src, now; uniform float keep, least;
void main() { vec4 old = texture(src, vUv); o = max(texture(now, vUv), max(vec4(0.0), min(old * keep, old - least))); }`,
    over: `uniform sampler2D src, now; uniform float amt;
void main() { vec4 n = texture(now, vUv) * amt; o = n + texture(src, vUv) * (1.0 - n.a); }`,
    uniforms: (p, u, s) => { u.amt = p.amt / 100; u.keep = Math.pow(0.01, s.ticks / (SMEAR_RATE * (p.fade / 10))); u.least = s.ticks / 255; return u },
  },

  edge: {
    label: 'Edge Detect',
    knobs: [{ key: 'threshold', label: 'thr', def: 30 }, { key: 'invert', label: 'inv', def: 0, options: yes }],
    rest: () => false,
    frag: `uniform sampler2D src; uniform float threshold, invert;
float l(vec2 uv) { return luma(texture(src, clamp(uv, 0.0, 1.0)).rgb); }
void main() {
  vec2 t = 1.0 / uRes;
  float gx = -l(vUv + vec2(-t.x, -t.y)) + l(vUv + vec2(t.x, -t.y)) - 2.0 * l(vUv + vec2(-t.x, 0.0)) + 2.0 * l(vUv + vec2(t.x, 0.0)) - l(vUv + vec2(-t.x, t.y)) + l(vUv + vec2(t.x, t.y));
  float gy = -l(vUv + vec2(-t.x, -t.y)) + l(vUv + vec2(-t.x, t.y)) - 2.0 * l(vUv + vec2(0.0, -t.y)) + 2.0 * l(vUv + vec2(0.0, t.y)) - l(vUv + vec2(t.x, -t.y)) + l(vUv + vec2(t.x, t.y));
  float v = length(vec2(gx, gy)) >= threshold ? 1.0 : 0.0;
  o = vec4(vec3(invert > 0.5 ? 1.0 - v : v), 1.0);
}`,
    uniforms: (p, u) => { u.threshold = Math.max(0.004, p.threshold / 100); u.invert = p.invert; return u },
  },

  posterize: {
    label: 'Posterize',
    knobs: [{ key: 'levels', label: 'lvls', def: 4, min: 2, max: 32, step: 1 }],
    rest: () => false,
    frag: `uniform sampler2D src; uniform float levels;
void main() { vec4 c = texture(src, vUv); float n = max(1.0, levels - 1.0); vec3 s = c.a > 0.001 ? c.rgb / c.a : vec3(0.0); o = vec4(floor(s * n + 0.5) / n * c.a, c.a); }`,
    uniforms: (p, u) => { u.levels = Math.max(2, Math.round(p.levels)); return u },
  },

  mirror: {
    label: 'Mirror',
    knobs: [{ key: 'axis', label: 'axis', def: 0, options: axis }],
    rest: () => false,
    // the first half reflected over the second, on the chosen axis; sampled on the pixel so both halves are equal to the bit
    frag: `uniform sampler2D src; uniform float axis;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), size = ivec2(uRes);
  if (axis > 0.5) { if (p.y < size.y / 2) p.y = size.y - 1 - p.y; }
  else if (p.x >= size.x / 2) p.x = size.x - 1 - p.x;
  o = texelFetch(src, p, 0);
}`,
    uniforms: (p, u) => { u.axis = p.axis; return u },
  },

  dither: {
    label: 'Dither',
    knobs: [{ key: 'cell', label: 'cell', def: 2, min: 1, max: 16, step: 1 }, { key: 'bias', label: 'bias', def: 50 }, { key: 'mask', label: 'mask', def: 0, options: [{ value: 0, label: 'bayer' }, { value: 1, label: 'noise' }] }, { key: 'color', label: 'color', def: 0, options: yes }],
    rest: () => false,
    frag: `uniform sampler2D src; uniform float cell, bias, mask, color;
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float bayer(vec2 p) { ivec2 f = ivec2(mod(p, 4.0)); return BAYER[f.y * 4 + f.x] / 16.0; }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec4 c = texture(src, vUv);
  vec2 px = floor(vUv * vec2(960.0, 540.0) / max(1.0, cell));
  float t = mask > 0.5 ? ign(px) : bayer(px) + 0.03125;
  o = color > 0.5 ? vec4(step(vec3(t), c.rgb + bias), 1.0) : vec4(vec3(luma(c.rgb) + bias > t ? 1.0 : 0.0), 1.0);
}`,
    uniforms: (p, u) => { u.cell = Math.max(1, Math.round(p.cell)); u.bias = (p.bias / 100 - 0.5) * 0.6; u.mask = p.mask; u.color = p.color; return u },
  },

  ascii: {
    label: 'ASCII',
    knobs: [{ key: 'cell', label: 'cell', def: 8, min: 4, max: 32, step: 1 }, { key: 'gain', label: 'gain', def: 100, min: 20, max: 300 }, { key: 'color', label: 'color', def: 0, options: yes }],
    rest: () => false,
    // the glyphs are drawn once on a 2D canvas and kept as a frame; a pass only picks one a cell
    inputs: (s) => { if (!frameOk(s.atlas, ATLAS_W, ATLAS_CELL)) { s.atlas = makeFrame(ATLAS_W, ATLAS_CELL); if (s.atlas) upload(s.atlas, asciiAtlas()) } return s.atlas },
    inputName: 'atlas',
    frag: `uniform sampler2D src; uniform sampler2D atlas; uniform float cell, gain, color;
void main() {
  vec2 res = vec2(960.0, 540.0), px = vUv * res, origin = floor(px / cell) * cell;
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) sum += texture(src, clamp((origin + (vec2(float(i), float(j)) + 0.5) * (cell / 3.0)) / res, 0.0, 1.0)).rgb;
  vec3 avg = sum / 9.0;
  float gi = floor(clamp(luma(avg) * gain, 0.0, 1.0) * ${ASCII_RAMP.length - 1}.0 + 0.5);
  if (gi < 1.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 inCell = (px - origin) / cell;
  float m = texture(atlas, vec2((gi + inCell.x) / ${ASCII_RAMP.length}.0, inCell.y)).r;
  o = vec4((color > 0.5 ? avg : vec3(1.0)) * m, 1.0);
}`,
    uniforms: (p, u) => { u.cell = Math.max(4, Math.round(p.cell)); u.gain = p.gain / 100; u.color = p.color; return u },
  },

  halftone: {
    label: 'Halftone',
    knobs: [{ key: 'cell', label: 'cell', def: 8, min: 3, max: 32, step: 1 }, { key: 'gain', label: 'gain', def: 100, min: 20, max: 200 }, { key: 'color', label: 'color', def: 0, options: yes }, { key: 'invert', label: 'inv', def: 0, options: yes }],
    rest: () => false,
    // one dot a cell, its radius from the brightness at the cell's centre
    frag: `uniform sampler2D src; uniform float cell, gain, color, invert;
void main() {
  vec2 res = vec2(960.0, 540.0), px = vUv * res, centre = (floor(px / cell) + 0.5) * cell;
  vec3 c = texture(src, clamp(centre / res, 0.0, 1.0)).rgb;
  float l = luma(c); if (invert > 0.5) l = 1.0 - l;
  float rad = sqrt(min(1.0, l * gain)) * cell * 0.71;
  float on = step(distance(px, centre), rad);
  vec3 ground = vec3(invert), ink = color > 0.5 ? c : vec3(1.0 - invert);
  o = vec4(mix(ground, ink, on), 1.0);
}`,
    uniforms: (p, u) => { u.cell = Math.max(3, Math.round(p.cell)); u.gain = p.gain / 100; u.color = p.color; u.invert = p.invert; return u },
  },

  scanline: {
    label: 'Scanline',
    knobs: [{ key: 'gap', label: 'gap', def: 3, min: 2, max: 16, step: 1 }, { key: 'dark', label: 'dark', def: 60 }, { key: 'roll', label: 'roll', def: 0 }, { key: 'glow', label: 'glow', def: 20 }],
    rest: (p) => p.dark < 0.5,
    // the roll is a position in rows that adds up with the loop's time
    tick: (s, p, dt) => { s.shift = ((s.shift ?? 0) + dt * p.roll * 0.4) % 4096 },
    frag: `uniform sampler2D src; uniform float gap, dark, glow, shift;
void main() {
  float k = mod(floor(vUv.y * 540.0) + floor(shift), gap);
  float f = k < 0.5 ? 1.0 : (k < 1.5 || k > gap - 1.5) ? dark + (1.0 - dark) * glow : dark;
  vec4 c = texture(src, vUv);
  o = vec4(c.rgb * f, c.a);
}`,
    uniforms: (p, u, s) => { u.gap = Math.max(2, Math.round(p.gap)); u.dark = 1 - p.dark / 100; u.glow = p.glow / 100; u.shift = s.shift ?? 0; return u },
  },

  refraction: {
    label: 'Refraction',
    knobs: [{ key: 'amount', label: 'amt', def: 30 }, { key: 'scale', label: 'scale', def: 24, min: 4, max: 128 }, { key: 'flow', label: 'flow', def: 30 }],
    rest: (p) => p.amount < 0.5,
    // the glass moves by a position that adds up with the loop's time
    tick: (s, p, dt) => { s.t = (s.t ?? 0) + dt * (p.flow / 100) * 2 },
    frag: `uniform sampler2D src; uniform float amount, scale, flow;
void main() {
  vec2 res = vec2(960.0, 540.0), p = vUv * res;
  float amt = amount * 540.0 * 0.06, t = flow;
  float dx = sin(p.y / scale + t) * amt + sin((p.x + p.y) / (scale * 1.7) - t * 0.7) * amt * 0.5;
  float dy = cos(p.x / scale - t * 0.8) * amt + cos((p.x - p.y) / (scale * 2.1) + t * 0.5) * amt * 0.5;
  o = texture(src, clamp((p + vec2(dx, dy)) / res, 0.0, 1.0));
}`,
    uniforms: (p, u, s) => { u.amount = p.amount / 100; u.scale = Math.max(4, p.scale); u.flow = s.t ?? 0; return u },
  },

  // ── plan 26 ──────────────────────────────────────────────────────────────────────────────────────────────────
  // Pixel Sort (W2). A row sort has no one-pass form, so the unit keeps a picture of its own and runs odd-even swap
  // passes on it: a pixel and its neighbour change places when both are in a run (brighter than `thr`) and stand in
  // the wrong order. `rate` is passes a second by the loop's time, so the sort runs alike at any frame rate; `hold`
  // is how long the kept picture is sorted before the in is taken again (full: never, the picture sorts to the end).
  pixelsort: {
    label: 'Pixel Sort',
    knobs: [{ key: 'thr', label: 'thr', def: 30 }, { key: 'dir', label: 'dir', def: 0, options: axis }, { key: 'rate', label: 'rate', def: 50 }, { key: 'hold', label: 'hold', def: 30 }],
    rest: (p) => p.rate < 0.5,
    take: (s, p, dt) => {
      s.age = (s.age ?? 0) + dt
      if (s.kept && (p.hold >= 99.5 || s.age < (p.hold / 100) * SORT_HOLD)) return false
      s.kept = true; s.age = 0
      return true
    },
    passes: (s, p, dt) => {
      s.acc = (s.acc ?? 0) + (p.rate / 100) * SORT_RATE * dt
      const n = Math.min(SORT_MOST, Math.floor(s.acc))
      s.acc = Math.min(1, s.acc - n)
      return n
    },
    frag: `uniform sampler2D src; uniform float level, axis, phase;
void main() {
  ivec2 size = textureSize(src, 0), at = ivec2(gl_FragCoord.xy), d = axis > 0.5 ? ivec2(0, 1) : ivec2(1, 0);
  int i = axis > 0.5 ? at.y : at.x, n = axis > 0.5 ? size.y : size.x;
  // this pass pairs every pixel with one neighbour; first is the lower one of its pair
  bool first = ((i + int(phase)) & 1) == 0;
  int j = first ? i + 1 : i - 1;
  vec4 me = texelFetch(src, at, 0);
  o = me;
  if (j < 0 || j >= n) return;
  vec4 other = texelFetch(src, first ? at + d : at - d, 0);
  float a = luma(me.rgb), b = luma(other.rgb);
  if (a < level || b < level) return;
  if (first ? a > b : b > a) o = other;
}`,
    uniforms: (p, u, s) => { u.level = p.thr / 100; u.axis = p.dir; s.n = (s.n ?? 0) + 1; u.phase = s.n & 1; return u },
  },

  // Mirror's halls (W3), written for this engine. Displacement: the picture pushed sideways by a noise field made here.
  // Mirror's eight variants are eight settings of this unit (docs, 02-components/raster.md).
  displace: {
    label: 'Displace',
    knobs: [{ key: 'freq', label: 'freq', def: 10, min: 1, max: 50 }, { key: 'oct', label: 'oct', def: 2, min: 1, max: 4, step: 1 }, { key: 'scale', label: 'scale', def: 20 },
      { key: 'seed', label: 'seed', def: 1, step: 1 }, { key: 'speed', label: 'speed', def: 0 }, { key: 'kind', label: 'kind', def: 0, options: [{ value: 0, label: 'turb' }, { value: 1, label: 'fractal' }] }],
    rest: (p) => p.scale < 0.5,
    tick: (s, p, dt) => { s.t = (s.t ?? 0) + dt * (p.speed / 100) * 5 },
    frag: `uniform sampler2D src; uniform float freq, oct, amount, seed, flow, kind;
float dvn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float dfield(vec2 p) { float a = 0.5, sum = 0.0, all = 0.0;
  for (int k = 0; k < 4; k++) { if (float(k) >= oct) break; float v = dvn(p); sum += a * (kind > 0.5 ? v : abs(v * 2.0 - 1.0)); all += a; p = p * 2.0 + 19.7; a *= 0.5; }
  return sum / all; }
void main() {
  vec2 res = vec2(960.0, 540.0), p = vUv * res * freq + seed * 17.3 + vec2(flow * 0.37, flow * 0.21);
  vec2 d = (vec2(dfield(p), dfield(p + 57.1)) - 0.5) * 2.0 * amount;
  o = texture(src, clamp(vUv + d / res, 0.0, 1.0));
}`,
    uniforms: (p, u, s) => { u.freq = p.freq / 1000; u.oct = Math.round(p.oct); u.amount = p.scale; u.seed = Math.round(p.seed); u.flow = s.t ?? 0; u.kind = p.kind; return u },
  },

  // Copies: Mirror's are tiled pictures, so these repeat past the edge. Slices: the picture squeezed and tiled, drifting.
  slices: {
    label: 'Slices',
    knobs: [{ key: 'tile', label: 'tile x', def: 30, min: 10, max: 200 }, { key: 'speed', label: 'speed', def: 0 }, { key: 'dir', label: 'dir', def: 0, options: [{ value: 0, label: 'x' }, { value: 1, label: 'y' }, { value: 2, label: 'diag' }] }],
    rest: (p) => Math.abs(p.tile - 100) < 0.5 && p.speed < 0.5,
    tick: (s, p, dt) => { const d = dt * (p.speed / 100) * 0.6; s.x = ((s.x ?? 0) + (p.dir === 1 ? 0 : d)) % 1; s.y = ((s.y ?? 0) + (p.dir === 1 ? d : p.dir === 2 ? d * 0.5 : 0)) % 1 },
    frag: TILE_FRAG,
    uniforms: (p, u, s) => { u.tile = [p.tile / 100, 1]; u.pos = [s.x ?? 0, s.y ?? 0]; return u },
  },

  // Glitch: bands thrown sideways, each to a new place `speed` times a second, easing there by `smooth`
  glitch: {
    label: 'Glitch',
    knobs: [{ key: 'count', label: 'slices', def: 20, min: 5, max: 60, step: 1 }, { key: 'offset', label: 'offset', def: 50, max: 200 }, { key: 'speed', label: 'speed', def: 0, max: 50 },
      { key: 'smooth', label: 'smooth', def: 10 }, { key: 'dir', label: 'dir', def: 0, options: axis }],
    rest: (p) => p.offset < 0.5,
    tick: (s, p, dt) => { s.t = (s.t ?? 0) + dt * (p.speed / 10) },
    frag: `uniform sampler2D src; uniform float count, amount, epoch, phase, ease, axis;
void main() {
  float n = axis > 0.5 ? floor(count * 16.0 / 9.0 + 0.5) : count;
  float band = floor((axis > 0.5 ? vUv.x : vUv.y) * n);
  float a = hash(vec2(band, epoch)) - 0.5, b = hash(vec2(band, epoch + 1.0)) - 0.5;
  float off = mix(a, b, smoothstep(0.0, ease, phase)) * 2.0 * amount;
  o = texture(src, clamp(vUv + (axis > 0.5 ? vec2(0.0, off / 540.0) : vec2(off / 960.0, 0.0)), 0.0, 1.0));
}`,
    uniforms: (p, u, s) => { const t = s.t ?? 0; u.count = Math.round(p.count); u.amount = p.offset; u.epoch = Math.floor(t); u.phase = t - Math.floor(t); u.ease = Math.max(0.001, 1 - p.smooth / 100); u.axis = p.dir; return u },
  },

  // Morph: the tiled picture's size swings on a wave, across and a quarter turn later up and down, and it drifts
  morph: {
    label: 'Morph',
    knobs: [{ key: 'scale', label: 'scale', def: 100, min: 50, max: 500 }, { key: 'speed', label: 'speed', def: 0, max: 50 },
      { key: 'wave', label: 'wave', def: 0, options: [{ value: 0, label: 'sin' }, { value: 1, label: 'tri' }, { value: 2, label: 'sqr' }, { value: 3, label: 'saw' }] },
      { key: 'shift', label: 'shift', def: 0, options: [{ value: 0, label: 'none' }, { value: 1, label: 'x' }, { value: 2, label: 'y' }, { value: 3, label: 'diag' }] }],
    rest: (p) => Math.abs(p.scale - 100) < 0.5 && p.speed < 0.05,
    tick: (s, p, dt) => {
      const v = p.speed / 10, d = dt * v * 30 / 960
      s.n = (s.n ?? 0) + dt * v * 0.3
      s.x = ((s.x ?? 0) + (p.shift === 1 || p.shift === 3 ? d : 0)) % 1; s.y = ((s.y ?? 0) + (p.shift === 2 || p.shift === 3 ? d : 0)) % 1
    },
    frag: TILE_FRAG,
    uniforms: (p, u, s) => {
      const si = p.scale / 100, n = s.n ?? 0, far = (x) => (Math.abs(x) < 0.05 ? 0.05 : x)
      u.tile = p.speed < 0.05 ? [si, si] : [far(si + WAVES[p.wave](n)), far(si + WAVES[p.wave](n + Math.PI / 2))]
      u.pos = [s.x ?? 0, s.y ?? 0]
      return u
    },
  },

  // Radial: the tiled picture carried round a circle
  radial: {
    label: 'Radial',
    knobs: [{ key: 'radius', label: 'radius', def: 50, max: 300 }, { key: 'tile', label: 'tile', def: 50, min: 10, max: 200 }, { key: 'speed', label: 'speed', def: 0, max: 50 },
      { key: 'rot', label: 'rot', def: 0, options: [{ value: 0, label: 'cw' }, { value: 1, label: 'ccw' }] }],
    rest: (p) => Math.abs(p.tile - 100) < 0.5 && p.radius < 0.5,
    tick: (s, p, dt) => { s.a = ((s.a ?? 0) + dt * (p.speed / 10) * 1.2 * (p.rot ? -1 : 1)) % (Math.PI * 2) },
    frag: TILE_FRAG,
    uniforms: (p, u, s) => { const a = s.a ?? 0; u.tile = [p.tile / 100, p.tile / 100]; u.pos = [(Math.cos(a) * p.radius) / 960, (Math.sin(a) * p.radius) / 540]; return u },
  },

  // Kaleidoscope on a picture: wedges round the middle, each the mirror of its neighbour. The Math side's
  // Kaleidoscope works on points and is another module.
  kaleido: {
    label: 'Kaleido',
    knobs: [{ key: 'segs', label: 'segs', def: 6, min: 2, max: 24, step: 1 }, { key: 'zoom', label: 'zoom', def: 150, min: 10, max: 400 },
      { key: 'x', label: 'x', def: 0, min: -100, max: 100, bipolar: true }, { key: 'y', label: 'y', def: 0, min: -100, max: 100, bipolar: true },
      { key: 'gap', label: 'gap', def: 0, max: 50 }, { key: 'speed', label: 'speed', def: 0, max: 50 }, { key: 'split', label: 'split', def: 0, options: yes }],
    rest: () => false,
    tick: (s, p, dt) => { s.a = ((s.a ?? 0) + dt * (p.speed / 10) * 0.6) % (Math.PI * 2) },
    frag: `uniform sampler2D src; uniform float segs, zoom, gap, rot, split; uniform vec2 offset;
void main() {
  vec2 p = (vUv - 0.5) * vec2(16.0 / 9.0, 1.0);
  float seg = 6.2831853 / segs, a = atan(p.y, p.x), i = floor(a / seg + 0.5), local = a - i * seg;
  if (abs(local) > seg * 0.5 - gap * 0.5) { o = vec4(0.0); return; }
  // every wedge is folded about its own middle, so neighbours meet as mirrors; split turns every other one the other way
  float turn = split > 0.5 && mod(i, 2.0) > 0.5 ? -rot : rot;
  float b = abs(local) + turn;
  o = texture(src, clamp(0.5 + offset + (length(p) / zoom) * vec2(cos(b), sin(b)) / vec2(16.0 / 9.0, 1.0), 0.0, 1.0));
}`,
    uniforms: (p, u, s) => { u.segs = Math.max(2, Math.round(p.segs)); u.zoom = Math.max(0.1, p.zoom / 100); u.gap = (p.gap / 360) * Math.PI * 2; u.rot = s.a ?? 0; u.split = p.split; u.offset = [p.x / 200, p.y / 200]; return u },
  },

  // Movement: the picture grown and let go again, there and back in loop time. `speed` at 0 holds it at `amt`.
  breathe: {
    label: 'Breathe',
    knobs: [{ key: 'type', label: 'type', def: 0, options: [{ value: 0, label: 'scale' }, { value: 1, label: 'stretch' }, { value: 2, label: 'harm' }] },
      { key: 'speed', label: 'speed', def: 0 }, { key: 'amt', label: 'amt', def: 130, min: 100, max: 200 },
      { key: 'ease', label: 'ease', def: 0, options: EASES.map(([label], value) => ({ value, label })) },
      { key: 'origin', label: 'origin', def: 0, options: ORIGINS.map(([label], value) => ({ value, label })) }],
    rest: (p) => p.amt < 100.5,
    // one way takes 5.5 seconds at the slowest and half a second at the fastest, as Mirror's does
    tick: (s, p, dt) => { s.ph = p.speed < 0.5 ? 1 : ((s.ph ?? 0) + dt / breatheTime(p.speed)) % 2 },
    frag: `uniform sampler2D src; uniform vec2 size, origin;
void main() { o = texture(src, clamp((vUv - origin) / size + origin, 0.0, 1.0)); }`,
    uniforms: (p, u, s) => {
      const ph = s.ph ?? 1, k = EASES[p.ease][1](ph <= 1 ? ph : 2 - ph), by = (to) => 1 + (to - 1) * k, a = p.amt / 100
      u.size = p.type === 0 ? [by(a), by(a)] : p.type === 1 ? [by(a), by(1.1)] : [by(a), 1]
      u.origin = ORIGINS[p.origin][1]
      return u
    },
  },
}

export const FX_ORDER = ['none', 'chromatic', 'edge', 'posterize', 'mirror', 'threshold', 'dither', 'ascii', 'analog', 'halftone', 'scanline', 'refraction', 'slitscan', 'smear', 'pixelsort', 'displace', 'slices', 'glitch', 'morph', 'radial', 'kaleido', 'breathe']
export const MAX_KNOBS = 7
