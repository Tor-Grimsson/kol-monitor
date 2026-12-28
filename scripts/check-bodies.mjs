// check-bodies.mjs — plan 21 2.2, plan 23 4.2: every module with an outline body shows, on the field, exactly the jacks its
// registry entry has, and no error. Also reports each body's drawn size.
import { openBrowser } from './_browser.mjs'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/field/bodies.js', import.meta.url), 'utf8')
const types = [...src.matchAll(/^  ([a-zA-Z0-9]+): \(p\) =>/gm)].map(m => m[1])
// the raster modules describe their own body and are listed by name
types.push(...[...(src.match(/const RASTER_TYPES = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(m => m[1]))
const base = process.argv.slice(2).find(a => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1800, height: 1100 })
const errors = []; page.on('pageerror', e => errors.push(String(e.message).slice(0, 300))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
await page.goto(`${base}/field`, { waitUntil: 'networkidle0' })
await page.evaluate((types) => { sessionStorage.setItem('customPatch', JSON.stringify({ name: 'bodies', rows: [{ height: '3u', modules: types.map(t => ({ type: t, id: 'b_' + t })) }], connections: [] })); localStorage.removeItem('field-positions') }, types)
await page.goto(`${base}/field/preset/custom`, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 2500))
const res = await page.evaluate((types) => {
  const root = document.getElementById('root'); const key = Object.keys(root).find(k => k.startsWith('__reactContainer$'))
  let reg = null, rd = -1, rt = null, td = -1; const seen = new Set(); const stack = [[root[key], 0]]
  while (stack.length) { const [f, d] = stack.pop(); if (!f || seen.has(f)) continue; seen.add(f); const v = f.memoizedProps?.value
    if (v && v.modulesRef?.current instanceof Map && d > rd) { reg = v.modulesRef; rd = d }
    if (v && v.jackRefs && v.connectionsRef && d > td) { rt = v; td = d }
    if (f.child) stack.push([f.child, d + 1]); if (f.sibling) stack.push([f.sibling, d]) }
  const out = {}
  for (const t of types) {
    const id = 'b_' + t; const m = reg.current.get(id); const card = document.querySelector(`[data-module-id="${id}"]`)
    const want = m ? [...Object.keys(m.inputs || {}).map(p => 'in:' + p), ...Object.keys(m.outputs || {}).map(p => 'out:' + p)].sort() : null
    const have = Object.entries(rt.jackRefs.current).filter(([k, el]) => k.startsWith(id + ':') && el && card?.contains(el)).map(([k]) => k.slice(id.length + 1)).sort()
    out[t] = { outline: !!card?.querySelector('[data-module-parts]'), registered: !!m, missing: want ? want.filter(x => !have.includes(x)) : null, extra: want ? have.filter(x => !want.includes(x)) : have, size: card ? [card.offsetWidth, card.offsetHeight] : null }
  }
  return out
}, types)
let bad = 0
for (const [t, r] of Object.entries(res)) { const ok = r.outline && r.registered && !r.missing.length && !r.extra.length; if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', t.padEnd(12), JSON.stringify(r)) }

// ── plan 26, 1.1: the raster faces in the rack ────────────────────────────────────────────────────────────────
// Every raster module, FX with every unit, the Generator with every engine and each page: no two controls overlap,
// nothing is clipped, the knobs of a row share a baseline, and the tallest empty band on a face is no taller than the
// tallest on the kol-hardware face it is laid out after.
const fx = fs.readFileSync(new URL('../src/raster/units/fx.js', import.meta.url), 'utf8')
const gen = fs.readFileSync(new URL('../src/raster/units/gen.js', import.meta.url), 'utf8')
const list = (text, name) => [...(text.match(new RegExp(`export const ${name} = \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([^']+)'/g)].map(m => m[1])
const UNITS = list(fx, 'FX_ORDER'), ENGINES = list(gen, 'GEN_ORDER')
const TEMPLATE = { rastergen: 'generator2', tape: 'magneto', mix: 'mixer', fx: 'dither', color: 'quadVca', feedback: 'delay', input: 'monitor', rasterize: 'pen' }
const faceRows = [
  { height: '3u', modules: Object.values(TEMPLATE).map(t => ({ type: t, id: 't_' + t })) },
  { height: '3u', modules: [...['rasterize', 'feedback', 'input', 'color', 'mix'].map(t => ({ type: t, id: 'f_' + t })), { type: 'input', id: 'f_input_camera', state: { kind: 'camera' } }, ...[0, 1, 2, 3].map(page => ({ type: 'tape', id: 'f_tape_' + page, state: { page } }))] },
  { height: '3u', modules: [...UNITS.map(u => ({ type: 'fx', id: 'f_fx_' + u, state: { u0: u } })), { type: 'fx', id: 'f_fx_mod', state: { slot: 4 } }, { type: 'fx', id: 'f_fx_mem', state: { slot: 5 } }] },
  { height: '3u', modules: [...ENGINES.map(e => ({ type: 'rastergen', id: 'f_rastergen_' + e, state: { e0: e } })), { type: 'rastergen', id: 'f_rastergen_mod', state: { slot: 4 } }] },
  // a patch saved with the widths before plan 26: every module keeps its place
  { height: '3u', modules: [['rasterize', 0], ['feedback', 6], ['color', 16], ['fx', 32], ['input', 48], ['mix', 58]].map(([type, offset]) => ({ type, offset, id: 'o_' + type })) },
]
await page.evaluate((rows) => sessionStorage.setItem('customPatch', JSON.stringify({ name: 'faces', rows, connections: [] })), faceRows)
await page.setViewport({ width: 6000, height: 2600 })
await page.goto(`${base}/rack/preset/custom`, { waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 2500))
const faces = await page.evaluate(() => {
  const out = {}
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
  for (const card of document.querySelectorAll('[data-module-id]')) {
    const id = card.dataset.moduleId, box = card.getBoundingClientRect()
    // what is drawn on the card: every element that has no element of its own inside it (a drawing counts as one)
    const leaves = []
    const walk = (el) => { const leaf = el.tagName === 'svg' || el.tagName === 'CANVAS' || el.tagName === 'INPUT' || !el.children.length
      if (leaf) { const r = el.getBoundingClientRect(); const drawn = el.children.length || el.tagName !== 'DIV' || el.textContent.trim() || getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(getComputedStyle(el).borderTopWidth) > 0; if (r.width > 0 && r.height > 0 && drawn) leaves.push(r) } else for (const c of el.children) walk(c) }
    walk(card)
    const spans = leaves.map(r => [r.top, r.bottom]).sort((a, b) => a[0] - b[0])
    let band = 0, reach = spans[0]?.[1] ?? box.top
    for (const [t, b] of spans) { if (t - reach > band) band = t - reach; if (b > reach) reach = b }
    const face = card.querySelector('[data-raster-face]')
    const r = { band: Math.round(band), left: Math.round(box.left), right: Math.round(box.right) }
    if (face) {
      const fb = face.getBoundingClientRect()
      const parts = [...face.querySelectorAll('[data-ctl], canvas, [data-row="jacks"] > div > div, [data-row="led"], [data-section="jacks"] > *')].map(el => el.getBoundingClientRect()).filter(x => x.width > 0)
      r.overlap = 0
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (hit(parts[i], parts[j])) r.overlap++
      r.outside = parts.filter(x => x.left < box.left - 1 || x.right > box.right + 1 || x.top < fb.top - 1 || x.bottom > box.bottom + 1).length
      r.clipped = [...card.querySelectorAll('span, button, label')].filter(el => !el.children.length && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1).length
      r.baseline = 0
      for (const row of face.querySelectorAll('[data-row="knob"]')) { const b = [...row.querySelectorAll('[data-ctl="knob"]')].map(el => Math.round(el.getBoundingClientRect().bottom)); if (b.length && Math.max(...b) - Math.min(...b) > 1) r.baseline++ }
      // plan 27: a face on the house style (`data-raster-face="style"`) is held to the style table
      if (face.dataset.rasterFace === 'style') {
        const s = r.style = { steppers: face.querySelectorAll('input').length, kind: 0, rule: 0, margin: 0, cv: 0, row: 0 }
        for (const c of face.querySelectorAll('[data-n]')) { const n = +c.dataset.n, want = n === 2 ? 'flip' : n <= 6 ? 'words' : 'menu'
          const is = c.querySelector('[aria-haspopup]') ? 'menu' : c.querySelectorAll('[role="button"]').length === n ? 'words' : 'flip'
          if (is !== want) s.kind++ }
        const jacks = face.querySelector('[data-section="jacks"]'), rule = face.querySelector('[data-rule="jacks"]')
        const js = [...jacks.children].map(el => el.getBoundingClientRect()), jt = Math.min(...js.map(x => x.top))
        // the rule sits directly above the jacks: nothing drawn between them
        const rb = rule?.getBoundingClientRect()
        if (!rb || rb.bottom > jt + 1 || parts.some(x => x.top >= rb.bottom - 1 && x.bottom <= jt + 1 && !js.includes(x) && x.height > 1)) s.rule++
        if (Math.abs((Math.min(...js.map(x => x.left)) - fb.left) - (fb.right - Math.max(...js.map(x => x.right)))) > 2) s.margin++
        for (const k of face.querySelectorAll('[data-ctl="knob"][data-cv]')) { const [j, kn] = [...k.firstElementChild.children].map(el => el.getBoundingClientRect())
          if (j.bottom > kn.top + 1 || Math.abs((j.left + j.right) / 2 - (kn.left + kn.right) / 2) > 2) s.cv++ }
        // knobs on one line of the wrapped row end on one baseline
        const ks = [...face.querySelectorAll('[data-ctl="knob"]')].map(el => el.getBoundingClientRect())
        for (const a of ks) for (const b of ks) if (a.top < b.bottom && b.top < a.bottom && Math.abs(a.bottom - b.bottom) > 1) s.row++
      }
    }
    out[id] = r
  }
  return out
})
let faceBad = 0
for (const [id, r] of Object.entries(faces)) {
  if (!id.startsWith('f_')) continue
  const type = id.split('_')[1], limit = faces['t_' + TEMPLATE[type]]?.band ?? 0
  const ok = r.overlap === 0 && r.outside === 0 && r.clipped === 0 && r.baseline === 0 && r.band <= limit && (!r.style || Object.values(r.style).every(v => v === 0))
  if (!ok) faceBad++
  console.log(ok ? 'ok ' : 'BAD', id.padEnd(24), JSON.stringify({ overlap: r.overlap, outside: r.outside, clipped: r.clipped, baseline: r.baseline, band: r.band, limit, ...(r.style ? { style: r.style } : {}) }))
}
// plan 27, 2.1: one press of each kind of choice changes the module's own value (read back off the face, which draws it)
const press = async (id, sel, pick) => {
  const at = `[data-module-id="${id}"] ${sel}`, before = await page.$eval(at, el => el.dataset.value)
  await pick(at); await new Promise(r => setTimeout(r, 250))
  const after = await page.$eval(at, el => el.dataset.value)
  const ok = before !== after; if (!ok) faceBad++
  console.log(ok ? 'ok ' : 'BAD', `press ${id} ${sel}`.padEnd(48), before, '→', after)
}
await press('f_fx_breathe', '[data-ctl="words"][data-name="slot"]', at => page.click(`${at} [role="button"]:nth-of-type(2)`))
await press('f_fx_slitscan', '[data-ctl="flip"]', at => page.click(`${at} [data-ctl] *, ${at} div div`))
await press('f_fx_kaleido', '[data-ctl="toggle"]', at => page.click(`${at} *`))
await press('f_fx_glitch', '[data-ctl="menu"]', async at => { await page.click(`${at} [aria-haspopup]`); await new Promise(r => setTimeout(r, 250)); await page.click('[role="listbox"] [role="option"]:nth-of-type(3), .kol-dd-list > :nth-child(3)') })
const old = Object.entries(faces).filter(([id]) => id.startsWith('o_')).map(([, r]) => r).sort((a, b) => a.left - b.left)
const oldOverlap = old.filter((r, i) => i && r.left < old[i - 1].right - 1).length
console.log('raster faces', Object.keys(faces).filter(id => id.startsWith('f_')).length, 'bad', faceBad, '| a patch with the old widths: modules overlapping', oldOverlap)
bad += faceBad + oldOverlap
console.log('bodies', types.length, 'bad', bad, '| errors', [...new Set(errors)].length, [...new Set(errors)].slice(0, 4))
await browser.close()
process.exit(bad || new Set(errors).size ? 1 : 0)
