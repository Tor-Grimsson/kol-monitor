// check-rack-kind.mjs — plan 28, W6: a rack is Math or Raster. Every module has a side, Home starts either, the side is
// saved and comes back, the lists offer what the side takes, and a cable that would carry nothing is refused.
// Needs a dev server: `node scripts/check-rack-kind.mjs [url]`.
import { openBrowser } from './_browser.mjs'

const base = process.argv.slice(2).find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 1000 })
let errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let bad = 0, ran = 0
const say = (ok, what, detail = '') => { ran++; if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${what}${detail === '' ? '' : '  ' + JSON.stringify(detail)}`) }
const test = async (name, fn) => {
  errors = []
  try { await fn() } catch (e) { bad++; console.log(`BAD ${name} threw: ${String(e.message).slice(0, 300)}`) }
  say(!errors.length, `${name}: 0 errors`, [...new Set(errors)].slice(0, 4))
}
const go = async (path) => { await page.goto(base + path, { waitUntil: 'networkidle0', timeout: 60000 }); await wait(500) }
const cable = (from, to) => { const [a, ap] = from.split('.'), [b, bp] = to.split('.'); return { fromModuleId: a, fromPort: ap, toModuleId: b, toPort: bp } }
const row = (...list) => [{ height: '3u', modules: list.map(([type, id]) => ({ type, id })) }]
const load = async (patch, where = 'rack') => {
  await page.evaluate((p) => sessionStorage.setItem('customPatch', JSON.stringify(p)), { name: 'kind', connections: [], ...patch })
  await go(`/${where}/preset/custom`)
}
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
/* press the button with exactly these words, inside `within` */
const press = async (words, within = 'body') => {
  const hit = await page.evaluate((words, within) => { const el = [...(document.querySelector(within)?.querySelectorAll('button, [role="button"], [role="menuitem"], a') ?? [])].find((b) => b.textContent.trim() === words); el?.click(); return !!el }, words, within)
  if (!hit) throw new Error(`no "${words}" to press in ${within}`)
  await wait(500)
}
/* both Rails start shut: open the one asked for */
const openRail = async (name, key) => { if (!(await page.$(`aside[aria-label="${name}"]`))) { await page.keyboard.press(key); await wait(300) } }
const MODULES = 'aside[aria-label="Modules"]'
/* what the module list offers, a row as it reads: its label and its size */
const listed = async () => { await openRail('Modules', '['); return page.evaluate((sel) => [...document.querySelectorAll(`${sel} button`)].filter((b) => /^(Add|No room)$/.test(b.textContent.trim())).map((b) => b.closest('div.relative').textContent.replace(/(Add|No room)$/, '').trim()), MODULES) }
const add = (label) => page.evaluate((sel, label) => { const b = [...document.querySelectorAll(`${sel} button`)].find((x) => x.textContent.trim() === 'Add' && x.closest('div.relative').textContent.startsWith(label)); b?.click(); return !!b }, MODULES, label)
const rackSide = () => page.evaluate(() => window.__rack.side)

await go('/')
/* the registry as the app has it: every module's label, size, category and side */
const defs = await page.evaluate(async () => Object.entries((await import('/src/modules/registry.js')).MODULE_DEFS).map(([type, d]) => ({ type, side: d.side, hidden: !!d.hidden, category: d.category, label: d.label, reads: `${d.label}${d.hp}HP ${d.u}U` })))
const SIDES = ['math', 'raster', 'both']
/* a hidden module (Mult) loads in a patch and stands in no list */
const on = (side) => defs.filter((d) => !d.hidden).filter((d) => side === 'mixed' || d.side === side || d.side === 'both')

await test('6.1', async () => {
  const none = defs.filter((d) => !SIDES.includes(d.side)).map((d) => d.type)
  say(defs.length > 0 && !none.length, '6.1 every module in the registry has a side', { modules: defs.length, ...Object.fromEntries(SIDES.map((s) => [s, defs.filter((d) => d.side === s).length])), none })
  const is = Object.fromEntries(defs.map((d) => [d.type, d.side]))
  say(is.rasterize === 'raster' && is.ruttEtra === 'math' && is.switch === 'both', '6.1 Rasterize is raster, Relief is math, Switch is both')
  say(defs.filter((d) => d.category === 'control' || d.category === 'display').every((d) => d.side === 'both'), '6.1 the control modules and the displays are both')
})

await test('6.2 the pick', async () => {
  for (const [words, side, says] of [['Math Rack', 'math', 'Math'], ['Raster Rack', 'raster', 'Raster']]) {
    await go('/'); await press(words)
    const at = await page.evaluate(() => location.pathname + location.search)
    const name = async () => { await openRail('Case', ']'); return page.$eval('aside[aria-label="Case"] input[aria-label="Name"]', (el) => el.parentElement.textContent.trim()) }
    const first = await name()
    say(at === `/create?side=${side}` && first === says, `6.2 ${words} opens Create on that side, and the name bar says so`, { at, first })
    say(same(await listed(), on(side).map((d) => d.reads)), `6.2 Create lists the ${side} modules and both`)
    await page.reload({ waitUntil: 'networkidle0' }); await wait(500)
    say((await name()) === says, `6.2 ${words}: a reload of Create keeps the side`, await name())
  }
})

await test('6.2 the save', async () => {
  await go('/'); await press('Raster Rack'); await openRail('Modules', '['); await openRail('Case', ']')
  /* modules that say nothing of a side, so the pick alone is what is saved */
  const added = (await add('LFO')) && (await add('Output')); await wait(300)
  await press('Open in Rack', 'aside[aria-label="Case"]')
  say(added && (await rackSide()) === 'raster', '6.2 Open in Rack keeps the side', await rackSide())
  const saved = await page.evaluate(async () => {
    const { snapshotPatch } = await import('/src/hooks/usePatchFile.js'), { addToLibrary } = await import('/src/hooks/useLibraryStore.js')
    addToLibrary(snapshotPatch(window.__rack, [], window.__loop.modulesRef, 'kind check'))
    const item = JSON.parse(localStorage.getItem('monitor-library')).find((i) => i.name === 'kind check')
    return { id: item.id, side: item.data.side }
  })
  say(saved.side === 'raster', '6.2 the save holds the side', saved.side)
  await go(`/rack/patch/${saved.id}`)
  say((await rackSide()) === 'raster', '6.2 the side survives a load from the Library')
  await page.reload({ waitUntil: 'networkidle0' }); await wait(500)
  await openRail('Rack', ']')
  const bar = await page.$eval('aside[aria-label="Rack"] [data-rail-section]', (el) => el.textContent.trim())
  say((await rackSide()) === 'raster' && bar === 'kind checkRaster', '6.2 the side survives a reload, and the name bar says it', bar)
  await go('/rack/preset/init'); const was = await rackSide(); await openRail('Rack', ']')
  await page.evaluate(() => [...document.querySelectorAll('aside[aria-label="Rack"] button')].find((b) => b.textContent.trim().startsWith('kind check')).click()); await wait(400)
  say(was === 'math' && (await rackSide()) === 'raster', '6.2 picked from the presets list, the saved patch brings its side', { was })
  await page.evaluate(() => localStorage.removeItem('monitor-library'))
})

await test('6.2 the presets', async () => {
  const got = await page.evaluate(async () => {
    const { patches } = await import('/src/data/patches.js'), out = {}
    for (const [name, p] of Object.entries(patches)) { if (!p.rows) continue
      window.__rack.loadPreset(p); await new Promise((r) => setTimeout(r, 150))
      out[name] = { side: window.__rack.side, types: p.rows.flatMap((r) => r.modules.map((m) => m.type)) } }
    return out
  })
  const kind = Object.fromEntries(defs.map((d) => [d.type, d.side])), wrong = []
  for (const [name, { side, types }] of Object.entries(got)) {
    const held = types.filter((t) => t !== 'rasterize' && t !== 'ruttEtra').map((t) => kind[t]), r = held.includes('raster'), m = held.includes('math')
    if (side !== (r && m ? 'mixed' : r ? 'raster' : 'math')) wrong.push(`${name}: ${side}`)
  }
  const tally = {}; for (const { side } of Object.values(got)) tally[side] = (tally[side] ?? 0) + 1
  say(Object.keys(got).length > 0 && !wrong.length, '6.2 every preset with rows loads with the side of its modules', { ...tally, wrong })
})

/* what a search window finds for a module's own name */
const found = async (words) => {
  const field = '[data-search-panel] input'
  await page.waitForSelector(field, { timeout: 4000 })
  await page.click(field, { clickCount: 3 }); await page.keyboard.press('Backspace'); await page.type(field, words); await wait(300)
  return page.$$eval('[data-search-panel] [role="option"]', (els) => els.map((el) => el.textContent.trim()))
}
await test('6.3', async () => {
  const LONE = { math: 'Kaleido', raster: 'Feedback' } // a name each side has and the other has not
  for (const [side, other] of [['math', 'raster'], ['raster', 'math']]) {
    await load({ side, rows: row(['lfo', 'lfo'], ['output', 'out']) })
    const rows = await listed(), want = on(side)
    const strays = defs.filter((d) => d.side === other && !want.some((w) => w.reads === d.reads) && rows.includes(d.reads)).map((d) => d.type)
    say(!strays.length && rows.length === want.length && same(rows, want.map((d) => d.reads)), `6.3 a ${side} rack lists its modules and both, none of the ${other} ones`, { listed: rows.length, registry: want.length, strays })
    await page.keyboard.down('Meta'); await page.keyboard.press('k'); await page.keyboard.up('Meta')
    const own = await found(LONE[side]), off = await found(LONE[other])
    say(own.some((t) => t.startsWith(LONE[side])) && !off.some((t) => t.startsWith(LONE[other])), `6.3 the module search on a ${side} rack finds ${LONE[side]} and not ${LONE[other]}`, { own, off })
    await page.keyboard.press('Escape'); await wait(300)
    await page.click('[data-rail-switcher] button[aria-label="Main menu"]'); await wait(300)
    await page.evaluate(() => [...document.querySelectorAll('[data-menu-item]')].find((el) => el.textContent.includes('Actions…')).click())
    const isModule = (list, name) => list.some((t) => t.startsWith(name) && /Module/.test(t))
    const appOwn = await found(LONE[side]), appOff = await found(LONE[other])
    say(isModule(appOwn, LONE[side]) && !isModule(appOff, LONE[other]), `6.3 the app's search over a ${side} rack does the same`, { appOwn, appOff })
  }
  await load({ rows: row(['lineGen', 'line'], ['fx', 'fx']) })
  say((await rackSide()) === 'mixed' && (await listed()).length === on('mixed').length, '6.3 a patch that holds both lists every module', { side: await rackSide(), listed: (await listed()).length })
  await go('/stage'); await page.keyboard.press('e'); await wait(400)
  say((await listed()).length === on('mixed').length, '6.3 the Stage lists every module')
})

const jack = (id) => page.$eval(`[data-jack-id="${id}"]`, (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
const cables = () => page.evaluate(() => window.__loop.connectionsRef.current.map((c) => `${c.fromModuleId}.${c.fromPort}>${c.toModuleId}.${c.toPort}`))
const rings = () => page.$$eval('[data-jack-id]', (els) => Object.fromEntries(els.filter((el) => el.dataset.jackId.includes(':in:')).map((el) => [el.dataset.jackId, getComputedStyle(el).borderTopColor])))
/* drag from one jack to another; returns the inputs that lit while the cable was in the air */
const drag = async (from, to) => {
  const a = await jack(from), b = await jack(to), before = await rings()
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await wait(300)
  const during = await rings()
  await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.up(); await wait(300)
  return Object.keys(during).filter((k) => during[k] !== before[k])
}
await test('6.4', async () => {
  const rows = row(['rastergen', 'gen'], ['fx', 'fx'], ['lfo', 'lfo'], ['output', 'out'])
  await load({ rows })
  const lit = await drag('gen:out:out', 'lfo:in:clk')
  say((await cables()).length === 0, '6.4 Generator out dropped on an LFO\'s clk: 0 new cables', await cables())
  const takes = await page.evaluate(() => [...window.__loop.modulesRef.current].flatMap(([id, m]) => Object.entries(m.inputs).filter(([, i]) => i.type === 'raster' || i.raster).map(([p]) => `${id}:in:${p}`)))
  say(same(lit, takes), '6.4 only the inputs that take a picture light while it is in the air', { lit, takes })
  await drag('gen:out:out', 'fx:in:in')
  say(same(await cables(), ['gen.out>fx.in']), '6.4 the same drag to FX in: 1 cable', await cables())
  await drag('fx:in:in', 'lfo:in:clk')
  say(same(await cables(), ['gen.out>fx.in']), '6.4 a cable taken off FX and dropped on clk goes back where it was', await cables())
  await load({ rows })
  const math = await drag('lfo:out:out', 'fx:in:in')
  say((await cables()).length === 0 && !math.includes('fx:in:in') && math.includes('fx:in:m1'), '6.4 an LFO dropped on FX in is refused, and that jack stays dark while m1 lights', { cables: await cables(), math })
  await load({ rows, connections: [cable('gen.out', 'lfo.clk')] })
  say(same(await cables(), ['gen.out>lfo.clk']), '6.4 an old patch with a dead cable loads with it', await cables())
})

await browser.close()
console.log(`check-rack-kind: ${ran} lines, ${bad} bad`)
process.exit(bad ? 1 : 0)
