// raster-fps.mjs — the frame rate of a raster patch, in headless Chrome on the real graphics card (plan 23, 2.4 and
// 5.2; headless on his word 2026-12-27). `capture-perf.js` profiles the CPU and reports no frame rate. Counts frames
// for ten seconds and prints the average, the slowest twentieth, and the graphics card's name so a software renderer
// is caught.
// `node scripts/raster-fps.mjs [url] <case> [--size 960x540] [--seconds 10]`; a case is `threshold8`, `slitscan4`, `pixelsort`, `relief`, or `preset:<name>`.
import puppeteer from 'puppeteer-core'

const args = process.argv.slice(2)
const base = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const which = args.find((a) => !/^https?:|^--/.test(a) && args[args.indexOf(a) - 1] !== '--size' && args[args.indexOf(a) - 1] !== '--seconds') ?? 'threshold8'
const flag = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const [w, h] = flag('--size', '960x540').split('x').map(Number)
const seconds = Number(flag('--seconds', 10))
const cable = (from, to) => { const [a, ap] = from.split('.'), [b, bp] = to.split('.'); return { fromModuleId: a, fromPort: ap, toModuleId: b, toPort: bp } }
const chain = (n, state) => {
  const fx = Array.from({ length: n }, (_, i) => ({ type: 'fx', id: `f${i}`, state }))
  return { rows: [{ height: '3u', modules: [{ type: 'lfo', id: 'lfo' }, { type: 'waveform', id: 'wave' }, { type: 'rasterize', id: 'rz' }, ...fx.slice(0, 4)] }, { height: '3u', modules: [...fx.slice(4), { type: 'output', id: 'out' }] }],
    connections: [cable('lfo.out', 'wave.frq'), cable('wave.out', 'rz.in'), cable('rz.out', 'f0.in'), ...fx.slice(1).map((f, i) => cable(`f${i}.out`, `${f.id}.in`)), cable(`f${n - 1}.out`, 'out.a')] }
}
const CASES = { threshold8: () => chain(8, { u0: 'threshold' }), slitscan4: () => chain(4, { u0: 'slitscan', s0k0: 60 }),
  // plan 26: Pixel Sort at its top rate, a Generator into Relief
  pixelsort: () => chain(1, { u0: 'pixelsort', s0k0: 0, s0k2: 100, s0k3: 10 }),
  relief: () => ({ rows: [{ height: '3u', modules: [{ type: 'rastergen', id: 'g' }, { type: 'ruttEtra', id: 'r' }, { type: 'output', id: 'out' }] }], connections: [cable('g.out', 'r.in'), cable('r.out', 'out.a')] }) }

const browser = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1700,1100'], defaultViewport: { width: 1700, height: 1100 } })
const page = (await browser.pages())[0] ?? await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
await page.goto(`${base}/rack`, { waitUntil: 'networkidle0' })
await page.evaluate((w, h) => localStorage.setItem('raster-size', JSON.stringify([w, h])), w, h)
if (which.startsWith('preset:')) await page.goto(`${base}/rack/preset/${which.slice(7)}`, { waitUntil: 'networkidle0' })
else {
  await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify({ name: 'fps', ...p })), CASES[which]())
  await page.goto(`${base}/rack/preset/custom`, { waitUntil: 'networkidle0' })
}
await wait(500); await page.keyboard.press('m'); await wait(2000)
const r = await page.evaluate((ms) => new Promise((done) => {
  const gl = window.__raster.context(), ext = gl?.getExtension('WEBGL_debug_renderer_info')
  const times = []; let last = performance.now(); const t0 = last
  const tick = (now) => { times.push(now - last); last = now; if (now - t0 < ms) requestAnimationFrame(tick); else {
    times.shift(); times.sort((a, b) => b - a)
    const slow = times.slice(0, Math.max(1, Math.floor(times.length / 20)))
    done({ frames: times.length, average: 1000 * times.length / (now - t0), slowest20th: 1000 / (slow.reduce((a, b) => a + b, 0) / slow.length), gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown', size: window.__raster.getSize().join('x'), stats: window.__raster.stats() })
  } }
  requestAnimationFrame(tick)
}), seconds * 1000)
await browser.close()
console.log(`${which} at ${r.size}: average ${r.average.toFixed(1)} fps, slowest twentieth ${r.slowest20th.toFixed(1)} fps, ${r.frames} frames in ${seconds} s`)
console.log(`graphics: ${r.gpu}${/SwiftShader|llvmpipe|Software/i.test(r.gpu) ? '  ← a software renderer, the number means nothing' : ''}`)
if (errors.length) console.log('errors:', errors)
