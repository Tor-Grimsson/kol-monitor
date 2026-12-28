// check-presets.mjs — every preset, loaded in headless Chrome: its console errors and whether its picture is blank.
// Plan 23, 1.1. Needs a dev server: `pnpm dev`, then `node scripts/check-presets.mjs [url] [--save file] [--against file]`.
// `--save` writes the lines to a file (the baseline); `--against` compares this run with one and exits 1 on a difference.
import fs from 'node:fs'
import { openBrowser } from './_browser.mjs'

const args = process.argv.slice(2)
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1] }
const base = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:5189'
const browser = await openBrowser()
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 1000 })
let errors = []
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 120)))
page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_BLOCKED|net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 120)) })
await page.setRequestInterception(true)
page.on('request', (r) => (r.url().startsWith(base) || /^(data|blob):/.test(r.url()) ? r.continue() : r.abort()))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

await page.goto(base + '/rack', { waitUntil: 'networkidle0', timeout: 60000 })
const names = await page.evaluate(async () => Object.keys((await import('/src/data/patches.js')).patches))
const lines = []
for (const name of names) {
  errors = []
  await page.goto(`${base}/rack/preset/${encodeURIComponent(name)}`, { waitUntil: 'networkidle0', timeout: 60000 })
  await wait(400)
  await page.keyboard.press('m') // every module on: a preset loads with its modules off
  await wait(1200)
  // the picture: the corner frame's copy of the patch's display. Blank is one colour over the whole of it, in three reads.
  let lit = false, has = false
  for (let i = 0; i < 3 && !lit; i++) {
    const r = await page.evaluate(() => {
      const c = document.querySelector('[data-output-frame] canvas')
      if (!c || !c.width) return null
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      for (let k = 4; k < d.length; k += 4) if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 6) return true
      return false
    })
    if (r !== null) has = true
    lit = r === true
    if (!lit) await wait(500)
  }
  lines.push(`${name} | errors ${[...new Set(errors)].length} | ${!has ? 'no display' : lit ? 'picture' : 'blank'}`)
}
await browser.close()
const out = lines.join('\n') + '\n'
process.stdout.write(out)
console.log(`presets ${names.length}, with errors ${lines.filter((l) => !/errors 0 /.test(l)).length}, blank ${lines.filter((l) => /blank$/.test(l)).length}`)
if (flag('--save')) fs.writeFileSync(flag('--save'), out)
if (flag('--against')) {
  const was = fs.readFileSync(flag('--against'), 'utf8').trim().split('\n'), now = out.trim().split('\n')
  const diff = now.filter((l) => !was.includes(l)).concat(was.filter((l) => !now.some((n) => n.split(' | ')[0] === l.split(' | ')[0])).map((l) => 'gone: ' + l))
  console.log(diff.length ? `DIFFERS from baseline:\n${diff.join('\n')}` : 'same as baseline')
  if (diff.length) process.exit(1)
}
