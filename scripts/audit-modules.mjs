// audit-modules.mjs — does each module make sense (plan 28, W3 and W4). For every module in the registry, cold and
// stepped offline so two runs of one patch are the same run:
//   loads      it loads from a saved patch with no error
//   outs       every output carries a signal when every input is fed
//   ins        taking one input's cable away changes what comes out (or what its screen shows)
//   controls   changing one saved control changes what comes out
//   fits       its category matches the kind of signal it puts out
// `--fps` times every module alone and every preset instead (frames a second, and the slowest twentieth).
// `--table` writes docs/operations/module-logistics.md from the two result files and the notes read by hand.
// Needs a dev server: `node scripts/audit-modules.mjs [url] [--only type] [--fps] [--table]`.
import fs from 'node:fs'
import { openBrowser } from './_browser.mjs'

const args = process.argv.slice(2)
const base = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null
const OUT = new URL('../_local/tmp/009-plan-28/', import.meta.url)
fs.mkdirSync(OUT, { recursive: true })
const file = (name) => new URL(name, OUT)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const NOTES = JSON.parse(fs.readFileSync(new URL('./audit-modules.notes.json', import.meta.url), 'utf8'))
if (args.includes('--table')) { table(); process.exit(0) }

const browser = await openBrowser()
const first = await browser.newPage()
await first.goto(`${base}/rack`, { waitUntil: 'networkidle0' })
/* the registry as the app holds it: type, label, category, and each selector's options */
const DEFS = await first.evaluate(async () => {
  const { MODULE_DEFS } = await import('/src/modules/registry.js')
  let sideOf = null
  try { ({ sideOf } = await import('/src/modules/sides.js')) } catch { /* plan 28 W6 not in yet */ }
  return Object.entries(MODULE_DEFS).map(([type, d]) => ({ type, label: d.label, category: d.category, hp: d.hp, u: d.u, side: sideOf ? sideOf(type) : null,
    options: (d.controls ?? []).filter((c) => c.type === 'selector' && c.options).map((c) => c.options.split(',').map((s) => s.trim())) }))
})
const PRESETS = await first.evaluate(async () => Object.keys((await import('/src/data/patches.js')).patches ?? {}))
const todo = DEFS.filter((d) => !only || d.type === only)

/* what feeds an input of each kind */
const SOURCES = { scalar: ['lfo', 'sS', { rate: 40, depth: 90 }], points: ['lineGen', 'sP', { shape: 'lissa', freq: 40, density: 55, speed: 35 }], pen: ['pen', 'sN', { thickness: 40 }],
  color: ['rgb', 'sC', { rOsc: true, gOsc: true, bOsc: true, rRate: 20, gRate: 35, bRate: 55 }], raster: ['rastergen', 'sR', {}] }
const cable = (from, toPort) => ({ fromModuleId: from, fromPort: 'out', toModuleId: 'm', toPort })

/* one cold run: the patch loaded, the loop stopped before a module is on, then stepped. Returns what the module
   declares and a print of everything it put out and drew. */
async function run(page, type, state, connections, errors) {
  errors.length = 0
  const rows = [{ height: '3u', modules: [...Object.values(SOURCES).map(([t, id, s]) => ({ type: t, id, state: s })), { type, id: 'm', state }] }]
  await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify(p)), { name: 'audit', rows, connections })
  await page.goto(`${base}/rack/preset/custom`, { waitUntil: 'load' })
  await page.waitForFunction((id) => !!document.querySelector(`[data-module-id="${id}"]`) && window.__loop?.modulesRef.current.has('sR'), { timeout: 15000 }, 'm').catch(() => {})
  await wait(250); await page.evaluate(() => window.__loop?.control.pause()); await page.keyboard.press('m'); await wait(400)
  return page.evaluate(() => {
    const mod = window.__loop?.modulesRef.current.get('m')
    if (!mod) return { missing: true }
    const sum = (v, d = 0) => (v == null ? 0 : typeof v === 'number' ? Math.round(v * 1000) : typeof v === 'boolean' ? (v ? 1 : 0) : typeof v === 'string' ? v.length
      : d > 6 ? 0 : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.prototype.reduce.call(v, (a, x, i) => (a + sum(x, d + 1) * ((i % 7) + 1)) | 0, v.length)
        : typeof v === 'object' ? Object.keys(v).reduce((a, k) => (a + sum(v[k], d + 1) * (k.length * 7 + k.charCodeAt(0))) | 0, 0) : 0)
    const ports = Object.keys(mod.outputs ?? {}), carried = Object.fromEntries(ports.map((p) => [p, false]))
    const card = document.querySelector('[data-module-id="m"]'), canvas = card?.querySelector('canvas')
    const small = document.createElement('canvas'); small.width = 32; small.height = 18
    const sctx = small.getContext('2d', { willReadFrequently: true })
    let print = 0
    for (let i = 0; i < 150; i++) {
      window.__loop.control.stepFrame(1 / 30)
      for (const p of ports) { const s = mod.lastOutputs?.[p]; if (s == null) continue; carried[p] = true
        print = (print * 31 + (s.type === 'raster' ? (window.__raster.summary(s.value)?.hash ?? 0) : sum(s))) | 0 }
      if (canvas && i % 10 === 9) { window.__loop.draw(); try { sctx.clearRect(0, 0, 32, 18); sctx.drawImage(canvas, 0, 0, 32, 18); print = (print * 31 + sum(sctx.getImageData(0, 0, 32, 18).data)) | 0 } catch { /* a screen that cannot be read */ } }
    }
    const state = mod.stateRef?.current ?? {}
    return { print, carried, inputs: Object.fromEntries(Object.entries(mod.inputs ?? {}).map(([k, v]) => [k, v?.type ?? 'any'])), outputs: Object.fromEntries(Object.entries(mod.outputs ?? {}).map(([k, v]) => [k, v?.type ?? 'any'])),
      state: Object.fromEntries(Object.entries(state).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v))) }
  })
}

/* every input fed by a source of its kind; `any` takes a picture on a raster module and a line elsewhere */
const fed = (d, inputs, skip) => Object.entries(inputs).filter(([p]) => p !== skip && !(NOTES[d.type]?.unfed ?? []).includes(p)).map(([p, t]) => cable(SOURCES[t === 'any' ? (d.category === 'raster' ? 'raster' : 'points') : t]?.[1] ?? 'sS', p))

async function audit(page, d, errors) {
  const r = { type: d.type, label: d.label, category: d.category, side: d.side }
  const bare = await run(page, d.type, {}, [], errors)
  if (bare.missing) return { ...r, loads: false, errors: [...new Set(errors)].slice(0, 3) }
  r.loads = errors.length === 0; r.errors = [...new Set(errors)].slice(0, 3)
  const all = fed(d, bare.inputs)
  const full = await run(page, d.type, {}, all, errors), again = await run(page, d.type, {}, all, errors)
  r.steady = full.print === again.print // two runs of one patch agree; if not, nothing below can be told apart from noise
  r.outs = Object.fromEntries(Object.entries(full.carried).map(([p, ok]) => [p, ok]))
  r.ins = {}
  for (const p of Object.keys(bare.inputs)) if (!(NOTES[d.type]?.unfed ?? []).includes(p)) r.ins[p] = (await run(page, d.type, {}, fed(d, bare.inputs, p), errors)).print !== full.print
  r.controls = {}
  for (const [k, v] of Object.entries(full.state)) {
    let next
    if (typeof v === 'number') next = v >= 50 ? Math.max(0, v - 45) : v + 45
    else if (typeof v === 'boolean') next = !v
    else { const list = d.options.find((o) => o.includes(v)); if (!list) { r.controls[k] = 'not tried'; continue } next = list.find((o) => o !== v) }
    r.controls[k] = (await run(page, d.type, { [k]: next }, all, errors)).print !== full.print
    /* a switch saved as 0, 1 or 2 has no place 45: its next place is tried before it is called dead */
    if (!r.controls[k] && [0, 1, 2].includes(v)) r.controls[k] = (await run(page, d.type, { [k]: v === 1 ? 2 : 1 }, all, errors)).print !== full.print
  }
  const outs = Object.values(bare.outputs), insT = Object.values(bare.inputs)
  r.fits = outs.includes('raster') ? d.category === 'raster' || d.side === 'both' : d.category !== 'raster' || insT.includes('raster') || insT.includes('any')
  r.kinds = { in: bare.inputs, out: bare.outputs }
  return r
}

if (args.includes('--fps')) {
  const page = first, rates = []
  const time = async (label, go) => {
    await go(); await wait(500); await page.keyboard.press('m'); await wait(1200)
    const t = await page.evaluate(() => new Promise((done) => { const times = []; let last = performance.now(); const t0 = last
      const tick = (now) => { times.push(now - last); last = now; if (now - t0 < 2500) requestAnimationFrame(tick); else { times.shift(); times.sort((a, b) => b - a); const slow = times.slice(0, Math.max(1, Math.floor(times.length / 20)))
        done({ fps: 1000 * times.length / (now - t0), slow: 1000 / (slow.reduce((a, b) => a + b, 0) / slow.length) }) } }
      requestAnimationFrame(tick) }))
    rates.push({ label, fps: +t.fps.toFixed(1), slow: +t.slow.toFixed(1) }); console.log(`${t.fps < 55 ? 'SLOW' : 'ok  '} ${label.padEnd(28)} ${t.fps.toFixed(1)} fps, slowest twentieth ${t.slow.toFixed(1)}`)
  }
  await page.setViewport({ width: 1600, height: 1000 })
  for (const d of todo) await time(`module ${d.type}`, async () => {
    const inputs = (await run(page, d.type, {}, [], [])).inputs ?? {}
    await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify(p)), { name: 'fps', rows: [{ height: '3u', modules: [...Object.values(SOURCES).map(([t, id, s]) => ({ type: t, id, state: s })), { type: d.type, id: 'm' }] }], connections: fed(d, inputs) })
    await page.goto(`${base}/rack/preset/custom`, { waitUntil: 'networkidle0' })
  })
  if (!only) for (const name of PRESETS) await time(`preset ${name}`, () => page.goto(`${base}/rack/preset/${name}`, { waitUntil: 'networkidle0' }))
  fs.writeFileSync(file('fps.json'), JSON.stringify(rates, null, 1))
  console.log('timed', rates.length, '| under 55:', rates.filter((r) => r.fps < 55).map((r) => r.label).join(', ') || 'none')
  await browser.close(); process.exit(0)
}

/* four browsers at once, one tab each: a tab in the background does not mount its modules in time */
const results = []
const queue = [...todo]
/* a failure takes its browsers with it, or they run on with nobody holding them */
const quit = (e) => { console.error(e); for (const b of [browser, ...others]) b.process()?.kill(); process.exit(2) }
process.on('uncaughtException', quit); process.on('unhandledRejection', quit)
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => quit(sig))
const others = only ? [] : await Promise.all([1, 2, 3].map(() => openBrowser()))
await Promise.all([first, ...(await Promise.all(others.map((b) => b.newPage())))].map(async (page) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
  await page.setViewport({ width: 1600, height: 1000 })
  await page.goto(`${base}/rack`, { waitUntil: 'load', timeout: 90000 })
  for (let d = queue.shift(); d; d = queue.shift()) {
    let r
    // once more on a failure: a page can time out
    try { r = await audit(page, d, errors).catch(() => audit(page, d, errors)) } catch (e) { r = { type: d.type, label: d.label, category: d.category, loads: false, errors: [String(e.message).slice(0, 160)] } }
    results.push(r)
    judge(r)
    console.log(`${r.bad.length ? 'BAD ' : 'ok  '} ${d.type.padEnd(16)} ${r.bad.join('; ')}`)
  }
}))
results.sort((a, b) => todo.findIndex((d) => d.type === a.type) - todo.findIndex((d) => d.type === b.type))
/* one module run again takes its old place in the results */
const kept = only && fs.existsSync(file('audit.json')) ? JSON.parse(fs.readFileSync(file('audit.json'), 'utf8')).map((r) => results.find((x) => x.type === r.type) ?? r) : results
fs.writeFileSync(file('audit.json'), JSON.stringify(kept, null, 1))
const failing = results.filter((r) => r.bad.length)
console.log('modules', results.length, '| with a measured failure', failing.length)
await browser.close(); await Promise.all(others.map((b) => b.close()))
process.exit(failing.length ? 1 : 0)

/* what is wrong with a module: every line that failed, less what this script cannot see, each of those with its reason
   (read by hand, in audit-modules.notes.json): said, not counted */
function judge(r) {
  const dead = (o) => Object.entries(o ?? {}).filter(([, v]) => v === false).map(([k]) => k), known = NOTES[r.type]?.script ?? {}
  const all = [!r.loads && 'does not load', r.steady === false && 'two runs differ', ...dead(r.outs).map((p) => `out ${p} empty`), ...dead(r.ins).map((p) => `in ${p} does nothing`), ...dead(r.controls).map((p) => `control ${p} does nothing`), r.fits === false && 'category does not fit'].filter(Boolean)
  r.unseen = all.filter((b) => known[b]); r.bad = all.filter((b) => !known[b])
}

/* the table he reads: one row a module, what was measured, what was read, what to do */
function table() {
  const read = (n) => (fs.existsSync(file(n)) ? JSON.parse(fs.readFileSync(file(n), 'utf8')) : [])
  const rows = read('audit.json'); rows.forEach(judge)
  const fps = Object.fromEntries(read('fps.json').map((r) => [r.label, r]))
  const notes = NOTES
  const count = (r, kind, word) => { const v = Object.entries(r[kind] ?? {}); return v.length ? `${v.filter(([k, x]) => x === true || (r.unseen ?? []).includes(word(k))).length} of ${v.filter(([, x]) => x !== 'not tried').length}` : 'none' }
  const cell = (s) => String(s ?? '').replace(/\|/g, '/')
  const line = (r) => { const f = fps[`module ${r.type}`], n = notes[r.type] ?? {}
    return `| ${cell(r.label)} | \`${r.type}\` | ${r.category}${r.side ? `, ${r.side}` : ''} | ${r.loads ? 'yes' : 'NO'} | ${count(r, 'ins', (k) => `in ${k} does nothing`)} | ${count(r, 'outs', (k) => `out ${k} empty`)} | ${count(r, 'controls', (k) => `control ${k} does nothing`)} | ${r.fits === false ? 'NO' : 'yes'} | ${f ? `${f.fps} (${f.slow})` : ''} | ${cell([...(r.bad ?? []), n.read].filter(Boolean).join('; ') || 'nothing')} | ${cell([n.fixed && `fixed 2026-12-28: ${n.fixed}`, n.do].filter(Boolean).join('; '))} |` }
  const presets = Object.values(fps).filter((r) => r.label.startsWith('preset '))
  const today = new Date().toISOString().slice(0, 10)
  const doc = `---
title: Module logistics
type: reference
status: active
updated: ${today}
description: Every module in the registry, measured and read. Does it load, does every input, output and control do something, does its category fit, how fast is it, and what to do about what is wrong.
tags:
  - project/kol-monitor
  - domain/modules
related:
  - "[[../documentation/03-research/module-audit|Module audit (the earlier one)]]"
  - "[[api-and-checks|API and checks]]"
---

# Module logistics

Written by \`scripts/audit-modules.mjs\` on ${today} (plan 28). Run it again with a dev server up:

\`\`\`
node scripts/audit-modules.mjs http://127.0.0.1:5189
node scripts/audit-modules.mjs http://127.0.0.1:5189 --fps
node scripts/audit-modules.mjs --table
\`\`\`

## Modules

Ins, Outs and Controls read "how many do something, of how many". Frames a second is the module alone at 960 by 540, with the slowest twentieth in brackets.

| Module | Key | Group | Loads | Ins | Outs | Controls | Group fits | Frames a second | What is wrong | What to do |
|---|---|---|---|---|---|---|---|---|---|---|
${rows.map(line).join('\n')}

## Presets

| Preset | Frames a second | Slowest twentieth |
|---|---|---|
${presets.map((r) => `| ${r.label.slice(7)} | ${r.fps} | ${r.slow} |`).join('\n')}

## How each line is measured

Each module is loaded alone beside five sources (an LFO, a line generator, a pen, an RGB oscillator and a raster Generator), with the loop stopped and stepped by hand for five seconds, so two runs of one patch are the same run. A print is taken of everything the module puts out and of its screen.

- **Loads**: no error on load.
- **Outs**: with every input fed, the output carried a signal at least once.
- **Ins**: taking that one input's cable away changed the print.
- **Controls**: changing that one saved control changed the print. A choice whose options the registry does not list is not tried.
- **Group fits**: a module that puts out a picture is in the raster group, and a module in the raster group takes or gives a picture.
- A module whose two identical runs differ (it rolls dice) cannot be told apart from noise, and says so.
- What the script cannot see is in \`scripts/audit-modules.notes.json\`, each line with its reason, and counts as working.

"What is wrong" also holds what was read and not measured: a name that does not say what it does, two modules doing one job, a dead end that is not a display.
`
  fs.writeFileSync(new URL('../docs/operations/module-logistics.md', import.meta.url), doc)
  console.log('wrote docs/operations/module-logistics.md:', rows.length, 'modules,', presets.length, 'presets')
}
