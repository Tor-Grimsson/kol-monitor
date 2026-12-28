// check-raster.mjs — the raster side's acceptance lines (plan 23), read off the engine's own frames, not off a
// display's canvas, where scaling blends the edges. Needs a dev server: `pnpm dev`, then
// `node scripts/check-raster.mjs [url] [--only word]`. Every W1 to W3 acceptance line is a case here.
import fs from 'node:fs'
import { openBrowser } from './_browser.mjs'

const args = process.argv.slice(2)
const base = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 1000 })
let errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
page.on('console', (m) => { if ((m.type() === 'error' || /WebGL|GL_INVALID|\[raster\]/.test(m.text())) && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const cable = (from, to) => { const [a, ap] = from.split('.'), [b, bp] = to.split('.'); return { fromModuleId: a, fromPort: ap, toModuleId: b, toPort: bp } }
const mods = (...list) => [{ height: '3u', modules: list.map(([type, id, state]) => ({ type, id, state })) }]

/* load a patch on the rack with every module on; the loop is paused and stepped by the case */
async function load(rows, connections = [], { paused = true, where = 'rack', cold = false } = {}) {
  errors = []
  await page.goto(`${base}/${where}`, { waitUntil: 'networkidle0' })
  await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify(p)), { name: 'check', rows, connections })
  await page.goto(`${base}/${where}/preset/custom`, { waitUntil: 'networkidle0' })
  // cold: the loop is stopped before any module is on, so every run starts from the same state
  if (cold) { await wait(400); await page.evaluate(() => window.__loop.control.pause()); await page.keyboard.press('m'); await wait(500); return }
  await wait(400); await page.keyboard.press('m'); await wait(700)
  if (paused) await page.evaluate(() => window.__loop.control.pause())
}
const step = (n = 1, dt = 1 / 60) => page.evaluate((n, dt) => { for (let i = 0; i < n; i++) window.__loop.control.stepFrame(dt) }, n, dt)
const sum = (id, port = 'out', colours = false) => page.evaluate((id, port, colours) => window.__raster.summary(window.__raster.out(id, port), { colours }), id, port, colours)
const px = (id, x, y, port = 'out') => page.evaluate((id, port, x, y) => window.__raster.pixel(window.__raster.out(id, port), x, y), id, port, x, y)
/* make module `id` put out a test picture; `expr` is the body of `(t, n) => …` in the page, with `card` in reach */
const feed = (id, expr) => page.evaluate((id, expr) => window.__raster.source(id, new Function('card', `return (t, n) => ${expr}`)(window.__raster.card)), id, expr)
const glErr = () => page.evaluate(() => window.__raster.glError())

let bad = 0, ran = 0
const say = (ok, what, detail = '') => { ran++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BAD '} ${what}${detail === '' ? '' : '  ' + (typeof detail === 'string' ? detail : JSON.stringify(detail))}`) }
const cases = []
const test = (name, fn) => cases.push([name, fn])
const SRC = ['rasterize', 'src'] // a Rasterize whose out the case replaces with a test picture

// ── 3.1 Rasterize, 2.4 first light ──
test('rasterize first light', async () => {
  await load(mods(['lfo', 'lfo'], ['waveform', 'wave'], ['rasterize', 'rz'], ['fx', 'fx', { u0: 'threshold' }], ['output', 'out']),
    [cable('lfo.out', 'wave.frq'), cable('wave.out', 'rz.in'), cable('rz.out', 'fx.in'), cable('fx.out', 'out.a')])
  await step(2); const a = await sum('rz'); await step(6); const b = await sum('rz')
  say(a.lit > 0 && a.hash !== b.hash, '3.1 Rasterize: the out frame has lit pixels and changes between two frames', { lit: a.lit })
  const t = await sum('fx', 'out', true)
  say(t.colours === 2, '2.4 the Threshold frame holds exactly two colours', { colours: t.colours })
  say((await page.evaluate(() => window.__raster.stats().contexts)) === 1 && !errors.length, '2.4 one context, 0 errors', errors)
})

// ── 1.1 a loop, 1.2 one size ──
test('loop and size', async () => {
  await load(mods(SRC, ['fx', 'f1', { u0: 'chromatic' }], ['fx', 'f2', { u0: 'threshold' }], ['fx', 'f3', { u0: 'analog' }], ['mix', 'mx'], ['fx', 'f4', { u0: 'chromatic' }]),
    [cable('src.out', 'f1.in'), cable('f1.out', 'f2.in'), cable('f2.out', 'f3.in'), cable('f3.out', 'mx.a'), cable('mx.out', 'f4.in'), cable('f4.out', 'mx.b')])
  await feed('src', `card('corners')`); await step(8)
  const sizes = await page.evaluate(() => ['src', 'f1', 'f2', 'f3', 'mx', 'f4'].map((id) => { const f = window.__raster.out(id); return f ? `${f.w}x${f.h}` : 'none' }))
  say(new Set(sizes).size === 1 && sizes[0] !== 'none', '1.2 six raster modules, every out frame the same size', sizes[0])
  say((await glErr()) === 0 && !errors.length, '1.1 a module in a loop with its own out gives 0 WebGL errors', errors)
})

// ── 3.2 FX units ──
test('fx units', async () => {
  await load(mods(SRC, ['fx', 'fx', { u0: 'threshold' }]), [cable('src.out', 'fx.in')])
  await feed('src', `card('colours')`); await step(3)
  const src = await sum('src')
  say((await sum('fx', 'out', true)).colours === 2, '3.2 Threshold gives two colours')
  const unit = async (state, n = 3) => { await page.evaluate((s) => { const m = window.__loop.modulesRef.current.get('fx'); Object.assign(m.stateRef.current, s) }, state); await step(n); return sum('fx', 'out', true) }
  // every unit changes the picture, and at rest it is skipped: the out is the in
  for (const [u, moved, rest] of UNITS) {
    const on = await unit({ u0: u, ...moved }), off = rest ? await unit({ u0: u, ...rest }) : null
    say(on.hash !== src.hash && (!off || off.hash === src.hash), `3.2 ${u}: changes the picture${rest ? ', and at rest gives the in' : ''}`)
  }
  for (const [name, fn] of UNIT_CASES) say(await fn(unit, src), `3.2 ${name}`)
  say(!errors.length && (await glErr()) === 0, '3.2 0 errors over every unit', errors)
})
const K = (...v) => Object.fromEntries(v.map((x, i) => [`s0k${i}`, x]))
const UNITS = [
  ['chromatic', K(20, 5), K(0, 0)],
  ['edge', K(30, 0)],
  ['posterize', K(4)],
  ['mirror', K(0)],
  ['dither', K(2, 50, 0, 0)],
  ['ascii', K(8, 100, 0)],
  ['analog', K(40, 30, 0, 0, 50, 0, 0), K(0, 0, 0, 0, 0, 0, 0)],
  ['halftone', K(8, 100, 0, 0)],
  ['scanline', K(3, 60, 0, 20), K(3, 0, 0, 20)],
  ['refraction', K(30, 24, 30), K(0, 24, 30)],
]
const UNIT_CASES = [
  ['Mirror: the left half equals the right half flipped', async (unit) => { await unit({ u0: 'mirror', ...K(0) }); return (await page.evaluate(() => window.__raster.unmirrored(window.__raster.out('fx')))) === 0 }],
  ['Mirror on y: the top half equals the bottom half flipped', async (unit) => { await unit({ u0: 'mirror', ...K(1) }); return (await page.evaluate(() => window.__raster.unmirrored(window.__raster.out('fx'), true))) === 0 }],
  ['Posterize at 4 levels gives at most 64 colours', async (unit) => { const r = await unit({ u0: 'posterize', ...K(4) }); return r.colours <= 64 && r.colours > 4 }],
  ['Edge Detect gives two colours on a picture with hard edges', async (unit) => { await feed('src', `card('corners')`); const r = await unit({ u0: 'edge', ...K(30, 0) }); await feed('src', `card('colours')`); return r.colours === 2 }],
  ['Dither gives two colours, and eight at most in colour', async (unit) => (await unit({ u0: 'dither', ...K(2, 50, 0, 0) })).colours === 2 && (await unit({ u0: 'dither', ...K(2, 50, 0, 1) })).colours <= 8],
  ['Halftone gives two colours', async (unit) => (await unit({ u0: 'halftone', ...K(8, 100, 0, 0) })).colours === 2],
  ['ASCII draws glyphs: lit and dark pixels both', async (unit) => { const r = await unit({ u0: 'ascii', ...K(8, 100, 0) }); return r.lit > 2000 && r.lit < r.w * r.h * 0.9 }],
  ['Scanline darkens: the mean falls', async (unit, src) => (await unit({ u0: 'scanline', ...K(3, 60, 0, 20) })).mean < src.mean * 0.8],
  ['twenty-one units are built', async () => (await page.evaluate(async () => Object.keys((await import('/src/raster/units/fx.js')).FX_UNITS).length - 1)) === 21],
]

// ── plan 26: Pixel Sort, Mirror's halls ──
const fxState = (state) => page.evaluate((s) => Object.assign(window.__loop.modulesRef.current.get('fx').stateRef.current, s), state)
/* of the neighbouring pairs that are both in a run, the share standing in the wrong order (read both ways, the lower) */
const disorder = (id, thr, vertical) => page.evaluate((id, thr, vertical) => {
  const px = window.__raster.readFrame(window.__raster.out(id)), { w, h, data: d } = px
  const l = (i) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255
  let pairs = 0, up = 0, down = 0
  for (let y = 0; y < (vertical ? h - 1 : h); y++) for (let x = 0; x < (vertical ? w : w - 1); x++) {
    const a = l((y * w + x) * 4), b = l(((vertical ? y + 1 : y) * w + (vertical ? x : x + 1)) * 4)
    if (a < thr || b < thr) continue
    pairs++; if (a > b + 1e-4) down++; else if (b > a + 1e-4) up++
  }
  return pairs ? Math.min(up, down) / pairs : -1
}, id, thr, vertical)
test('pixelsort', async () => {
  const run = async (dir, fps, seconds) => {
    await load(mods(SRC, ['fx', 'fx', { u0: 'pixelsort', s0k0: 0, s0k1: dir, s0k2: 100, s0k3: 100 }]), [cable('src.out', 'fx.in')], { cold: true })
    await feed('src', `card('noise')`)
    await step(1, 1 / fps); const first = await disorder('src', 0, !!dir)
    await step(Math.round(seconds * fps) - 1, 1 / fps)
    return { first, after: await disorder('fx', 0, !!dir) }
  }
  for (const [dir, name] of [[0, 'rows'], [1, 'columns']]) {
    const r = await run(dir, 60, 3)
    say(r.first > 0.4 && r.after >= 0 && r.after < 0.02, `2.1 Pixel Sort, ${name}: over 40 percent of pairs in a run stand wrong at the first frame, under 2 percent after 3 seconds`, { first: +r.first.toFixed(3), after: +r.after.toFixed(4) })
  }
  const a = await run(0, 30, 1), b = await run(0, 60, 1)
  say(Math.abs(a.after - b.after) <= 0.03, '2.1 Pixel Sort: after 1 second the share is within 3 points at 30 and at 60 frames a second', { at30: +a.after.toFixed(3), at60: +b.after.toFixed(3) })
  say(!errors.length && (await glErr()) === 0, '2.1 Pixel Sort: 0 WebGL errors', errors)
})
/* frames kept on this side, so they outlive a page load: the exact hash, and every fourth pixel each way to count on */
const kept = {}
const keep = async (name, id = 'fx') => { kept[name] = await page.evaluate((id) => {
  const f = window.__raster.out(id), px = window.__raster.readFrame(f), d = px.data
  let text = ''
  for (let y = 0; y < px.h; y += 4) for (let x = 0; x < px.w; x += 4) { const i = (y * px.w + x) * 4; text += String.fromCharCode(d[i], d[i + 1], d[i + 2]) }
  return { hash: window.__raster.summary(f).hash, text }
}, id) }
const diff = (a, b) => { const x = kept[a], y = kept[b]; if (x.hash === y.hash) return 0; let n = 0; for (let i = 0; i < x.text.length; i += 3) if (x.text[i] !== y.text[i] || x.text[i + 1] !== y.text[i + 1] || x.text[i + 2] !== y.text[i + 2]) n++; return Math.max(1e-6, n / (x.text.length / 3)) }
test('displace', async () => {
  const at = async (state, fresh = true) => { if (fresh) { await load(mods(SRC, ['fx', 'fx', state]), [cable('src.out', 'fx.in')], { cold: true }); await feed('src', `card('noise')`); await step(2) } else { await fxState(state); await step(1) } }
  const D = (scale, seed = 3, speed = 0) => ({ u0: 'displace', s0k0: 10, s0k1: 2, s0k2: scale, s0k3: seed, s0k4: speed, s0k5: 0 })
  await at(D(0)); await keep('in', 'src'); await keep('rest')
  say((await diff('in', 'rest')) === 0, '3.1 Displace: scale at 0 gives the in back, 0 pixels differ')
  await at(D(40)); await keep('a')
  const moved = await diff('in', 'a')
  say(moved > 0.3, '3.1 Displace: scale at 40 changes over 30 percent of the noise card', { share: +moved.toFixed(3) })
  await at(D(40)); await keep('b')
  say((await diff('a', 'b')) === 0, '3.1 Displace: the same seed gives the same frame twice')
  await at(D(40, 4)); await keep('c')
  say((await diff('a', 'c')) > 0.1, '3.1 Displace: another seed gives another frame')
  await at(D(40, 3, 50)); await keep('t0'); await step(60); await keep('t1')
  say((await diff('t0', 't1')) > 0.1, '3.1 Displace: with speed above 0, two frames a second apart differ')
  say(!errors.length && (await glErr()) === 0, '3.1 Displace: 0 errors', errors)
})
test('copies', async () => {
  await load(mods(SRC, ['fx', 'fx', { u0: 'none' }]), [cable('src.out', 'fx.in')], { cold: true })
  await feed('src', `card('colours')`); await step(2); await keep('in', 'src')
  const shot = async (name, state, n = 2) => { await fxState(state); await step(n); await keep(name) }
  // every knob of every unit changes the picture: [unit, a setting, then one changed knob at a time]
  const UNITS2 = {
    slices: [K(30, 0, 0), K(60, 0, 0), K(30, 40, 0), K(30, 40, 1)],
    glitch: [K(20, 50, 0, 10, 0), K(40, 50, 0, 10, 0), K(20, 120, 0, 10, 0), K(20, 50, 30, 10, 0), K(20, 50, 30, 90, 0), K(20, 50, 0, 10, 1)],
    morph: [K(200, 0, 0, 0), K(300, 0, 0, 0), K(200, 20, 0, 0), K(200, 20, 2, 0), K(200, 20, 0, 1)],
    radial: [K(50, 50, 0, 0), K(150, 50, 0, 0), K(50, 80, 0, 0), K(50, 50, 20, 0), K(50, 50, 20, 1)],
    kaleido: [K(6, 150, 0, 0, 0, 0, 0), K(8, 150, 0, 0, 0, 0, 0), K(6, 250, 0, 0, 0, 0, 0), K(6, 150, 40, 0, 0, 0, 0), K(6, 150, 0, 40, 0, 0, 0), K(6, 150, 0, 0, 20, 0, 0), K(6, 150, 0, 0, 0, 20, 0), K(6, 150, 0, 0, 0, 20, 1)],
  }
  const REST = { slices: K(100, 0, 0), glitch: K(20, 0, 0, 10, 0), morph: K(100, 0, 0, 0), radial: K(0, 100, 0, 0) }
  for (const [u, [base, ...moved]] of Object.entries(UNITS2)) {
    // from a fresh module, so a unit's own clock starts at 0 each time
    const fresh = async (name, k) => { await load(mods(SRC, ['fx', 'fx', { u0: u, ...k }]), [cable('src.out', 'fx.in')], { cold: true }); await feed('src', `card('colours')`); await step(30); await keep(name) }
    await fresh('base', base); await fresh('again', base)
    const same = await diff('base', 'again'), changed = await diff('in', 'base')
    const knobs = []
    for (const k of moved) { await fresh('k', k); knobs.push(+(await diff('base', 'k')).toFixed(3)) }
    let rest = 0
    if (REST[u]) { await fresh('rest', REST[u]); rest = await diff('in', 'rest') }
    say(same === 0 && changed > 0.02 && knobs.every((x) => x > 0.005) && rest === 0, `3.2 ${u}: a repeatable frame, every knob changes the picture${REST[u] ? ', at rest it gives the in' : ''}`, { changed: +changed.toFixed(3), knobs, rest })
  }
  // kaleido: six wedges, each folded about its middle, is its own mirror left to right
  await load(mods(SRC, ['fx', 'fx', { u0: 'kaleido', ...K(6, 150, 0, 0, 0, 0, 0) }]), [cable('src.out', 'fx.in')], { cold: true })
  await feed('src', `card('colours')`); await step(2)
  const un = await page.evaluate(() => { const f = window.__raster.out('fx'); return window.__raster.unmirrored(f) / (f.w * f.h / 2) })
  say(un < 0.01, '3.2 kaleido at 6 segments, split off, no offset, speed 0: under 1 percent differs from its own left-right flip', { share: +un.toFixed(4) })
  // radial: after one full turn of its orbit it stands where it began
  await load(mods(SRC, ['fx', 'fx', { u0: 'radial', ...K(100, 50, 0, 0) }]), [cable('src.out', 'fx.in')], { cold: true })
  await feed('src', `card('colours')`); await step(2); await keep('r0')
  // speed 50 turns 6 radians a second: one turn is 2π / 6 seconds, stepped in 600 equal frames
  await fxState(K(100, 50, 50, 0)); await step(300, Math.PI * 2 / 6 / 600); await keep('rhalf'); await step(300, Math.PI * 2 / 6 / 600); await keep('r1')
  const half = await diff('r0', 'rhalf'), full = await diff('r0', 'r1')
  say(half > 0.2 && full < 0.01, '3.2 radial: half a turn away it differs, after one full turn it stands in the same place', { half: +half.toFixed(3), full: +full.toFixed(4) })
  say(!errors.length && (await glErr()) === 0, '3.2 Copies: 0 errors', errors)
})
test('breathe', async () => {
  const EASE = (t) => 0.5 - Math.cos(Math.PI * t) / 2, TIME = 5.5 - 0.8 * 5 // speed 80: one way in 1.5 seconds
  const run = async (fps) => {
    // harmonica: only the width grows, so a white bar's brightness is its width
    await load(mods(SRC, ['fx', 'fx', { u0: 'breathe', s0k0: 2, s0k1: 80, s0k2: 200, s0k3: 0, s0k4: 0 }]), [cable('src.out', 'fx.in')], { cold: true })
    await feed('src', `card('bar', 0.5)`); await step(1, 1 / fps)
    const base = (await sum('src')).mean, out = []
    let n = 1
    for (const at of [0.5, 1, 2, 2.5]) { const to = Math.round(at * fps); await step(to - n, 1 / fps); n = to; const ph = (at / TIME) % 2; out.push({ got: (await sum('fx')).mean / base, want: 1 + EASE(ph <= 1 ? ph : 2 - ph) }) }
    return out
  }
  for (const fps of [30, 60]) {
    const r = await run(fps)
    say(r.every((x) => Math.abs(x.got - x.want) / x.want <= 0.02), `3.3 Breathe: the picture's size follows the curve within 2 percent at four times, at ${fps} frames a second`, r.map((x) => `${x.got.toFixed(3)}/${x.want.toFixed(3)}`).join(' '))
  }
  await fxState({ s0k2: 100 }); await step(2); await keep('rest'); await keep('in', 'src')
  say((await diff('in', 'rest')) === 0, '3.3 Breathe: amount at 1 gives the in back')
  say(!errors.length && (await glErr()) === 0, '3.3 Breathe: 0 errors', errors)
})

// ── plan 28, 1.1: Smear ──
test('smear', async () => {
  // a bar that jumps a tenth of the picture five times a second and is held between: at two seconds the place it stood
  // until one second ago is read, the same moment at both rates
  const run = async (fps) => {
    await load(mods(SRC, ['fx', 'fx', { u0: 'smear', ...K(20, 100) }]), [cable('src.out', 'fx.in')], { cold: true })
    await feed('src', `card('bar', Math.floor(n * 5 / ${fps}) / 10)`)
    await step(2 * fps, 1 / fps)
    return (await px('fx', 0.404, 0.5))[0]
  }
  const a = await run(30), b = await run(60)
  say(a > 25 && a < 230 && Math.abs(a - b) / Math.max(a, b) <= 0.02, '1.1 Smear: the trail one second behind is as bright at 30 as at 60 frames a second, within 2 percent', { at30: a, at60: b })
  await fxState(K(20, 0)); await step(2, 1 / 60)
  say((await sum('fx')).hash === (await sum('src')).hash, '1.1 Smear: fade at 0 gives the in')
  say(!errors.length && (await glErr()) === 0, '1.1 Smear: 0 WebGL errors', errors)
})

// ── plan 28, 1.2: a patch saved with a Raster ──
const rasterPatch = (mode) => ({
  name: 'old', caseHp: 104, on: ['lfo', 'wave', 'pen1', 'ras', 'mon'],
  rows: [{ height: '3u', modules: [
    { type: 'lfo', id: 'lfo', offset: 0 }, { type: 'waveform', id: 'wave', offset: 6, state: { frequency: 30 } }, { type: 'pen', id: 'pen1', offset: 12 },
    { type: 'raster', id: 'ras', offset: 18, state: { mode, amt: 60, res: 50, fade: 70 } }, { type: 'monitor', id: 'mon', offset: 30 }] }],
  connections: [cable('wave.out', 'ras.in'), cable('pen1.out', 'ras.pen'), cable('lfo.out', 'ras.amt'), cable('wave.out', 'mon.a')],
})
/* what stands in the rack after the load: its types, the cables that land on a jack, the overlaps, the last screen */
const loadedPatch = (last) => page.evaluate((last) => {
  const reg = window.__loop.modulesRef.current, cables = window.__loop.connectionsRef.current, list = window.__rack.rows.flatMap((r) => r.modules)
  const on = (c) => c.fromPort in (reg.get(c.fromModuleId)?.outputs ?? {}) && c.toPort in (reg.get(c.toModuleId)?.inputs ?? {})
  const has = (from, to, port) => cables.some((c) => on(c) && c.fromModuleId === from && c.toModuleId === to && (!port || c.toPort === port))
  const canvas = document.querySelector(`[data-module-id="${last}"] [data-raster-screen]`)
  const d = canvas?.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data ?? []
  let lit = 0, overlaps = 0
  for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) lit++
  for (const row of window.__rack.rows) { const s = [...row.modules].sort((a, b) => a.offset - b.offset); for (let i = 1; i < s.length; i++) if (s[i].offset < s[i - 1].offset + s[i - 1].hp) overlaps++ }
  return { types: list.map((m) => m.type).join(' '), dead: cables.filter((c) => !on(c)).length, in: has('wave', 'ras', 'in'), pen: has('pen1', 'ras', 'pen'), amt: has('lfo', last), joined: has('ras', last, 'in'), overlaps, lit }
}, last)
const goodPatch = (r, type) => r.types === `lfo waveform pen rasterize ${type} monitor` && r.dead === 0 && r.in && r.pen && r.amt && r.joined && r.overlaps === 0 && r.lit > 0
test('old raster', async () => {
  const open = async (path, store, key, value) => {
    await page.goto(`${base}/rack`, { waitUntil: 'networkidle0' })
    await page.evaluate((store, key, value) => window[store].setItem(key, JSON.stringify(value)), store, key, value)
    errors = []
    await page.goto(`${base}${path}`, { waitUntil: 'networkidle0' }); await wait(1500)
  }
  for (const [mode, type] of [['fb', 'feedback'], ['smr', 'fx'], ['blr', 'color'], ['slit', 'fx'], ['dith', 'fx'], ['ascii', 'fx']]) {
    await open('/rack/preset/custom', 'sessionStorage', 'customPatch', rasterPatch(mode))
    const r = await loadedPatch(`ras_${type}`)
    say(goodPatch(r, type) && !errors.length && (await glErr()) === 0, `1.2 a patch with a Raster on ${mode} loads as Rasterize into ${type}: a picture, its three cables, no overlap, 0 errors`, { ...r, errors })
  }
  await open('/rack/patch/usr-oldraster', 'localStorage', 'monitor-library', [{ id: 'usr-oldraster', kind: 'patch', name: 'old', description: '', savedAt: 1, images: [], data: rasterPatch('smr') }])
  const r = await loadedPatch('ras_fx')
  await page.evaluate(() => localStorage.removeItem('monitor-library'))
  say(goodPatch(r, 'fx') && !errors.length, "1.2 a save with a Raster in the browser's own library loads the same way", { ...r, errors })
})

test('memory', async () => {
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__loop.modulesRef.current.get('fx').stateRef.current)))
  const press = async (label) => { await page.evaluate((label) => [...document.querySelectorAll('[data-module-id="fx"] [data-ctl="word"]')].find((b) => b.textContent.trim().toLowerCase() === label)?.click(), label); await wait(150) }
  const A = { u0: 'kaleido', s0k0: 8, s0k1: 220, s0k2: 30, s0k3: -20, s0k4: 10, s0k5: 5, s0k6: 1, u1: 'glitch', s1k0: 33, s1k1: 80, s1k2: 12, s1k3: 40, s1k4: 1, u2: 'posterize', s2k0: 6, u3: 'chromatic', s3k0: 14, s3k1: 9 }
  const same = (st, want) => Object.entries(want).every(([k, v]) => st[k] === v)
  await load(mods(SRC, ['fx', 'fx', { ...A, slot: 5 }]), [cable('src.out', 'fx.in')], { paused: false })
  const before = await state()
  await press('3')
  say(JSON.stringify(await state()) === JSON.stringify(before), '3.4 Memory: an empty slot does nothing')
  await press('store'); await press('3')
  const stored = await state()
  // every knob changed, through the face's own steppers and knobs: here by loading another memory over it
  const B = Object.fromEntries(Object.keys(A).map((k) => [k, k.startsWith('u') ? 'none' : 1]))
  await load(mods(SRC, ['fx', 'fx', { ...B, slot: 5, mem: stored.mem }]), [cable('src.out', 'fx.in')], { paused: false })
  const changed = await state()
  await press('3')
  const loaded = await state()
  say(!!stored.mem?.[2] && same(changed, B) && same(loaded, A), '3.4 Memory: store, change every knob, load: every value is the stored one', { stored: !!stored.mem?.[2], changed: same(changed, B), loaded: same(loaded, A) })
  say(Array.isArray(loaded.mem) && loaded.mem.length === 9 && loaded.mem.filter(Boolean).length === 1 && same(loaded.mem[2], A), '3.4 Memory: the nine slots survive a save and a reload of the patch', { filled: loaded.mem?.filter(Boolean).length })
  say(!errors.length, '3.4 Memory: 0 errors', errors)
})

// ── plan 26, 4.1: Relief (the module `ruttEtra`) takes a picture, and a math signal as before ──
const RELIEF_RUN = new URL('./check-raster.relief.json', import.meta.url)
test('relief', async () => {
  const pts = (id = 'r') => page.evaluate((id) => { const o = window.__loop.outputsRef.current.get(id)?.out; return o?.type === 'points' ? o.value.map((p) => [+p.x.toFixed(5), +p.y.toFixed(5)]) : null }, id)
  // a math signal: the same points as the run saved before plan 26 touched the module (`--save-relief` writes it)
  await load(mods(['waveform', 'wave', { frequency: 30 }], ['ruttEtra', 'r', { amt: 80, res: 40, gain: 60 }]), [cable('wave.out', 'r.in')], { cold: true })
  await step(30)
  const math = await pts()
  if (args.includes('--save-relief')) { fs.writeFileSync(RELIEF_RUN, JSON.stringify(math)); console.log('saved', math?.length, 'points') }
  const was = JSON.parse(fs.readFileSync(RELIEF_RUN, 'utf8'))
  const off = math && was && math.length === was.length ? math.filter((p, i) => Math.abs(p[0] - was[i][0]) > 1e-4 || Math.abs(p[1] - was[i][1]) > 1e-4).length : -1
  say(off === 0, '4.1 Relief: a math signal on `in` gives the points it gave before plan 26', { points: math?.length, differ: off })
  // a picture: the heights follow it, so two engines give two reliefs
  const relief = async (engine) => { await load(mods(['rastergen', 'g', { e0: engine }], ['ruttEtra', 'r', { amt: 80, res: 40, gain: 60 }]), [cable('g.out', 'r.in')], { cold: true }); await step(10); return pts() }
  const a = await relief('field'), b = await relief('pattern')
  // a point is lifted when it stands off its own scan line (64 points a line, the lines spread from 0.08 to 0.92)
  const lines = a ? a.length / 64 : 0
  const flat = a ? a.filter((p, i) => Math.abs(p[1] - (0.08 + (Math.floor(i / 64) / (lines - 1)) * 0.84)) > 1e-3).length : 0
  const apart = a && b && a.length === b.length ? a.filter((p, i) => Math.abs(p[1] - b[i][1]) > 1e-3).length / a.length : -1
  say(!!a && !!b && flat > 0 && apart > 0.2, '4.1 Relief: a Generator on `in` gives points whose heights follow the picture; two engines are over 20 percent apart', { points: a?.length ?? 0, lifted: flat, apart: +apart.toFixed(3) })
  say(!errors.length && (await glErr()) === 0, '4.1 Relief: 0 errors', errors)
})

test('fx bypass', async () => {
  await load(mods(SRC, ['fx', 'fx', { u0: 'threshold' }]), [cable('src.out', 'fx.in')], { paused: false })
  await feed('src', `card('colours')`)
  await page.evaluate(() => document.querySelector('[data-module-id="fx"] div[style*="cv-attenuate"]')?.click()); await wait(300)
  await page.evaluate(() => window.__loop.control.pause()); await step(2)
  const a = await sum('src'), b = await page.evaluate(() => window.__raster.summary(window.__loop.outputsRef.current.get('fx')?.out?.value))
  say(!!b && a.hash === b.hash, '3.2 bypass on gives the in hash')
})

// ── 2.3 history, 3.2 Slitscan ──
test('slitscan', async () => {
  await load(mods(SRC, ['fx', 'fx', { u0: 'slitscan', s0k0: 100, s0k1: 8, s0k2: 0 }]), [cable('src.out', 'fx.in')])
  // the picture gets one level brighter every frame, so a pixel's level says how old it is
  await feed('src', `card('grey', Math.min(255, n * 2))`)
  await step(90, 1 / 60)
  const top = await px('fx', 0.5, 0.03), bottom = await px('fx', 0.5, 0.97), now = await px('src', 0.5, 0.5)
  say(top[0] > bottom[0] + 20, '2.4 Slitscan: the last band shows an older frame than the first', { first: top[0], last: bottom[0], now: now[0] })
  // depth 100 is the ring's reach, one second: the last band is 60 frames, 120 levels, behind
  say(Math.abs((now[0] - bottom[0]) - 120) <= 10, '3.2 Slitscan: the last band shows the picture from `depth` seconds ago', { behind: now[0] - bottom[0] })
  say(!errors.length && (await glErr()) === 0, '2.3 0 WebGL errors', errors)
})

// ── 3.5 Mix ──
test('mix', async () => {
  await load(mods(SRC, ['rasterize', 'src2'], ['mix', 'mx']), [cable('src.out', 'mx.a')])
  await feed('src', `card('colours')`); await step(3)
  const a = await sum('src'), m = await sum('mx')
  say(a.hash === m.hash, '3.5 Mix: one in at level 100 and three empty, out equals that in')
  await load(mods(SRC, ['rasterize', 'src2'], ['mix', 'mx', { bb: 1 }]), [cable('src.out', 'mx.a'), cable('src2.out', 'mx.b')])
  await feed('src', `card('colours')`); await feed('src2', `card('white')`); await step(3)
  const a2 = await sum('src'), m2 = await sum('mx')
  say(a2.hash === m2.hash, '3.5 Mix: on multiply, white over any pixel gives that pixel')
})

// ── 1.3 displays ──
test('displays', async () => {
  await load(mods(SRC, ['output', 'out'], ['monitor', 'mon'], ['recorder', 'rec', { aspect: '16:9' }], ['console', 'con']),
    [cable('src.out', 'out.a'), cable('src.out', 'mon.a'), cable('src.out', 'rec.a'), cable('src.out', 'con.a')], { paused: false })
  await feed('src', `card('corners')`); await wait(600)
  const corners = (id) => page.evaluate((id) => {
    const c = document.querySelector(`[data-module-id="${id}"] canvas`); if (!c?.width) return null
    const ctx = c.getContext('2d'), at = (x, y) => [...ctx.getImageData(Math.round(x * (c.width - 1)), Math.round(y * (c.height - 1)), 1, 1).data].slice(0, 3)
    const name = ([r, g, b]) => (r > 150 && g < 90 && b < 90 ? 'red' : g > 150 && r < 90 && b < 90 ? 'green' : b > 150 && r < 90 && g < 90 ? 'blue' : r > 150 && g > 150 && b < 90 ? 'yellow' : `${r},${g},${b}`)
    // a display covers its box, so the corners sit a little way in; the Recorder's crop is narrower still
    const inX = id === 'rec' ? 0.3 : 0.12, inY = id === 'rec' ? 0.42 : 0.12
    return [name(at(inX, inY)), name(at(1 - inX, inY)), name(at(inX, 1 - inY)), name(at(1 - inX, 1 - inY))].join(' ')
  }, id)
  for (const id of ['out', 'mon', 'rec']) { const c = await corners(id); say(c === 'red green blue yellow', `1.3 ${id}: the four colours in the right corners`, c) }
  // Console: level 50 halves the brightness
  const bright = () => page.evaluate(() => { const c = document.querySelector('[data-module-id="con"] canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) })
  await feed('src', `card('white')`); await wait(400); const full = await bright()
  await load(mods(SRC, ['console', 'con', { lvlA: 50 }]), [cable('src.out', 'con.a')], { paused: false })
  await feed('src', `card('white')`); await wait(500); const half = await bright()
  say(Math.abs(half / full - 0.5) <= 0.02, '1.3 Console at level 50 halves the brightness, within 2 percent', { full: Math.round(full), half: Math.round(half) })
})

// ── 1.4 cables and saves ──
test('gate', async () => {
  await load(mods(SRC, ['delay', 'dly'], ['monitor', 'mon']), [cable('src.out', 'dly.in'), cable('dly.out', 'mon.a')])
  await feed('src', `card('corners')`); await step(5)
  const out = await page.evaluate(() => { const o = window.__loop.outputsRef.current.get('dly'); return o ? Object.values(o).filter(Boolean).map((s) => s.type) : [] })
  say(!out.includes('raster') && !errors.length, '1.4 a raster cabled into Delay gives no picture out and 0 errors', { out, errors })
})

// ── 2.1 the context ──
test('context', async () => {
  const fx = (i) => ['fx', `f${i}`, { u0: 'chromatic' }]
  await load(mods(SRC, fx(1), fx(2), fx(3), fx(4), fx(5), fx(6), ['mix', 'mx'], ['output', 'out']),
    [cable('src.out', 'f1.in'), ...[1, 2, 3, 4, 5].map((i) => cable(`f${i}.out`, `f${i + 1}.in`)), cable('f6.out', 'mx.a'), cable('mx.out', 'out.a')], { paused: false })
  await feed('src', `card('corners')`); await wait(500)
  say((await page.evaluate(() => window.__raster.stats().contexts)) === 1, '2.1 eight raster modules create 1 WebGL2 context')
  const lit = () => page.evaluate(() => { const c = document.querySelector('[data-module-id="out"] canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n })
  const before = await lit()
  await page.evaluate(() => { window.__lose = window.__raster.context().getExtension('WEBGL_lose_context'); window.__lose.loseContext() }); await wait(400)
  const during = await page.evaluate(() => window.__raster.stats().lost)
  await page.evaluate(() => { window.__frames = 0; const count = () => { window.__frames++; requestAnimationFrame(count) }; requestAnimationFrame(count); window.__lose.restoreContext() })
  let frames = -1
  for (let i = 0; i < 40 && frames < 0; i++) { await wait(50); if ((await lit()) > before * 0.5) frames = await page.evaluate(() => window.__frames) }
  say(before > 0 && during && frames >= 0 && frames <= 60, '2.1 after a forced context loss the Output shows a picture again within 60 frames', { frames })
})

// ── 2.2 one clock ──
test('clock', async () => {
  const run = async () => {
    await load(mods(['lfo', 'lfo'], ['waveform', 'wave'], ['rasterize', 'rz'], ['fx', 'fx', { u0: 'slitscan', s0k0: 70, s0k3: 40, s0k4: 50, u1: 'analog', s1k2: 60, s1k3: 50, s1k6: 40 }]),
      [cable('lfo.out', 'wave.frq'), cable('wave.out', 'rz.in'), cable('rz.out', 'fx.in')], { cold: true })
    await step(60, 1 / 60)
    return (await sum('fx')).hash
  }
  const a = await run(), b = await run()
  say(a === b, '2.2 a patch stepped offline for 60 frames at 1/60 twice gives the same final hash', { a, b })
})

// ── 3.3 Tape, 2.2 delays in seconds, 2.3 the ring ──
const TAPE = { time: 100, speed: 100, repeats: 0, dry: 0, wet: 100, h1: 100, h2: 100, h3: 100, h4: 100 }
const headCables = [cable('src.out', 'tp.in'), ...[1, 2, 3, 4].map((k) => cable(`tp.h${k}`, `mx.${'abcd'[k - 1]}`))]
test('tape', async () => {
  await load(mods(SRC, ['tape', 'tp', TAPE], ['mix', 'mx']), headCables, { cold: true })
  await feed('src', `card('grey', Math.min(255, n))`)
  await step(200, 1 / 60)
  const now = (await px('src', 0.5, 0.5))[0], heads = []
  for (const k of [1, 2, 3, 4]) heads.push((await px('tp', 0.5, 0.5, `h${k}`))[0])
  say(Math.abs((now - heads[3]) - 60) <= 3, '3.3 Tape: with time at one second, h4 shows the picture from one second ago', { now, heads })
  say(new Set(heads).size === 4 && heads[0] > heads[1] && heads[1] > heads[2] && heads[2] > heads[3], '3.3 Tape: h1 to h4 hold four different frames')
  // HOLD: the tape stops and its picture keeps going out
  await page.evaluate(() => { window.__loop.modulesRef.current.get('tp').stateRef.current.hold = true }); await step(2)
  const a = (await sum('tp')).hash; await step(30); const b = (await sum('tp')).hash
  say(a === b && (await sum('tp')).lit > 0, '3.3 Tape: with HOLD on and dry at 0 the out hash is the same over 30 frames')
  say(!errors.length && (await glErr()) === 0, '3.3 Tape: 0 errors', errors)
})

test('tape flash', async () => {
  // a flash a fifteenth of a second long, through the fourth head alone at one second: when does it come back
  for (const fps of [30, 60]) {
    await load(mods(SRC, ['tape', 'tp', { ...TAPE, h1: 0, h2: 0, h3: 0 }]), [cable('src.out', 'tp.in')], { cold: true })
    const len = fps / 15, at = 20
    await feed('src', `card(n >= ${at} && n < ${at + len} ? 'white' : 'grey', 0)`)
    const seen = []
    for (let n = 0; n < at + fps + len + 12; n++) { await step(1, 1 / fps); seen.push((await px('tp', 0.5, 0.5))[0]) }
    let top = 0, weight = 0
    seen.forEach((v, n) => { if (n > at + len + 2) { top += v * n; weight += v } })
    const back = weight ? top / weight : -1, sent = at + (len - 1) / 2
    say(weight > 0 && Math.abs((back - sent) - fps) <= 1, `2.2 a flash through Tape at one second comes back after one second, within one frame, at ${fps} frames a second`, { frames: +(back - sent).toFixed(2) })
  }
})

test('tape memory', async () => {
  await load(mods(SRC, ['tape', 'tp', { ...TAPE, time: 200, speed: 25, hm4: 3 }]), [cable('src.out', 'tp.in'), cable('tp.h4', 'tp2.in')].slice(0, 1), { cold: true })
  await feed('src', `card('grey', Math.min(255, n))`)
  await step(200, 1 / 60)
  const now = (await px('src', 0.5, 0.5))[0]
  await page.evaluate(() => { const s = window.__loop.modulesRef.current.get('tp').stateRef.current; s.h1 = 0; s.h2 = 0; s.h3 = 0 }); await step(1)
  const old = (await px('tp', 0.5, 0.5))[0]
  say(!errors.length && (await glErr()) === 0 && Math.abs((now + 1 - old) - 120) <= 4, '2.3 Tape at two seconds, quarter speed and skip: 0 WebGL errors and the picture from two seconds ago', { behind: now + 1 - old, errors })
  // added and removed 20 times
  await load(mods(SRC), [], { paused: false })
  const count = () => page.evaluate(() => window.__raster.stats())
  const before = await count()
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.__rack.addModule('tape', window.__rack.rows[0].id)); await wait(120)
    await page.keyboard.press('m'); await wait(60); await page.keyboard.press('m'); await wait(120)
    await page.evaluate(() => { const m = window.__rack.rows[0].modules.find((x) => x.type === 'tape'); if (m) window.__rack.deleteModule(m.id) }); await wait(80)
  }
  const after = await count()
  say(after.textures === before.textures && after.ringBytes === before.ringBytes, '2.3 a Tape added and removed 20 times leaves the texture count where it started', { before: before.textures, after: after.textures, ringBytes: after.ringBytes })
  // nine Tapes: the ninth is past the budget
  const nine = Array.from({ length: 9 }, (_, i) => ['tape', `t${i}`, TAPE])
  await load([{ height: '3u', modules: [{ type: 'rasterize', id: 'src' }, ...nine.slice(0, 4).map(([type, id, state]) => ({ type, id, state }))] }, { height: '3u', modules: nine.slice(4).map(([type, id, state]) => ({ type, id, state })) }], nine.map(([, id]) => cable('src.out', `${id}.in`)), { paused: false })
  await feed('src', `card('bar', (t * 0.7) % 1)`); await wait(1200)
  const notes = await page.evaluate(() => [...document.querySelectorAll('[data-raster-face]')].filter((f) => /out of video memory/i.test(f.textContent)).length)
  const hashes = async () => page.evaluate(() => Array.from({ length: 9 }, (_, i) => { const f = window.__raster.out(`t${i}`); return f ? window.__raster.summary(f).hash : 0 }))
  const h1 = await hashes(); await wait(300); const h2 = await hashes()
  const moving = h1.filter((h, i) => h && h !== h2[i]).length
  say(notes === 1 && moving === 8, '2.3 a ninth Tape shows the memory line and the first eight still change every frame', { notes, moving })
})

// ── 3.4 Feedback, 3.8 Color, 3.7 Generator, 3.6 Input ──
test('feedback', async () => {
  // a bar that moves, over black: how much of the picture is lit a second after it has passed
  const trail = async (fps) => {
    await load(mods(SRC, ['feedback', 'fb', { decay: 1, mix: 100 }]), [cable('src.out', 'fb.in')], { cold: true })
    await feed('src', `card('bar', Math.min(0.9, t * 0.9))`)
    await step(fps, 1 / fps)
    return (await sum('fb')).mean
  }
  const a = await trail(30), b = await trail(60)
  say(a > 25 && Math.abs(a - b) / Math.max(a, b) < 0.05, '3.4 Feedback: a moving bar leaves the same trail at 30 and 60 frames a second, within 5 percent', { at30: +a.toFixed(3), at60: +b.toFixed(3) })
  await page.evaluate(() => { window.__loop.modulesRef.current.get('fb').stateRef.current.decay = 100 }); await step(2, 1 / 60)
  const dry = await sum('src'), wet = await sum('fb')
  say(dry.hash === wet.hash, '3.4 Feedback: decay at 100 gives the in')
  await page.evaluate(() => { const st = window.__loop.modulesRef.current.get('fb').stateRef.current; st.decay = 1; st.freeze = true }); await step(2, 1 / 60)
  await feed('src', `card('bar', (n % 30) / 30)`)
  const f1 = (await sum('fb')).hash; await step(30, 1 / 60); const f2 = (await sum('fb')).hash
  say(f1 === f2, '3.4 Feedback: freeze on and the input changed, the out hash is the same over 30 frames')
  say(!errors.length && (await glErr()) === 0, '3.4 Feedback: 0 errors', errors)
})

test('color', async () => {
  const run = async (state) => { await load(mods(SRC, ['color', 'col', state]), [cable('src.out', 'col.in')]); await feed('src', `card('corners')`); await step(4); return { src: await sum('src'), out: await sum('col'), tl: await px('col', 0.25, 0.25) } }
  let r = await run({})
  say(r.src.hash === r.out.hash, '3.8 Color: every knob at rest gives the in')
  r = await run({ hue: 120 })
  say(r.tl[1] > 200 && r.tl[0] < 60, '3.8 Color: hue at 120 turns red to green', r.tl)
  r = await run({ sat: 0 })
  say(Math.abs(r.tl[0] - r.tl[1]) < 3 && Math.abs(r.tl[1] - r.tl[2]) < 3, '3.8 Color: sat at 0 gives grey', r.tl)
  r = await run({ inv: 100 })
  say(r.tl[0] < 5 && r.tl[1] > 250 && r.tl[2] > 250, '3.8 Color: invert turns red to cyan', r.tl)
  r = await run({ rot: 180 })
  say(r.tl[0] > 250 && r.tl[1] > 250 && r.tl[2] < 5, '3.8 Color: rotate by 180 puts yellow top left', r.tl)
  r = await run({ blur: 100 })
  say(r.out.hash !== r.src.hash && r.out.colours !== 4, '3.8 Color: blur changes the picture')
  say(!errors.length && (await glErr()) === 0, '3.8 Color: 0 errors', errors)
})

test('generator', async () => {
  const engines = ['noise', 'field', 'wave', 'pattern', 'gradient', 'color', 'particles']
  for (const e of engines) {
    await load(mods(['rastergen', 'gen', { e0: e, e1: 'off' }]), [], { cold: true })
    await step(6, 1 / 60); const a = await sum('gen')
    await step(30, 1 / 60); const b = await sum('gen')
    const moves = e === 'pattern' || e === 'gradient' || e === 'color' ? true : a.hash !== b.hash
    say(a.lit > 0 && moves && (await glErr()) === 0, `3.7 Generator ${e}: a picture${e === 'pattern' || e === 'gradient' || e === 'color' ? '' : ' that moves'}, 0 WebGL errors`, { lit: a.lit })
  }
  await load(mods(['rastergen', 'gen', { e0: 'field', e1: 'wave', e2: 'noise', e3: 'pattern' }], ['mix', 'mx']), [1, 2, 3, 4].map((k) => cable(`gen.o${k}`, `mx.${'abcd'[k - 1]}`)), { cold: true })
  await step(6, 1 / 60)
  const each = []
  for (const k of [1, 2, 3, 4]) each.push((await sum('gen', `o${k}`)).hash)
  say(new Set(each).size === 4, '3.7 Generator: o1 to o4 are four different pictures')
  // the same patch stepped twice gives the same picture
  const twice = []
  for (let i = 0; i < 2; i++) { await load(mods(['rastergen', 'gen', { e0: 'noise', e1: 'particles', e2: 'field' }]), [], { cold: true }); await step(40, 1 / 60); twice.push((await sum('gen')).hash) }
  say(twice[0] === twice[1], '3.7 Generator: 40 frames stepped twice give the same hash')
  say(!errors.length, '3.7 Generator: 0 errors', errors)
})

test('input', async () => {
  const pick = (kind) => page.evaluate(async (kind) => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180
    const ctx = c.getContext('2d')
    const paint = () => [['#f00', 0, 0], ['#0f0', 1, 0], ['#00f', 0, 1], ['#ff0', 1, 1]].forEach(([col, x, y]) => { ctx.fillStyle = col; ctx.fillRect(x * 160, y * 90, 160, 90) })
    paint()
    let file
    if (kind === 'image') file = new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'corners.png', { type: 'image/png' })
    else if (kind === 'svg') file = new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="8" height="4.5" fill="#f00"/><rect x="8" width="8" height="4.5" fill="#0f0"/><rect y="4.5" width="8" height="4.5" fill="#00f"/><rect x="8" y="4.5" width="8" height="4.5" fill="#ff0"/></svg>'], 'corners.svg', { type: 'image/svg+xml' })
    else {
      const rec = new MediaRecorder(c.captureStream(30), { mimeType: 'video/webm' }), parts = []
      rec.ondataavailable = (e) => parts.push(e.data)
      const done = new Promise((r) => { rec.onstop = r })
      rec.start()
      const timer = setInterval(paint, 33)
      await new Promise((r) => setTimeout(r, 900))
      clearInterval(timer); rec.stop(); await done
      file = new File(parts, 'corners.webm', { type: 'video/webm' })
    }
    const input = document.querySelector('input[data-raster-file="inp"]'), dt = new DataTransfer()
    dt.items.add(file); input.files = dt.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, kind)
  const name = ([r, g, b]) => (r > 150 && g > 150 && b < 110 ? 'yellow' : r > 150 && g < 110 ? 'red' : g > 150 && r < 110 ? 'green' : b > 150 && r < 110 ? 'blue' : `?${r},${g},${b}`)
  for (const kind of ['image', 'svg', 'video']) {
    await load(mods(['input', 'inp']), [], { paused: false })
    await pick(kind); await wait(kind === 'video' ? 1200 : 500)
    const got = []
    for (const [x, y] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) got.push(name(await px('inp', x, y)))
    say(got.join(' ') === 'red green blue yellow', `3.6 Input, ${kind}: the four colours in the right corners`, got.join(' '))
  }
  const saved = await page.evaluate(() => JSON.stringify(window.__loop.modulesRef.current.get('inp').stateRef.current))
  say(/corners\.webm/.test(saved) && !/blob:|data:/.test(saved), '3.6 Input: the patch holds the name and the kind, not the file', saved)
  await load(mods(['input', 'inp', { kind: 'file', name: 'corners.webm' }]), [], { paused: false }); await wait(300)
  const line = await page.evaluate(() => document.querySelector('[data-raster-face]')?.textContent ?? '')
  say(/no file: corners\.webm/i.test(line) && !(await page.evaluate(() => window.__raster.out('inp'))), '3.6 Input: a reloaded patch shows the module empty with the file\'s name')
  say(!errors.length && (await glErr()) === 0, '3.6 Input: 0 errors', errors)
})

// ── 3.9 the math side drives the raster side, 3.10 Slit-Echo ──
test('cv', async () => {
  await load(mods(SRC, ['lfo', 'lfo', { rate: 60, depth: 100 }], ['fx', 'fx', { u0: 'chromatic', ...K(10, 0), m1t: 's0k0', m1d: 100 }]), [cable('src.out', 'fx.in'), cable('lfo.out', 'fx.m1')], { cold: true })
  await feed('src', `card('corners')`)
  const seen = new Set()
  for (let i = 0; i < 12; i++) { await step(3, 1 / 60); seen.add((await sum('fx')).hash) }
  say(seen.size > 3, '3.9 an LFO on m1 of FX, pointed at a knob: the out hash changes between frames with a still picture going in', { hashes: seen.size })
  await load(mods(SRC, ['lfo', 'lfo', { rate: 60, depth: 100 }], ['color', 'col']), [cable('src.out', 'col.in'), cable('lfo.out', 'col.hue')], { cold: true })
  await feed('src', `card('corners')`)
  const hues = new Set()
  for (let i = 0; i < 12; i++) { await step(3, 1 / 60); hues.add((await sum('col')).hash) }
  say(hues.size > 3, '3.9 an LFO on the hue input of Color changes the picture', { hashes: hues.size })
  say(!errors.length, '3.9 0 errors', errors)
})

test('moved', async () => {
  await load(mods(SRC, ['slitEcho', 'se', { slit: 40, echo: 40 }], ['output', 'out']), [cable('src.out', 'se.in'), cable('se.out', 'out.a')], { paused: false })
  await feed('src', `card('bar', (t * 0.5) % 1)`); await wait(800)
  const a = await sum('se'); await wait(200); const b = await sum('se')
  say(a.lit > 0 && a.hash !== b.hash, '3.10 Slit-Echo takes a picture in and gives a moving picture on its out')
  const cats = await page.evaluate(async () => { const m = (await import('/src/modules/registry.js')).MODULE_DEFS; return [m.slitEcho.category, 'raster' in m] })
  say(cats.join() === 'raster,false', '3.10 Slit-Echo is in the raster group, and the module list has no Raster', cats.join())
  say(!errors.length && (await glErr()) === 0, '3.10 0 errors', errors)
})

// ── 4.3 the Stage holds both kinds ──
test('stage', async () => {
  errors = []
  const stage = { label: 'Raster', trails: 0, dockScale: 1, tap: { module: 'fx1', port: 'out' }, cv: [],
    rows: mods(['lfo', 'lfo1', { rate: 30, depth: 80 }], ['waveform', 'wav1'], ['rasterize', 'ras1'], ['fx', 'fx1', { u0: 'chromatic', ...K(30, 10) }], ['output', 'out1']),
    connections: [cable('lfo1.out', 'wav1.freq'), cable('wav1.out', 'ras1.in'), cable('ras1.out', 'fx1.in'), cable('fx1.out', 'out1.a')] }
  await page.goto(`${base}/stage`, { waitUntil: 'networkidle0' })
  await page.evaluate((stage) => localStorage.setItem('monitor-library', JSON.stringify([{ id: 'usr-rastercheck', kind: 'stage', name: 'Raster', description: '', savedAt: 1, images: [], data: stage }])), stage)
  await page.goto(`${base}/stage/usr-rastercheck`, { waitUntil: 'networkidle0' })
  await wait(600); await page.keyboard.press('m'); await wait(1200)
  const lit = await page.evaluate(() => {
    const read = (canvas) => { if (!canvas || !canvas.width) return -1; const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n }
    return { output: read(document.querySelector('[data-module-id="out1"] canvas')), screen: read(document.querySelector('[data-stage-screen] canvas')) }
  })
  await page.evaluate(() => localStorage.removeItem('monitor-library'))
  say(lit.output > 0 && lit.screen > 0, '4.3 LFO, Waveform, Rasterize, FX and Output play on /stage and the Output is not black', lit)
  say(!errors.length, '4.3 0 errors', errors)
})

test('save', async () => {
  const rows = mods(SRC, ['fx', 'fx', { u0: 'slitscan', s0k0: 40, u1: 'analog', m1t: 's0k0', m1d: 30 }], ['mix', 'mx', { lb: 60, bb: 2 }], ['output', 'out'])
  const conns = [cable('src.out', 'fx.in'), cable('fx.out', 'mx.a'), cable('mx.out', 'out.a')]
  const snap = () => page.evaluate(async () => { const { snapshotPatch } = await import('/src/hooks/usePatchFile.js'); return JSON.stringify(snapshotPatch(window.__rack, window.__loop.connectionsRef.current, window.__loop.modulesRef, 'check')) })
  await load(rows, conns); await step(5)
  const one = await snap(), p = JSON.parse(one)
  await load(p.rows, p.connections); await step(5)
  const two = await snap()
  say(one === two && !/"(tex|fbo|gen)"/.test(one), '1.4 a raster patch saved, reloaded and saved again gives two identical files, with no frame in them', { bytes: one.length })
})

for (const [name, fn] of cases) {
  if (only && !name.includes(only)) continue
  console.log(`— ${name}`)
  try { await fn() } catch (e) { bad++; console.log(`BAD  ${name} threw: ${String(e.message).slice(0, 300)}`) }
}
await browser.close()
console.log(`check-raster: ${ran} lines, ${bad} bad`)
process.exit(bad ? 1 : 0)
