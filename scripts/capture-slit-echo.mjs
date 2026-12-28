// capture-slit-echo.mjs — Slit-Echo's look as numbers (plan 23, 3.10): the `slit-echo` preset stepped offline at 30
// frames a second for five seconds (`--fps 60` for 60), the mean brightness of its screen read each frame. Run before and after a change
// to its engine: `node scripts/capture-slit-echo.mjs [url] --save file`, then `--against file`.
// It also turns each of the 14 saved controls, and the tear, and says whether the picture changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { openBrowser } from './_browser.mjs'

const args = process.argv.slice(2)
const base = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null)
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 1000 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
const fps = Number(flag('--fps') ?? 30)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const STATE = { trail: 60, echo: 45, space: 35, fade: 65, slit: 55, bands: 50, axis: false, skew: 30, roll: 8, split: 40, wob: 15, spin: 12, crt: 35, vhs: 20 }
const patch = (state, trig = true, tear = false) => ({ name: 'slit', rows: [{ height: '3u', modules: [
  { type: 'clock', id: 'clk1', state: { bpm: 70 } }, { type: 'lfo', id: 'lfo1', state: { rate: 12, depth: 80 } },
  { type: 'rgb', id: 'rgb1', state: { rOsc: true, gOsc: true, bOsc: true, rRate: 20, gRate: 35, bRate: 55 } },
  { type: 'lineGen', id: 'gen1', state: { shape: 'lissa', freq: 40, density: 55, speed: 35 } },
  { type: 'pen', id: 'pen1', state: { thickness: 40, opacity: 95 } }, { type: flag('--type') ?? 'slitEcho', id: 'se1', state }] }],
  connections: [...(tear ? [['lfo1', 'out', 'se1', 'trig']] : trig ? [['clk1', 'd6', 'se1', 'trig']] : []), ['lfo1', 'out', 'se1', 'skw'], ['rgb1', 'out', 'pen1', 'clr'], ['gen1', 'out', 'se1', 'in'], ['pen1', 'out', 'se1', 'pen']]
    .map(([fromModuleId, fromPort, toModuleId, toPort]) => ({ fromModuleId, fromPort, toModuleId, toPort })) })

/* five seconds at 30 a second: the mean brightness of the screen each frame, 0..255 */
async function run(state, trig = true, frames = 150, tear = false, rate = fps) {
  await page.goto(`${base}/rack`, { waitUntil: 'networkidle0' })
  await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify(p)), patch(state, trig, tear))
  await page.goto(`${base}/rack/preset/custom`, { waitUntil: 'networkidle0' })
  await wait(400); await page.evaluate(() => window.__loop.control.pause()); await page.keyboard.press('m'); await wait(500)
  return page.evaluate((frames, fps) => {
    const canvas = document.querySelector('[data-module-id="se1"] canvas')
    const small = document.createElement('canvas'); small.width = 80; small.height = 45
    const sctx = small.getContext('2d', { willReadFrequently: true }), out = []
    for (let i = 0; i < frames; i++) {
      window.__loop.control.stepFrame(1 / fps)
      window.__loop.draw()
      sctx.drawImage(canvas, 0, 0, 80, 45)
      const d = sctx.getImageData(0, 0, 80, 45).data
      let s = 0
      for (let k = 0; k < d.length; k += 4) s += d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114
      out.push(+(s / (d.length / 4)).toFixed(3))
    }
    return out
  }, frames * rate / 30, rate)
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length

// `--set trail=0,echo=0` turns saved controls for one quick reading and stops there
if (flag('--set')) {
  const st = { ...STATE }
  for (const pair of flag('--set').split(',')) { const [k, v] = pair.split('='); st[k] = Number(v) }
  console.log(flag('--set'), +mean(await run(st)).toFixed(3)) // the same run as the mean below, so the two compare
  await browser.close(); process.exit(0)
}
const series = await run(STATE)
const result = { mean: +mean(series).toFixed(3), series, controls: {} }
// each control turned, the rest as saved: does the picture change
const base60 = await run(STATE, true, 60)
for (const [key, to] of Object.entries({ trail: 0, echo: 0, space: 90, fade: 10, slit: 0, bands: 5, axis: true, skew: 90, roll: 60, split: 0, wob: 80, spin: -60, crt: 0, vhs: 90 })) {
  const s = await run({ ...STATE, [key]: to }, true, 60)
  result.controls[key] = +Math.max(...s.map((v, i) => Math.abs(v - base60[i]))).toFixed(3)
}
// the tear: an LFO on `trig` against nothing on it
const calm = await run(STATE, false, 60), torn = await run(STATE, false, 60, true)
result.controls.trig = +Math.max(...calm.map((v, i) => Math.abs(v - torn[i]))).toFixed(3)
/* against the 2D engine, like with like: there `trail` could not be seen (the live picture was laid over the
   persistence with no holes), so the saved mean is a mean with no trail. Here it is read with trail at 0, at 30 and
   at 60 frames a second, and what trail adds is said beside it (plan 28, 2.1). */
const like = flag('--against') ? { 30: mean(await run({ ...STATE, trail: 0 }, true, 150, false, 30)), 60: mean(await run({ ...STATE, trail: 0 }, true, 150, false, 60)) } : null
await browser.close()

console.log(`mean brightness over five seconds at ${fps} frames a second: ${result.mean}`)
const dead = Object.entries(result.controls).filter(([, d]) => d < 0.05).map(([k]) => k)
console.log(`controls that change the picture: ${Object.keys(result.controls).length - dead.length} of ${Object.keys(result.controls).length}${dead.length ? `, none from: ${dead.join(', ')}` : ''}`)
if (errors.length) console.log('errors:', errors)
if (flag('--save')) writeFileSync(flag('--save'), JSON.stringify(result, null, 1))
if (flag('--against')) {
  const before = JSON.parse(readFileSync(flag('--against'), 'utf8'))
  const apart = Object.entries(like).map(([rate, m]) => [rate, Math.abs(m - before.mean) / before.mean])
  const ok = apart.every(([, d]) => d < 0.03)
  console.log(`before ${before.mean}; now, trail at 0: ${apart.map(([rate, d]) => `${like[rate].toFixed(3)} at ${rate} (${(d * 100).toFixed(1)} percent apart)`).join(', ')}: ${ok ? 'ok' : 'BAD'}`)
  console.log(`trail at ${STATE.trail} adds ${((result.mean - like[fps]) / before.mean * 100).toFixed(1)} percent at ${fps}`)
  process.exit(ok && !dead.length && !errors.length ? 0 : 1)
}
