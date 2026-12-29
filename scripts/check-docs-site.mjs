// check-docs-site.mjs (plans 23 and 25): every doc has one address and opens with no error inside the app frame, in
// the UI's type, with no raw `[[` and nothing unresolved; the old module and patch addresses land on their page and
// heading; a phone gets the page alone. Plan 28, 5.5, 5.7, 5.8, 5.9 and 5.17: every module has its page, its picture and
// its Insert, a group's page its cards, the rail its section folders, and nothing in the app calls a module a file.
// Needs a dev server: `node scripts/check-docs-site.mjs [url]`. Headless.
import { readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openBrowser } from './_browser.mjs'

const base = process.argv.slice(2).find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const files = []
const walk = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.md')) files.push(p.slice(root.length)) } }
walk(join(root, 'docs/documentation'))

const browser = await openBrowser()
let errors = [], page
/* a tab that loads some 25 pages in a row reaches 1 GB, Chrome drops its process and the check waits on nothing: a fresh tab now and then */
const freshTab = async () => {
  const old = page
  page = await browser.newPage(); await page.setViewport({ width: 1440, height: 1000 })
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
  await old?.close()
}
await freshTab()
let bad = 0
const say = (ok, what, detail = '') => { if (!ok) bad++; if (!ok || process.argv.includes('--all')) console.log(`${ok ? 'ok  ' : 'BAD '} ${what}${detail ? '  ' + JSON.stringify(detail) : ''}`) }

await page.goto(`${base}/docs`, { waitUntil: 'networkidle0' })
const { routes, groups, first } = await page.evaluate(async () => { const c = await import('/src/docs/content.js'); return { routes: c.ALL.map((p) => [p.file, p.route]), groups: c.GROUPS.map((g) => g.title), first: c.RAIL[0].route } })
say(routes.length === files.length && new Set(routes.map(([, r]) => r)).size === routes.length, `every file under docs/documentation has one address: ${routes.length} files`, { files: files.length, addresses: new Set(routes.map(([, r]) => r)).size })
say(await page.evaluate(() => location.pathname) === first, `/docs opens the first page, ${first}`)
/* plan 25: Docs is a screen of the app, on DocsArticle, in the UI's own type */
await page.goto(`${base}/docs/patches/raster`, { waitUntil: 'networkidle0' })
/* the folders start shut but for the open page's (kol-shell's `foldersOpen="current"`), so each section is opened first */
await page.evaluate(async () => {
  const { SECTIONS } = await import('/src/docs/content.js')
  for (const [name] of SECTIONS) { const r = [...document.querySelectorAll('[data-docs-article] [data-nav-group] .kol-nav-row')].find((e) => e.querySelector('.truncate')?.textContent.trim() === name); if (r?.getAttribute('aria-expanded') === 'false') r.click() }
  await new Promise((r) => setTimeout(r, 300))
})
const look = await page.evaluate(() => {
  const fam = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).fontFamily : 'missing' }
  const rail = document.querySelector('[data-docs-article]')?.innerText ?? ''
  return {
    switcher: !!document.querySelector('[data-app-frame] [data-rail-switcher]'), article: !!document.querySelector('[data-app-frame] [data-docs-article]'),
    lit: [...document.querySelectorAll('[data-rail-switcher] [aria-current], [data-rail-switcher] [aria-selected=true], [data-rail-switcher] [aria-pressed=true]')].map((e) => (e.getAttribute('aria-label') || e.textContent).trim()),
    fonts: { rail: fam('[data-docs-article] nav button'), toc: fam('[data-on-this-page] a'), text: fam('[data-docs-article] article p'), code: fam('[data-docs-article] article code') },
    rail,
  }
})
say(look.switcher && look.article, 'Docs stands inside the app frame, the switcher beside it', look)
say(look.lit.includes('Docs'), 'the Docs slot is the lit one', look.lit)
say(!/mono/i.test(look.fonts.rail + look.fonts.toc + look.fonts.text) && /mono/i.test(look.fonts.code), 'only code is mono', look.fonts)
say(groups.every((g) => look.rail.includes(g)), `the rail lists every group: ${groups.length}`, groups.filter((g) => !look.rail.includes(g)))
let raw = 0, opened = 0, lost = 0, unlisted = 0
for (const [i, [file, route]] of routes.entries()) {
  if (i % 10 === 0) await freshTab()
  errors = []
  await page.goto(base + route, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(`[data-docs-article="${route}"] h1`, { timeout: 8000 }).catch(() => {})
  const text = await page.evaluate(() => document.querySelector('[data-docs-article] article')?.innerText ?? '')
  const unresolved = await page.evaluate(() => [...document.querySelectorAll('[data-unresolved]')].map((e) => e.dataset.unresolved))
  if (unresolved.length) lost++
  const ok = text.length > 40 && !errors.length && !unresolved.length && await page.evaluate((r) => location.pathname === r, route)
  if (ok) opened++
  // a wikilink left undrawn; `[[i,j]]` in a code sample is not one
  const wiki = /\[\[[\w ./#-]+(\\?\|[^\]]*)?\]\]/.test(text)
  if (wiki) raw++
  // plan 28, 5.5: a page with a heading under its title shows On this page (a card's name is not a heading of the text)
  const headed = await page.evaluate(() => [...document.querySelectorAll('[data-docs-article] article [data-markdown] :is(h2, h3, h4)')].some((h) => !h.closest('[data-module-cards]')))
  const list = !headed || await page.waitForSelector('[data-on-this-page] a', { visible: true, timeout: 2000 }).then(() => true, () => false)
  if (!list) unlisted++
  say(list, `${route} shows On this page`)
  say(ok && !wiki, `${route} opens`, { file, errors: errors.slice(0, 2), raw: wiki, unresolved })
}
console.log(`pages opened with 0 errors: ${opened} of ${routes.length}; pages showing a raw [[: ${raw}; pages with an unresolved link or block: ${lost}; pages with chapters and no On this page: ${unlisted}`)
for (const [from, want] of [['/library/module/clock', '/docs/modules/clock'], ['/library/module/lfo', '/docs/modules/lfo'], ['/library/module/tape', '/docs/modules/tape'], ['/library/patch/tape-loop', '/docs/patches/raster#tape-loop']]) {
  await page.goto(base + from, { waitUntil: 'networkidle0' })
  const at = await page.evaluate(() => location.pathname + location.hash)
  const block = await page.evaluate(() => document.querySelectorAll('[data-module-block], [data-patch-block]').length)
  say(at === want && block > 0, `${from} lands on ${want}`, { at, block })
}
/* plan 28, 5.7: one page a module, its picture, its ports, and an Insert that lands in Create with the module placed */
const modules = await page.evaluate(async () => {
  const { MODULE_DEFS } = await import('/src/modules/registry.js'), { ALL } = await import('/src/docs/content.js')
  return Object.entries(MODULE_DEFS).map(([type, def]) => ({
    type, group: def.category, pages: ALL.filter((p) => p.module === type).length, described: !!ALL.find((p) => p.module === type)?.description,
    ports: (def.controls ?? []).filter((c) => c.type === 'input' || c.type === 'output').map((c) => c.name),
  }))
})
let whole = 0
for (const [i, m] of modules.entries()) {
  if (i % 10 === 0) await freshTab()
  /* from Create's empty case, by a move inside the app: a load would bring back the default rack, whose rows are full */
  await page.goto(`${base}/create`, { waitUntil: 'domcontentloaded' })
  const empty = await page.waitForFunction(() => document.querySelector('[data-rack-view]') && !document.querySelector('[data-module-id]'), { timeout: 8000 }).then(() => true, () => false)
  await page.evaluate((to) => { const state = { idx: 1, key: 'check' }; history.pushState(state, '', to); dispatchEvent(new PopStateEvent('popstate', { state })) }, `/docs/modules/${m.type}`)
  await page.waitForSelector(`[data-module-block="${m.type}"]`, { timeout: 8000 }).catch(() => {})
  const picture = await page.waitForFunction(() => document.querySelector('[data-docs-article] article .kol-figure-image')?.naturalWidth > 0, { timeout: 4000 }).then(() => true, () => false)
  const missing = await page.evaluate((ports) => { const names = [...document.querySelectorAll('[data-module-block] td:nth-child(2)')].map((c) => c.textContent); return ports.filter((p) => !names.includes(p)) }, m.ports)
  await page.evaluate(() => [...document.querySelectorAll('[data-module-block] button')].find((b) => b.textContent.trim() === 'Insert')?.click())
  const placed = await page.waitForFunction(() => location.pathname === '/create' && document.querySelectorAll('[data-module-id]').length === 1, { timeout: 4000 }).then(() => true, () => false)
  const ok = m.pages === 1 && m.described && picture && !missing.length && placed
  if (ok) whole++
  say(ok, `/docs/modules/${m.type}: a page, a picture, a description, its ports, and Insert places it`, { ...m, picture, missing, empty, placed })
}
console.log(`modules with a whole page: ${whole} of ${modules.length}`)
/* a group's page is a card a module, and each opens its page */
for (const group of new Set(modules.map((m) => m.group))) {
  const want = modules.filter((m) => m.group === group).map((m) => m.type), lands = []
  await page.goto(`${base}/docs/modules/${group}`, { waitUntil: 'networkidle0' })
  const cards = await page.evaluate(() => [...document.querySelectorAll('[data-module-card]')].map((c) => c.dataset.moduleCard))
  for (const [i, type] of cards.entries()) {
    if (i % 10 === 0) await freshTab()
    await page.goto(`${base}/docs/modules/${group}`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector(`[data-module-card="${type}"]`, { timeout: 8000 }).catch(() => {})
    await page.evaluate((t) => document.querySelector(`[data-module-card="${t}"]`)?.click(), type)
    if (await page.waitForSelector(`[data-docs-article="/docs/modules/${type}"]`, { timeout: 4000 }).then(() => true, () => false)) lands.push(type)
  }
  say(cards.length === want.length && want.every((t) => lands.includes(t)), `/docs/modules/${group} shows a card a module and every card opens its page: ${want.length}`, { cards, lands })
}
/* plan 28, 5.5: a module's chapters are listed, and a press scrolls to one */
await page.setViewport({ width: 1440, height: 600 })
await page.goto(`${base}/docs/modules/clock`, { waitUntil: 'networkidle0' })
const chapters = await page.evaluate(async () => {
  const links = [...document.querySelectorAll('[data-on-this-page] a')], text = document.querySelector('[data-reader-text]')
  const before = text.scrollTop
  links.at(-1)?.click()
  await new Promise((r) => setTimeout(r, 600))
  return { names: links.map((a) => a.textContent.trim()), moved: text.scrollTop > before }
})
say(['What it does', 'Ports', 'Controls', 'How it works'].every((n) => chapters.names.includes(n)) && chapters.moved, 'Clock lists its chapters and a press scrolls to one', chapters)
/* plan 28, 5.8 and 5.9: the rail draws each section as a folder, and a folder he shut stays shut on another page */
const { sections, six } = await page.evaluate(async () => { const c = await import('/src/docs/content.js'); return { sections: c.SECTIONS.map(([name]) => name), six: c.SECTIONS[0][1].map(([, title]) => title).filter((t) => t !== 'Case') } })
const folders = () => page.evaluate(() => {
  const name = (g) => g.querySelector('.kol-nav-row .truncate')?.textContent.trim()
  return [...document.querySelectorAll('[data-docs-article] [data-nav-group]')].map((g) => ({ name: name(g), under: name(g.parentElement.closest('[data-nav-group]') ?? document.createElement('i')), open: g.querySelector('.kol-nav-row')?.getAttribute('aria-expanded') === 'true' }))
})
const press = (label, under) => page.evaluate((label, under) => {
  const name = (g) => g?.querySelector('.kol-nav-row .truncate')?.textContent.trim()
  const g = [...document.querySelectorAll('[data-docs-article] [data-nav-group]')].find((x) => name(x) === label && name(x.parentElement.closest('[data-nav-group]')) === under)
  g?.querySelector('.kol-nav-row').click()
}, label, under)
const drawn = await folders()
say(six.length === 6 && six.every((t) => drawn.some((f) => f.name === t && f.under === 'Modules')), 'the rail has a Modules folder holding the six groups', drawn.filter((f) => f.under === 'Modules'))
say(sections.every((s) => drawn.some((f) => f.name === s && f.under === 'Monitor')), `every section is in the rail by its name: ${sections.join(', ')}`, drawn.filter((f) => f.under === 'Monitor'))
const SHUT = ['Math', 'Generators', 'Display']
const openAt = (list) => list.filter((f) => f.under === 'Modules' && f.open).map((f) => f.name)
say(openAt(drawn).join() === 'Control', 'a page opens its own folder and no other', openAt(drawn))
/* opened by hand and shut again, so they are his */
for (let i = 0; i < 2; i++) for (const f of SHUT) await press(f, 'Modules')
await press('Utility', 'Modules'); await new Promise((r) => setTimeout(r, 200))
await page.evaluate(() => document.querySelector('[data-reader-text]').scrollTo(0, 400))
await press('Perf', 'Utility')
await page.waitForSelector('[data-docs-article="/docs/modules/perf"]', { timeout: 4000 }).catch(() => {})
await new Promise((r) => setTimeout(r, 300))
const after = { at: await page.evaluate(() => location.pathname), top: await page.evaluate(() => document.querySelector('[data-reader-text]').scrollTop), open: (await folders()).filter((f) => SHUT.includes(f.name) && f.under === 'Modules' && f.open).map((f) => f.name) }
say(after.at === '/docs/modules/perf' && after.top === 0 && !after.open.length, 'three folders shut stay shut on a page in a fourth, and the text is at its top', after)
await page.setViewport({ width: 1440, height: 1000 })
/* plan 28, 5.17: the Library is the patches alone, and a module is reached in the docs from the search and the rack */
await page.goto(`${base}/library`, { waitUntil: 'networkidle0' })
const library = await page.evaluate(async () => { const m = await import('/src/pages/shipped.jsx'), ids = [...m.SHIPPED_PATCHES, ...m.SHIPPED_STAGES].map((f) => f.id); return { tabs: document.querySelectorAll('[data-browser-main] [role=tab]').length, files: [...document.querySelectorAll('[data-browser-main] [data-file-row]')].map((r) => r.dataset.fileRow), ids } })
say(library.tabs === 0 && library.files.length > 0 && library.files.every((id) => library.ids.includes(id)), 'the Library has no tab row and only patches', library)
await page.keyboard.down('Meta'); await page.keyboard.press('k'); await page.keyboard.up('Meta')
await page.keyboard.type('waveshaper', { delay: 20 })
await new Promise((r) => setTimeout(r, 800))
await page.evaluate(() => [...document.querySelectorAll('[role=option]')].find((o) => /^Waveshaper\s*Module$/.test(o.textContent.trim()))?.click())
const found = await page.waitForSelector('[data-docs-article="/docs/modules/waveshaper"]', { timeout: 4000 }).then(() => true, () => false)
say(found, 'a module pressed in the search opens its docs page', await page.evaluate(() => location.pathname))
await page.goto(`${base}/rack/patch/tape-loop`, { waitUntil: 'networkidle0' })
await page.waitForSelector('[data-rack-view] [data-module-id]', { timeout: 8000 }).catch(() => {})
await page.evaluate(() => {
  const el = document.querySelector('[data-rack-view] [data-module-id]'), r = el?.getBoundingClientRect()
  el?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + 8, clientY: r.y + 8 }))
})
await new Promise((r) => setTimeout(r, 400))
await page.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find((o) => o.textContent.trim() === 'Open module page')?.click())
await page.waitForSelector('[data-module-block]', { timeout: 4000 }).catch(() => {})
const menu = await page.evaluate(() => ({ at: location.pathname, block: document.querySelector('[data-module-block]')?.dataset.moduleBlock }))
say(!!menu.block && menu.at === `/docs/modules/${menu.block}`, 'the rack\'s Open module page lands on the module\'s docs page', menu)
/* the app's search lists the docs, and reads them only when it opens (KOL's docs law, step 9) */
await page.goto(`${base}/library`, { waitUntil: 'networkidle0' })
const loaded = () => page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('/docs/documentation/')))
const before = await loaded()
await page.keyboard.down('Meta'); await page.keyboard.press('k'); await page.keyboard.up('Meta')
await page.keyboard.type('analog and tape', { delay: 20 })
await new Promise((r) => setTimeout(r, 800))
const listed = await page.evaluate(() => /Analog and tape/.test(document.body.innerText))
await page.keyboard.press('Escape')
say(!before && listed, 'the search lists a docs page, and no doc is loaded before it opens', { before, listed })
/* a phone: the page alone, and the round button opens the pages */
await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true })
await page.goto(`${base}/docs/patches/raster`, { waitUntil: 'networkidle0' })
const phone = await page.evaluate(async () => {
  const alone = !document.querySelector('[data-rail-switcher]') && !!document.querySelector('[data-docs-article]')
  document.querySelector('button[aria-label="On this page"]')?.click()
  await new Promise((r) => setTimeout(r, 400))
  return { alone, pages: document.querySelectorAll('[data-page]').length }
})
// plan 26, 1.3: a module's table is set in the UI type, port names included
await page.setViewport({ width: 1500, height: 1000 })
await page.goto(`${base}/docs/modules/slitEcho`, { waitUntil: 'networkidle0' }); await new Promise((r) => setTimeout(r, 600))
const blockMono = await page.evaluate(() => { let blocks = 0, mono = 0
  for (const b of document.querySelectorAll('section[data-module-block]')) { blocks++; for (const el of b.querySelectorAll('*')) if (!el.closest('code, pre, kbd') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && /mono/i.test(getComputedStyle(el).fontFamily)) mono++ }
  return { blocks, mono } })
say(blockMono.blocks > 0 && blockMono.mono === 0, 'no mono text in a module block', blockMono)
// plan 26, 1.2: the first paint is in the saved style and colours, or kolbox and classic when nothing is saved
const firstPaint = async (saved) => {
  const p = await browser.newPage()
  await p.evaluateOnNewDocument((saved) => {
    try { localStorage.removeItem('kol-style'); localStorage.removeItem('kol-colors'); for (const k in saved) localStorage.setItem(k, saved[k]) } catch { /* no storage before the page has an origin */ }
    window.__seen = []
    const note = () => { const h = document.documentElement; if (h) window.__seen.push(`${h.getAttribute('data-theme-variant')}/${h.getAttribute('data-theme-colors')}`) }
    new MutationObserver(note).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-theme-variant', 'data-theme-colors'] })
    requestAnimationFrame(note)
  }, saved)
  await p.goto(`${base}/library`, { waitUntil: 'networkidle0' }); await new Promise((r) => setTimeout(r, 400))
  const seen = await p.evaluate(() => [...new Set([...window.__seen, `${document.documentElement.getAttribute('data-theme-variant')}/${document.documentElement.getAttribute('data-theme-colors')}`])])
  // leave nothing saved: the checks after this one share the browser (`pnpm check`) and must see the app's own style
  await p.evaluate(() => { localStorage.removeItem('kol-style'); localStorage.removeItem('kol-colors') })
  await p.close()
  return seen
}
const fresh = await firstPaint({}), classic = await firstPaint({ 'kol-style': 'default', 'kol-colors': 'style' })
say(fresh.length === 1 && fresh[0] === 'kolbox/classic', 'nothing saved: kolbox and classic from the first frame', fresh)
say(classic.length === 1 && classic[0] === 'classic/null', 'Classic saved: classic from the first frame, no kolbox in between', classic)
say(phone.alone && phone.pages === routes.length, 'at 390 wide the page stands alone and the button opens every page', phone)
await browser.close()
console.log(`docs site: ${bad} bad`)
process.exit(bad ? 1 : 0)
