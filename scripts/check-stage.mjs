// check-stage.mjs — plan 28, the Stage: the rails start shut (5.13), a pinch zooms at the pointer (5.11), the monitor has
// no plate and its idle colour is the theme's (5.15), Stage CV docks in the module row and a fader press is the fader's
// alone (5.16). Run: node scripts/check-stage.mjs http://127.0.0.1:5189
import fs from 'node:fs'
import { openBrowser } from './_browser.mjs'
const base = process.argv.slice(2).find(a => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 1000 })
const errors = []; page.on('pageerror', e => errors.push(String(e.message).slice(0, 300))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
let bad = 0
const say = (ok, name, seen) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', name, seen === undefined ? '' : JSON.stringify(seen)) }
const wait = (ms) => new Promise(r => setTimeout(r, ms))
const open = async () => { await page.goto(`${base}/stage/tape`, { waitUntil: 'networkidle0' }); await wait(1500) }
const press = async (key) => { await page.keyboard.press(key); await wait(300) }
const box = (sel) => page.$eval(sel, el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } })
const near = (a, b, by) => Math.abs(a - b) <= by
const forget = () => page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('stage-cv-docked:')) localStorage.removeItem(k) })

await open(); await forget(); await open()

// ── 5.13 the rails start shut ──
const rails = () => page.evaluate(() => ({ left: !!document.querySelector('aside[data-rail="left"][aria-label="Stage"]'), right: !!document.querySelector('aside[data-rail="right"][aria-label="Stage settings"]') }))
let r = await rails(); say(!r.left && !r.right, '5.13 a fresh Stage draws neither rail', r)
await press('['); r = await rails(); say(r.left && !r.right, '5.13 [ draws the left rail', r)
await press('['); r = await rails(); say(!r.left && !r.right, '5.13 [ again shuts it', r)
await press(']'); r = await rails(); say(!r.left && r.right, '5.13 ] draws the right rail', r)
await press(']'); r = await rails(); say(!r.left && !r.right, '5.13 ] again shuts it', r)

// ── 5.11 the wheel ──
const board = () => page.$eval('[data-stage-dock]', el => ({ zoom: parseFloat(el.parentElement.style.zoom), pan: el.parentElement.style.transform }))
const wheel = async (at, deltaY, mods = {}, times = 1) => {
  await page.evaluate(({ at, deltaY, mods, times }) => { for (let i = 0; i < times; i++) document.elementFromPoint(at.x, at.y).dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y, deltaY, ...mods })) }, { at, deltaY, mods, times })
  await wait(200)
}
let m = await box('[data-stage-monitor]')
const at = { x: m.left + m.width * 0.8, y: m.top + m.height * 0.3 }
for (const [name, mods] of [['a pinch', { ctrlKey: true }], ['alt and wheel', { altKey: true }]]) {
  for (const deltaY of [-30, 45]) {
    const before = await board(), a = await box('[data-stage-monitor]'); await wheel(at, deltaY, mods, 3)
    const after = await board(), b = await box('[data-stage-monitor]')
    const off = Math.hypot(b.left + b.width * (at.x - a.left) / a.width - at.x, b.top + b.height * (at.y - a.top) / a.height - at.y)
    say((deltaY < 0 ? after.zoom > before.zoom : after.zoom < before.zoom) && off < 2, `5.11 ${name} ${deltaY < 0 ? 'in' : 'out'} zooms, the point under the pointer stays`, { from: before.zoom, to: after.zoom, off })
  }
}
let was = await board(); await wheel(at, 60); let now = await board()
say(now.zoom === was.zoom && now.pan !== was.pan, '5.11 a plain wheel pans and does not zoom', { was, now })
await wheel(at, -200, { ctrlKey: true }, 10); now = await board(); say(now.zoom === 2.5, '5.11 the zoom stops at its most', now.zoom)
await wheel(at, 200, { ctrlKey: true }, 10); now = await board(); say(now.zoom === 0.1, '5.11 the zoom stops at its least', now.zoom)

// ── 5.15 the monitor ──
await open()
m = await page.evaluate(() => {
  const el = document.querySelector('[data-stage-monitor]'), screen = el.querySelector('[data-stage-screen]'), stop = document.querySelector('[data-stage-dock]').parentElement
  const a = el.getBoundingClientRect(), s = screen.getBoundingClientRect(), filled = []
  for (let n = screen.parentElement; n && n !== stop; n = n.parentElement) { const c = getComputedStyle(n); if (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none') filled.push(n.className) }
  const jacks = [...el.querySelectorAll('[data-jack-id]')].map(j => j.getBoundingClientRect())
  return { top: s.top - a.top, left: s.left - a.left, right: a.right - s.right, line: getComputedStyle(el).borderTopWidth, filled, jacks: jacks.map(j => Math.round(j.top)), under: jacks.every(j => j.top >= s.bottom) }
})
say(near(m.top, m.left, 1) && near(m.left, m.right, 1) && m.top > 0, '5.15 the space round the screen is equal', m)
say(!m.filled.length, '5.15 nothing between the board and the screen is filled', m.filled)
say(m.jacks.length === 2 && m.jacks[0] === m.jacks[1] && m.under, '5.15 both jacks stand in one row under the screen', m.jacks)
const typed = fs.readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter(f => /\.(jsx?|css)$/.test(f) && fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').includes('#1f1f1f'))
say(!typed.length, '5.15 no typed #1f1f1f in src', typed)
const idle = async (theme) => {
  await page.evaluate((t) => { document.documentElement.dataset.theme = t }, theme); await wait(400)
  return page.$eval('[data-stage-screen] canvas', c => [...c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data].join())
}
const dark = await idle('dark'), light = await idle('light')
say(dark === '0,0,0,255' && light !== dark, '5.15 the idle screen is black in dark and another colour in light', { dark, light })

// ── 5.16 Stage CV ──
await open()
const fader = () => page.$eval('[data-stage-cv]', el => {
  const track = [...el.querySelectorAll('div')].find(d => d.style.cursor === 'ns-resize'), cap = track.lastElementChild
  const t = track.getBoundingClientRect(), c = cap.getBoundingClientRect()
  return { value: cap.style.bottom, x: c.left + c.width / 2, y: c.top + c.height / 2, top: t.top, height: t.height }
})
const drag = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up(); await wait(200) }
const isDocked = () => page.evaluate(() => !!document.querySelector('[data-stage-dock] [data-stage-cv]'))
const faderOnly = async (name, up) => {
  const f = await fader(), p = await box('[data-stage-cv]'); await drag(f.x, f.y, 25, f.top + f.height * (1 - up) - f.y)
  const g = await fader(), q = await box('[data-stage-cv]')
  say(f.value !== g.value && near(p.left, q.left, 0.5) && near(p.top, q.top, 0.5), `5.16 ${name}: a drag on a fader moves the fader and not the module`, { from: f.value, to: g.value, moved: [q.left - p.left, q.top - p.top] })
}
say(await isDocked(), '5.16 Stage CV starts docked')
const row = await page.evaluate(() => {
  const cv = document.querySelector('[data-stage-dock] [data-stage-cv]'), last = cv?.previousElementSibling, before = last?.previousElementSibling
  if (!before) return null
  const [c, l, b] = [cv, last, before].map(el => el.getBoundingClientRect())
  return { last: !cv.nextElementSibling, gap: c.left - l.right, rowGap: l.left - b.right, top: c.top - l.top, bottom: c.bottom - l.bottom }
})
// the modules of the row stand 2 apart on the board, and Stage CV keeps that same gap
say(row?.last && near(row.gap, row.rowGap, 1) && near(row.top, 0, 1) && near(row.bottom, 0, 1), '5.16 docked, it is the last module of the row, at its height', row)
await faderOnly('docked', 0.6)
const kept = (await fader()).value
await press(']'); await page.click('[role="switch"][aria-label="Docked"]'); await wait(300)
say(!(await isDocked()) && !!(await page.$('[data-stage-cv]')), '5.16 the Docked switch undocks it')
say((await fader()).value === kept, '5.16 the faders keep their values when it undocks', { kept })
await open()
say(!(await isDocked()), '5.16 the switch survives a reload')
await faderOnly('undocked', 0.4)
const still = await box('[data-stage-cv]'); await drag(still.left + still.width / 2, still.bottom - 2, 60, 30)
const body = await box('[data-stage-cv]'); say(near(body.left, still.left, 0.5) && near(body.top, still.top, 0.5), '5.16 undocked, a drag on its body does not move it')
const bar = await box('[data-stage-cv-bar]'); await drag(bar.left + bar.width / 2, bar.top + bar.height / 2, 60, 30)
const moved = await box('[data-stage-cv]'); say(moved.left - body.left > 5 && moved.top - body.top > 3, '5.16 undocked, a drag on the name bar moves it', [moved.left - body.left, moved.top - body.top])
await press(']'); await page.click('[role="switch"][aria-label="Docked"]'); await wait(300)
say(await isDocked(), '5.16 the switch docks it again')
await forget()

// ── 5.12 resize from any edge or corner ──
await page.evaluate(() => sessionStorage.clear()); await open()
const HANDLES = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']
const onEdge = (r, h) => ({ x: h.includes('w') ? r.left : h.includes('e') ? r.right : r.left + r.width / 2, y: h.includes('n') ? r.top : h.includes('s') ? r.bottom : r.top + r.height * 0.6 })
const cursorAt = (p) => page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)).cursor, p)
const WANT = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' }
const resizes = async (name, sel, held, out = 24) => {
  const wrong = []
  for (const h of HANDLES) {
    const a = await box(sel), p = onEdge(a, h)
    for (const [dx, dy] of [[-5, -5], [5, 5]]) { const c = await cursorAt({ x: p.x + (/[ew]/.test(h) ? dx : 0), y: p.y + (/[ns]/.test(h) ? dy : 0) }); if (c !== WANT[h]) wrong.push(`${h} cursor ${c}`) }
    await drag(p.x, p.y, h.includes('w') ? out : h.includes('e') ? -out : 0, h.includes('n') ? out : h.includes('s') ? -out : 0)
    const b = await box(sel)
    // the side across from the one dragged stays; the dragged one follows the pointer (either way when the shape is held)
    if (/[ew]/.test(h) && !near(h.includes('w') ? a.right : a.left, h.includes('w') ? b.right : b.left, 1.5)) wrong.push(`${h} the side across moved`)
    if (/[ns]/.test(h) && !near(h.includes('n') ? a.bottom : a.top, h.includes('n') ? b.bottom : b.top, 1.5)) wrong.push(`${h} the side across moved`)
    if (near(a.width, b.width, 2) && near(a.height, b.height, 2)) wrong.push(`${h} no change`)
    if (held && Math.abs((b.width / b.height) / (a.width / a.height) - 1) > 0.01) wrong.push(`${h} the aspect changed`)
    if (!held && h.length === 1 && !(/[ew]/.test(h) ? near(a.width - b.width, out, 2) && near(a.height, b.height, 1) : near(a.height - b.height, out, 2) && near(a.width, b.width, 1))) wrong.push(`${h} does not follow the pointer: ${Math.round(a.width - b.width)}, ${Math.round(a.height - b.height)}`)
  }
  say(!wrong.length, `5.12 ${name}: eight edges and corners resize it, aspect ${held ? 'held' : 'free'}`, wrong)
}
const MONITOR = 'div:has(> [data-stage-monitor])', DOCK = '[data-stage-dock]'
say(!(await page.$('[data-stage] [data-floating-grip]')), '5.12 no grip is drawn on the Stage')
await resizes('the monitor', MONITOR, true)
await resizes('the module row', DOCK, true)
await press(']'); await page.click('[role="switch"][aria-label="Docked"]'); await press(']') // the rail shut again, or it covers what is resized
// Stage CV starts near its smallest: widened first, by its right edge with Shift held, which frees the shape
{ const a = await box('[data-stage-cv]'); await page.keyboard.down('Shift'); await drag(a.right, a.top + a.height * 0.6, 150, 0); await page.keyboard.up('Shift')
  const b = await box('[data-stage-cv]'); say(near(b.width - a.width, 150, 2) && near(a.height, b.height, 1), '5.12 Shift frees a held shape', [b.width - a.width, b.height - a.height]) }
await resizes('Stage CV', '[data-stage-cv]', true, 8)
await press(']'); await page.click('[role="switch"][aria-label="Keep aspect"]'); await press(']')
await resizes('the monitor', MONITOR, false)
await resizes('Stage CV', '[data-stage-cv]', false, 8)
await press(']'); await page.click('[role="switch"][aria-label="Keep aspect"]'); await page.click('[role="switch"][aria-label="Docked"]'); await wait(200)
await forget(); await page.evaluate(() => sessionStorage.clear())

const seen = [...new Set(errors)]
console.log('stage bad', bad, '| errors', seen.length, seen.slice(0, 4))
await browser.close()
process.exit(bad || seen.length ? 1 : 0)
