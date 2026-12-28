// check-app.mjs (plan 28): Home's stars, its Created and Size, its two ways to start a rack, the rail's icons, the
// working screens' rails and their keys, and the overscroll.
// Needs a dev server: `node scripts/check-app.mjs [url]`. Headless.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openBrowser } from './_browser.mjs'

const base = process.argv.slice(2).find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
let bad = 0
const say = (ok, what, detail) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${what}${ok || detail === undefined ? '' : '  ' + JSON.stringify(detail)}`) }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/* the source: the rail keys bound once, the old Settings icon gone */
const src = fileURLToPath(new URL('../src', import.meta.url))
const files = []
const walk = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (/\.jsx?$/.test(p)) files.push(readFileSync(p, 'utf8')) } }
walk(src)
const count = (text) => files.reduce((n, s) => n + s.split(text).length - 1, 0)
say(count("e.key === '['") === 1, 'the rail keys are bound in one place', count("e.key === '['"))
say(count('nav-settings') === 0, 'nav-settings is named nowhere in src', count('nav-settings'))

const browser = await openBrowser()
/* a context of its own: an empty library, and nothing left behind for the next check */
const context = await browser.createBrowserContext()
const page = await context.newPage(); await page.setViewport({ width: 1500, height: 1000 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))

/* two saves put in by hand: one as it was made before the plan (no created time), one made long ago and saved since */
const DAY = 864e5
await page.goto(base, { waitUntil: 'networkidle0' })
await page.evaluate((DAY) => {
  const now = Date.now(), data = { rows: [], connections: [] }
  const list = JSON.parse(localStorage.getItem('monitor-library') || '[]')
  list.push({ id: 'usr-before', kind: 'patch', name: 'made before', savedAt: now - 3 * DAY, images: [], data: { name: 'made before', ...data } })
  list.push({ id: 'usr-edited', kind: 'patch', name: 'made long ago', createdAt: now - 90 * DAY, savedAt: now + 1000, images: [], data: { name: 'made long ago', ...data } })
  localStorage.setItem('monitor-library', JSON.stringify(list))
}, DAY)

const openList = async (path) => {
  await page.goto(base + path, { waitUntil: 'networkidle0' })
  await page.click('[aria-label="List view"]')
  await page.waitForSelector('[data-file-row]')
}
const rows = () => page.$$eval('[data-file-row]', (els) => els.map((el) => { const c = [...el.querySelectorAll('[role="cell"]')].map((x) => x.textContent.trim()); return { id: el.dataset.fileRow, created: c[3], active: c[4], size: c[5] } }))
/* the name an icon was asked for by, read off the React part that draws it */
const iconIn = (sel, text) => page.evaluate((sel, text) => {
  const el = [...document.querySelectorAll(sel)].find((e) => text == null || e.textContent.trim() === text)
  const svg = el?.querySelector('svg')
  for (let n = svg?.parentElement; n && el.contains(n); n = n.parentElement) {
    const key = Object.keys(n).find((k) => k.startsWith('__reactFiber$'))
    for (let f = key && n[key], i = 0; f && i < 4; f = f.return, i++) if (typeof f.memoizedProps?.name === 'string') return f.memoizedProps.name
  }
  return null
}, sel, text)

/* 5.2: Created and Size */
for (const path of ['/', '/saved']) {
  await openList(path)
  const list = await rows()
  say(list.length >= 7 && list.every((r) => r.created && /\d (B|KB|MB)$/.test(r.size ?? '')), `${path}: every row has Created and Size (${list.length} rows)`, list.filter((r) => !r.created || !r.size))
  say(/3 days ago/.test(list.find((r) => r.id === 'usr-before')?.created ?? ''), `${path}: a save from before shows its saved time under Created`, list.find((r) => r.id === 'usr-before'))
}
const pick = (label) => page.evaluate((label) => { const row = [...document.querySelectorAll('[data-menu-row]')].find((e) => e.textContent.trim() === label); row?.click(); return !!row }, label)
const first = (await rows())[0]?.id
await page.click('[data-browse-controls] button[aria-label^="Sort"]'); await wait(300)
const picked = await pick('Created'); await wait(300)
const shown = (await rows()).map((r) => r.id)
const want = await page.evaluate(() => JSON.parse(localStorage.getItem('monitor-library')).map((i) => [i.id, i.createdAt ?? i.savedAt]).sort((a, b) => b[1] - a[1]).map(([id]) => id))
say(picked && first === 'usr-edited' && shown.at(-1) === 'usr-edited' && shown.join() === want.join(), 'sorting by Created orders the rows by it', { picked, first, shown, want })

/* 5.1: the star */
const STAR = '[data-file-row="usr-before"] [aria-label="Star"]'
const starred = () => page.$$eval('aside.kol-home-rail .kol-nav-row', (els) => els.map((e) => e.textContent.trim()).filter((t) => t === 'made before').length)
const star = async () => ({ on: await page.$eval(STAR, (el) => el.getAttribute('aria-pressed')), icon: await iconIn(STAR), rail: await starred() })
const seen = () => page.$eval(STAR, (el) => getComputedStyle(el).visibility)
const savedAt = () => page.evaluate(() => JSON.parse(localStorage.getItem('monitor-library')).find((i) => i.id === 'usr-before').savedAt)
await openList('/')
await page.mouse.move(2, 2)
const rest = await seen(), stamp = await savedAt()
await page.hover('[data-file-row="usr-before"]'); await wait(100)
say(rest === 'hidden' && await seen() === 'visible', 'hovering a row shows its star', { rest, hover: await seen() })
await page.click(STAR); await wait(200)
let s = await star()
say(s.on === 'true' && s.icon === 'star-solid' && s.rail === 1, 'a press on the star fills it and puts the save under Starred', s)
say(await savedAt() === stamp, 'a star leaves Last modified alone')
await openList('/')
s = await star()
say(s.on === 'true' && s.icon === 'star-solid' && s.rail === 1, 'a reload keeps it', s)
await page.evaluate(() => [...document.querySelectorAll('aside.kol-home-rail .kol-nav-row')].find((e) => e.textContent.trim() === 'made before').click()); await wait(500)
say(await page.evaluate(() => location.pathname) === '/rack/patch/usr-before', 'a press on the rail opens that save', await page.evaluate(() => location.pathname))
await openList('/')
await page.click(STAR); await wait(200)
s = await star()
say(s.on === 'false' && s.icon === 'star' && s.rail === 0, 'a second press takes it out', s)
for (const [verb, n] of [['Star', 1], ['Unstar', 0]]) {
  await page.click('[data-file-row="usr-before"]', { button: 'right' }); await wait(300)
  const hit = await pick(verb); await wait(300)
  say(hit && await starred() === n, `the row's menu has ${verb}`, { hit, rail: await starred() })
}

/* 5.4: the icons kol-fxr's Home gives its Recents, Drafts and Settings (kol-fxr/src/editor/pages/Home.jsx, PLACES) */
for (const [label, name] of [['Recents', 'clock'], ['Saved', 'file'], ['Settings', 'settings-01']]) {
  const is = await iconIn('aside.kol-home-rail .kol-nav-row', label)
  say(is === name, `the rail's ${label} is ${name}`, is)
}

/* 6.2, Home's half: two buttons, each opening Create with its side */
for (const [side, label] of [['math', 'Math Rack'], ['raster', 'Raster Rack']]) {
  await page.goto(base, { waitUntil: 'networkidle0' })
  const text = await page.$eval(`[data-create-pill="${side}"]`, (el) => el.textContent.trim()).catch(() => null)
  const went = await page.evaluate((side) => {
    const to = [], push = history.pushState
    history.pushState = function (...a) { to.push(String(a[2])); return push.apply(this, a) }
    document.querySelector(`[data-create-pill="${side}"]`)?.click()
    return new Promise((r) => setTimeout(() => { history.pushState = push; r(to) }, 500))
  }, side)
  say(text === label && went[0]?.endsWith(`/create?side=${side}`), `${label} opens Create with side ${side}`, { text, went })
}

/* 5.13 and 5.6: both rails shut at the start, a key each opens and shuts them */
for (const path of ['/rack', '/stage', '/field', '/create']) {
  await page.goto(base + path, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-shell]')
  const rails = () => page.evaluate(() => ['left', 'right'].map((side) => document.querySelectorAll(`[data-shell] [data-rail="${side}"]`).length).join())
  const got = [await rails()]
  for (const key of ['[', '[', ']', ']']) { await page.keyboard.press(key); await wait(250); got.push(await rails()) }
  say(got.join(' ') === '0,0 1,0 0,0 0,1 0,0', `${path} loads with its rails shut, and [ and ] open and shut them`, got)
}

/* 5.6 in Docs: the same keys, and both rails stand open at the start there */
{
  await page.goto(`${base}/docs/modules/control`, { waitUntil: 'networkidle0' }); await page.waitForSelector('[data-docs-article]')
  const rails = () => page.evaluate(() => [!!document.querySelector('[data-docs-article] [data-nav-group]'), !!document.querySelector('[data-on-this-page]')].map(Number).join())
  const has = await rails(), got = []
  for (const key of ['[', '[', ']', ']']) { await page.keyboard.press(key); await wait(250); got.push(await rails()) }
  const r = has[2]
  say(has[0] === '1' && got.join(' ') === `0,${r} 1,${r} 1,0 1,${r}`, 'Docs opens and shuts its rails with [ and ]', { has, got })
}

/* 5.3: a save opened and left shows when, under Active in file, and a press on the head sorts by it */
{
  await openList('/saved')
  const before = (await rows()).find((r) => r.id === 'usr-before')
  await page.evaluate(() => { const r = document.querySelector('[data-file-row="usr-before"]'); r.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) })
  await page.waitForFunction(() => location.pathname === '/rack/patch/usr-before', { timeout: 5000 }).catch(() => {})
  await wait(600); await page.goBack(); await wait(600)
  if (!(await page.$('[data-file-row]'))) { await page.click('[aria-label="List view"]'); await page.waitForSelector('[data-file-row]') }
  const after = (await rows()).find((r) => r.id === 'usr-before')
  say(/second|just now|now/i.test(after?.active ?? ''), 'opening a save and coming back shows it under Active in file', { before: before?.active, after: after?.active })
  await page.evaluate(() => [...document.querySelectorAll('[data-file-list-header] button')].find((b) => b.textContent.trim() === 'Active in file')?.click()); await wait(300)
  say((await rows())[0]?.id === 'usr-before', 'a press on Active in file puts it first', (await rows()).slice(0, 2))
}

/* 5.12: the rack's output picture resizes from its edges, with no grip */
{
  await page.goto(`${base}/rack/preset/morph`, { waitUntil: 'networkidle0' }); await page.waitForSelector('[data-output-place]', { timeout: 5000 }).catch(() => {})
  await page.evaluate(() => localStorage.removeItem('monitor-output')); await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('[data-output-place]')
  await wait(600)
  const box = () => page.$eval('[data-output-place]', (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } })
  const a = await box(), mid = (a.t + a.b) / 2
  await page.mouse.move(a.r, mid); const cursor = await page.evaluate((x, y) => getComputedStyle(document.elementFromPoint(x, y)).cursor, a.r - 3, mid)
  await page.mouse.down(); await page.mouse.move(a.r + 60, mid, { steps: 5 }); await page.mouse.up(); await wait(200)
  const b = await box()
  say(!(await page.$('[data-output-place] [data-floating-grip]')) && cursor === 'ew-resize' && Math.abs(b.w - a.w - 60) < 2 && Math.abs(b.l - a.l) < 1.5 && Math.abs((b.w / b.h) / (a.w / a.h) - 1) < 0.01, 'the output picture resizes from its edge and keeps its shape, no grip', { a, b, cursor })
  await page.evaluate(() => localStorage.removeItem('monitor-output'))
}

/* 5.10: nothing pulls the page past its edges, and one column never scrolls another */
for (const path of ['/', '/rack', '/field', '/docs']) {
  await page.goto(base + path, { waitUntil: 'networkidle0' })
  const is = await page.evaluate(() => [document.documentElement, document.body].map((el) => getComputedStyle(el).overscrollBehavior))
  say(is.every((v) => v === 'none'), `${path}: html and body do not overscroll`, is)
}
await page.waitForSelector('[data-reader-text] h1')
await page.evaluate(() => { document.querySelector('[data-reader-text]').scrollTop = 40 })
const rail = await page.$eval('[data-docs-article] [data-rail="left"] [data-rail-body]', (el) => { const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, contain: getComputedStyle(el).overscrollBehavior } })
const text = await page.$eval('[data-reader-text]', (el) => ({ top: el.scrollTop, contain: getComputedStyle(el).overscrollBehavior }))
await page.mouse.move(rail.x, rail.y)
for (let i = 0; i < 12; i++) { await page.mouse.wheel({ deltaY: 2000 }); await wait(50) }
await wait(300)
const after = await page.evaluate(() => { const r = document.querySelector('[data-docs-article] [data-rail="left"] [data-rail-body]'); return { window: window.scrollY, text: document.querySelector('[data-reader-text]').scrollTop, end: r.scrollTop + r.clientHeight >= r.scrollHeight - 1 } })
say(rail.contain === 'contain' && text.contain === 'contain' && after.end && after.window === 0 && after.text === text.top, 'the docs rail scrolled past its end moves nothing else', { rail, text, after })

say(errors.length === 0, 'no page error', [...new Set(errors)].slice(0, 4))
console.log(`check-app: ${bad} bad`)
await context.close()
await browser.close()
process.exit(bad ? 1 : 0)
