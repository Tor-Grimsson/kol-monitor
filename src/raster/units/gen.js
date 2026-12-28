// The Generator's engines (plan 23, 3.7). Six are a function of position and time, so each is one shader at the full
// working size; Mirror ran them in JS at 384 pixels and scaled up. Particles is drawn on a 2D canvas and uploaded.
// Mirror's engines are the list and the maths; time here is each slot's own position, which adds up with the loop's
// time by the slot's speed, so an engine moves the same distance in a second at any frame rate.
//
// In a shader: `T` is the slot's time, `q` is the position with 1 the picture's height and y down from the top.
const HEAD = `uniform float T; uniform vec3 tint; uniform float level;
float h2(vec2 p) { return hash(p + 17.0); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p), s = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), s.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), s.x), s.y); }
float fbm(vec2 p, float oct) { float v = 0.0, a = 1.0, n = 0.0; for (int i = 0; i < 6; i++) { if (float(i) >= oct) break; v += vnoise(p) * a; n += a; a *= 0.5; p *= 2.0; } return v / max(n, 1e-4); }
vec3 hsl(float h, float s, float l) { vec3 k = mod(vec3(0.0, 8.0, 4.0) + h / 30.0, 12.0); float a = s * min(l, 1.0 - l); return l - a * max(vec3(-1.0), min(min(k - 3.0, 9.0 - k), vec3(1.0))); }
vec4 put(vec3 c) { return vec4(clamp(c, 0.0, 1.0) * tint * level, level); }
#define q vec2(vUv.x * uRes.x / uRes.y, 1.0 - vUv.y)
`
const opt = (...labels) => labels.map((label, value) => ({ value, label }))
const speed = { key: 'speed', label: 'speed', def: 30, min: -100, max: 100, bipolar: true }
const contrast = { key: 'contrast', label: 'con', def: 100, max: 200 }

export const GEN_ENGINES = {
  off: { label: '—', knobs: [] },

  noise: {
    label: 'noise',
    knobs: [{ key: 'type', label: 'type', def: 0, options: opt('smooth', 'snow') }, { key: 'scale', label: 'scale', def: 20, min: 1, max: 100 }, { key: 'detail', label: 'detail', def: 3, min: 1, max: 6, step: 1 }, speed,
      { key: 'dir', label: 'dir', def: 0, options: opt('evolve', 'left', 'right', 'up', 'down', 'drift') }, contrast, { key: 'color', label: 'color', def: 0, options: opt('mono', 'color') }],
    frag: HEAD + `uniform float type, scale, detail, dir, con, color;
float adj(float v) { return (v - 0.5) * con + 0.5; }
void main() {
  vec2 pan = dir < 0.5 ? vec2(0.0) : dir < 1.5 ? vec2(T * 3.0, 0.0) : dir < 2.5 ? vec2(-T * 3.0, 0.0) : dir < 3.5 ? vec2(0.0, T * 3.0) : dir < 4.5 ? vec2(0.0, -T * 3.0) : vec2(cos(T * 1.5), sin(T * 1.5)) * 4.0;
  if (type > 0.5) {
    // snow: a new field of grains every sixtieth of a second of the slot's time
    vec2 cell = floor(q * 540.0 / max(1.0, scale * 0.1)) + pan * 10.0 + floor(T * 60.0) * vec2(79.19, 61.51);
    o = put(color > 0.5 ? vec3(adj(hash(cell)), adj(hash(cell + 50.21)), adj(hash(cell + 30.19))) : vec3(adj(hash(cell))));
    return;
  }
  vec2 p = q * 384.0 / max(0.5, scale) + pan;
  float m = sin(T * 3.0) * 0.5 + 0.5;
  o = put(color > 0.5
    ? vec3(adj(mix(fbm(p, detail), fbm(p + 100.0, detail), m)), adj(mix(fbm(p + 1000.0, detail), fbm(p + 1100.0, detail), m)), adj(mix(fbm(p + 2000.0, detail), fbm(p + 2100.0, detail), m)))
    : vec3(adj(mix(fbm(p, detail), fbm(p + 100.0, detail), m))));
}`,
    uniforms: (p, u) => { u.type = p.type; u.scale = p.scale; u.detail = Math.round(p.detail); u.dir = p.dir; u.con = p.contrast / 100; u.color = p.color; return u },
  },

  field: {
    label: 'field',
    knobs: [{ key: 'mode', label: 'mode', def: 4, options: opt('stripes', 'swirl', 'noise', 'voronoi', 'clouds', 'sea') }, { key: 'scale', label: 'scale', def: 4, min: 1, max: 16 }, { key: 'detail', label: 'detail', def: 4, min: 1, max: 6, step: 1 },
      { key: 'warp', label: 'warp', def: 40 }, speed, contrast],
    frag: HEAD + `uniform float mode, scale, detail, warp, con;
const float TAU = 6.2831853;
float voronoi(vec2 p, float t) { vec2 i = floor(p); float f1 = 8.0, f2 = 8.0;
  for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) { vec2 c = i + vec2(float(ox), float(oy));
    vec2 pt = c + 0.5 + vec2(sin(t + h2(c) * TAU), cos(t + h2(c + vec2(41.3, -17.9)) * TAU)) * 0.5;
    float d = distance(pt, p); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  return min(1.0, f2 - f1); }
void main() {
  vec2 p = q * scale; float v = 0.0;
  if (mode < 0.5) v = (sin((p.x + (warp > 0.0 ? fbm(p * 0.5, 2.0) * warp * 4.0 : 0.0) + T) * TAU) + 1.0) / 2.0;
  else if (mode < 1.5) { vec2 d = q - vec2(0.5 * uRes.x / uRes.y, 0.5); float r = length(d), a = atan(d.y, d.x) + (0.5 - r) * (2.0 + warp * 6.0) + T; v = (sin(a * detail + r * scale * TAU) + 1.0) / 2.0; }
  else if (mode < 2.5) v = fbm(p + vec2(T, -T * 0.6), detail);
  else if (mode < 3.5) v = voronoi(p, T);
  else if (mode < 4.5) { float a = fbm(p, detail), b = fbm(p + vec2(5.2, 1.3), detail); v = fbm(p + vec2(a * (1.0 + warp * 3.0) + T * 0.2, b * (1.0 + warp * 3.0)), detail); }
  else { for (int i = 1; i <= 3; i++) { float k = float(i); v += sin((p.x * k * 0.6 + p.y * 0.35 * k + T * (1.0 + k * 0.35)) * TAU) / k; } v = clamp((v / 1.9 + 1.0) / 2.0 + fbm(p * 2.0 + vec2(0.0, T), 2.0) * warp * 0.5, 0.0, 1.0); }
  o = put(vec3((v - 0.5) * con + 0.5));
}`,
    uniforms: (p, u) => { u.mode = p.mode; u.scale = p.scale; u.detail = Math.round(p.detail); u.warp = p.warp / 100; u.con = p.contrast / 100; return u },
  },

  wave: {
    label: 'wave',
    knobs: [{ key: 'shape', label: 'shape', def: 0, options: opt('sin', 'saw', 'pls', 'sqr', 'rnd') }, { key: 'freq', label: 'freq', def: 8, min: 1, max: 64 }, speed, { key: 'angle', label: 'angle', def: 0, max: 360 }, { key: 'pwm', label: 'pwm', def: 50, min: 5, max: 95 }, contrast],
    frag: HEAD + `uniform float shape, freq, angle, pwm, con;
void main() {
  float u = (vUv.x * cos(angle) + (1.0 - vUv.y) * (uRes.y / uRes.x) * sin(angle)) * freq + T, p = fract(u), v;
  if (shape < 0.5) v = sin(u * 6.2831853) * 0.5 + 0.5; else if (shape < 1.5) v = p; else if (shape < 2.5) v = p < pwm ? 1.0 : 0.0; else if (shape < 3.5) v = p < 0.5 ? 1.0 : 0.0; else v = hash(floor(vUv * uRes) + floor(T * 60.0) * 31.7);
  o = put(vec3((v - 0.5) * con + 0.5));
}`,
    uniforms: (p, u) => { u.shape = p.shape; u.freq = Math.max(1, p.freq); u.angle = (p.angle * Math.PI) / 180; u.pwm = p.pwm / 100; u.con = Math.max(0.01, p.contrast / 100); return u },
  },

  pattern: {
    label: 'pattern',
    knobs: [{ key: 'pattern', label: 'kind', def: 0, options: opt('stripes', 'dots', 'checker') }, { key: 'spacing', label: 'space', def: 20, min: 4, max: 200 }, { key: 'angle', label: 'angle', def: 0, max: 360 }, { key: 'duty', label: 'duty', def: 50, min: 5, max: 95 }, { ...speed, def: 0 }],
    // spacing is in pixels of a 540 high picture; the scroll is 30 of them a second at speed 1
    frag: HEAD + `uniform float pattern, spacing, angle, duty;
void main() {
  vec2 c = vec2(0.5 * uRes.x / uRes.y, 0.5), d = (q - c) * 540.0;
  vec2 p = vec2(d.x * cos(angle) + d.y * sin(angle), -d.x * sin(angle) + d.y * cos(angle)) - T * 30.0;
  float v;
  if (pattern < 0.5) v = step(fract(p.x / spacing), duty);
  else if (pattern < 1.5) v = step(length(fract(p / spacing) - 0.5) * spacing, spacing * duty * 0.5);
  else { vec2 g = floor(p / spacing), f = fract(p / spacing); v = mod(g.x + g.y, 2.0) < 0.5 && f.x < duty && f.y < duty ? 1.0 : 0.0; }
  o = put(vec3(v));
}`,
    uniforms: (p, u) => { u.pattern = p.pattern; u.spacing = Math.max(4, p.spacing); u.angle = (p.angle * Math.PI) / 180; u.duty = p.duty / 100; return u },
  },

  gradient: {
    label: 'gradient',
    knobs: [{ key: 'type', label: 'type', def: 0, options: opt('linear', 'radial', 'conic') }, { key: 'angle', label: 'angle', def: 0, max: 360 }, { ...speed, label: 'cycle', def: 0 }, { key: 'radius', label: 'radius', def: 70, min: 10, max: 150 }, { key: 'hue', label: 'hue', def: 300, max: 360 }],
    // three stops: black, the hue, white. The cycle moves the stops round, as Mirror's does
    frag: HEAD + `uniform float type, angle, radius, hue;
vec3 stops(float x) { x = fract(x); vec3 a = vec3(0.0), b = hsl(hue, 1.0, 0.5), c = vec3(1.0); return x < 0.5 ? mix(a, b, x * 2.0) : mix(b, c, (x - 0.5) * 2.0); }
void main() {
  vec2 d = vUv - 0.5; d.y = -d.y; float x;
  if (type < 0.5) x = (d.x * cos(angle) + d.y * (uRes.y / uRes.x) * sin(angle)) * 0.5 + 0.5;
  else if (type < 1.5) x = length(d * vec2(1.0, uRes.y / uRes.x)) / radius;
  else x = fract((atan(d.y * uRes.y / uRes.x, d.x) - angle) / 6.2831853 + 1.0);
  o = put(stops(clamp(x, 0.0, 0.9999) + T * 0.25));
}`,
    uniforms: (p, u) => { u.type = p.type; u.angle = (p.angle * Math.PI) / 180; u.radius = p.radius / 100; u.hue = p.hue; return u },
  },

  color: {
    label: 'color',
    knobs: [{ key: 'hue', label: 'hue', def: 0, max: 360 }, { key: 'sat', label: 'sat', def: 100 }, { key: 'light', label: 'light', def: 50 }, { ...speed, label: 'hue spd', def: 0 }, { key: 'amount', label: 'pulse', def: 0, max: 50 }, { key: 'rate', label: 'rate', def: 30 }],
    // one colour over the whole picture: the hue turns 120 degrees a second at speed 1, the lightness pulses
    frag: HEAD + `uniform float hue, sat, light, amount, rate;
void main() { o = put(hsl(mod(hue + T * 120.0, 360.0), sat, clamp(light + sin(uTime * rate * 6.2831853) * amount, 0.0, 1.0))); }`,
    uniforms: (p, u) => { u.hue = p.hue; u.sat = p.sat / 100; u.light = p.light / 100; u.amount = p.amount / 100; u.rate = p.rate / 30; return u },
  },

  particles: {
    label: 'particles',
    knobs: [{ key: 'count', label: 'count', def: 400, min: 10, max: 2000, step: 1 }, { key: 'size', label: 'size', def: 2, min: 1, max: 20 }, speed, { key: 'drift', label: 'drift', def: 30 }, { key: 'gravity', label: 'grav', def: 0, min: -100, max: 100, bipolar: true }, { key: 'trail', label: 'trail', def: 40, max: 98 }],
    canvas: true,
  },
}

export const GEN_ORDER = ['off', 'noise', 'field', 'wave', 'pattern', 'gradient', 'color', 'particles']
export const GEN_KNOBS = 7

// Particles: each one's place is a function of its number and the slot's time, so it never drifts and a held frame
// is exact. Drawn at 768 wide, as Mirror does: the dots are round and small, and the fill is the cost.
const seeded = (i, k) => { let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca77); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function drawParticles(s, p, T, dt, aspect) {
  const w = 768, h = Math.round(768 / aspect)
  if (!s.canvas) { s.canvas = document.createElement('canvas'); s.ctx = s.canvas.getContext('2d') }
  if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h }
  const ctx = s.ctx, n = Math.max(1, Math.min(2000, Math.round(p.count))), r = Math.max(0.5, p.size * (w / 512)), swirl = p.drift / 100, fall = p.gravity / 100
  // the trail fades by a rate per second
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(Math.min(0.98, p.trail / 100), dt * 60)})` // inks: canvas
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = '#fff' // inks: canvas
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const ph = seeded(i, 5) * Math.PI * 2
    const x = seeded(i, 1) + (seeded(i, 3) - 0.5) * 0.08 * T + Math.sin(T * 0.7 + ph) * swirl * 0.04
    const y = seeded(i, 2) + ((seeded(i, 4) - 0.5) * 0.08 + fall * 0.12) * T + Math.cos(T * 0.5 + ph) * swirl * 0.04
    const px = (((x % 1) + 1) % 1) * w, py = (((y % 1) + 1) % 1) * h
    ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, Math.PI * 2)
  }
  ctx.fill()
  return s.canvas
}
