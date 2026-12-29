// check.mjs — `pnpm check`: the checks whose files changed since each last passed. The browser checks share one dev
// server and one headless Chrome, both started here and stopped here; with none to run, neither starts.
//   pnpm check              what changed      pnpm check --list       what would run, and nothing runs
//   pnpm check app stage    these by name     pnpm check --all        everything (his to ask for)
// READS says which files each check covers. A check with no record on this machine is recorded as it stands and not run.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { CHROME, CHROME_ARGS } from './_browser.mjs'

const PORT = 5199
const base = `http://127.0.0.1:${PORT}`
const started = Date.now()
const results = []

const ENGINE = ['src/modules/registry.js', 'src/modules/math', 'src/modules/generators', 'src/modules/control', 'src/modules/display', 'src/hooks/signals.js', 'src/hooks/clockSync.js', 'src/hooks/trigLut.js', 'src/hooks/useCanvasLoop.js']
const RASTER = ['src/raster', 'src/modules/raster']
const READS = {
  lint: ['src', 'scripts', 'eslint.config.js'],
  stages: ['src/data/stages.js', 'src/modules/registry.js', 'scripts/check-stages.js'],
  inks: ['src/modules', 'scripts/check-module-inks.mjs'],
  'library merge': ['src/hooks/mergeLibrary.js', 'scripts/check-library-merge.mjs'],
  'fxr patches': ['src/hooks/readPatch.js', 'src/hooks/importPatches.js', 'src/hooks/migratePatch.js', 'src/modules/registry.js', 'scripts/check-fxr-patches.mjs', 'scripts/check-fxr-patches.json'],
  'docs data': ['src/docs', 'src/data/patches.js', 'src/modules/registry.js'],
  'draw alpha': ['src/modules/display/drawSignal.js', 'scripts/check-drawsignal-alpha.mjs'],
  presets: [...ENGINE, ...RASTER, 'src/data/patches.js', 'src/hooks/migratePatch.js', 'scripts/check-presets.mjs', 'scripts/check-presets.baseline.txt'],
  raster: [...RASTER, 'scripts/check-raster.mjs'],
  'field bodies': ['src/field', 'src/modules/registry.js', 'scripts/check-bodies.mjs'],
  'docs site': ['src/docs', 'docs/documentation', 'scripts/check-docs-site.mjs'],
  app: ['src/App.jsx', 'src/chassis', 'src/pages', 'src/walkthrough', 'scripts/check-app.mjs', 'kol-shell'],
  stage: ['src/stage', 'src/pages/StagePage.jsx', 'scripts/check-stage.mjs', 'kol-hardware'],
  'rack kind': ['src/rack', 'src/pages/CreatePage.jsx', 'src/hooks/usePatchFile.js', 'src/hooks/useLibraryStore.js', 'src/hooks/usePatchRouting.jsx', 'src/modules/registry.js', 'src/modules/utility', 'scripts/check-rack-kind.mjs'],
  'slit-echo': ['src/modules/display/SlitEchoModule.jsx', 'src/raster/engine', 'scripts/capture-slit-echo.mjs', 'scripts/capture-slit-echo.before.json'],
}
const STAMP = 'node_modules/.cache/monitor-check.json'
const args = process.argv.slice(2), all = args.includes('--all')
const named = args.filter((a) => !a.startsWith('--')).map((a) => a.replace(/-/g, ' ')).map((a) => (a === 'slit echo' ? 'slit-echo' : a))
for (const n of named) if (!READS[n]) { console.error(`no check called "${n}". One of: ${Object.keys(READS).join(', ')}`); process.exit(1) }
const kept = existsSync(STAMP) ? JSON.parse(readFileSync(STAMP, 'utf8')) : {}
const stateOf = (name) => {
  const hash = createHash('sha1')
  const add = (p) => {
    if (p.startsWith('kol-')) return hash.update(p + JSON.parse(readFileSync(`node_modules/@kolkrabbi/${p}/package.json`, 'utf8')).version)
    if (!existsSync(p)) throw new Error(`READS of "${name}" names ${p}, which is not there`)
    if (statSync(p).isDirectory()) for (const f of readdirSync(p).sort()) { if (!f.startsWith('.')) add(`${p}/${f}`) }
    else hash.update(p).update(readFileSync(p))
  }
  READS[name].forEach(add)
  return hash.digest('hex')
}
const now = Object.fromEntries(Object.keys(READS).map((n) => [n, stateOf(n)]))
const keep = () => { mkdirSync('node_modules/.cache', { recursive: true }); writeFileSync(STAMP, JSON.stringify(kept, null, 1)) }
const fresh = all || named.length ? [] : Object.keys(READS).filter((n) => !kept[n])
const due = new Set(named.length ? named : Object.keys(READS).filter((n) => all || (kept[n] && kept[n] !== now[n])))
if (args.includes('--list')) { console.log(due.size ? `would run: ${[...due].join(', ')}` : 'nothing to run'); process.exit(0) }
for (const n of fresh) kept[n] = now[n]
if (fresh.length) { keep(); console.log(`no record here yet, recorded and NOT run: ${fresh.join(', ')}`) }
if (!due.size) { console.log('pnpm check: nothing a check covers has changed since it last passed'); process.exit(0) }

async function run(name, cmd, args, env = {}) {
  if (!due.has(name)) return
  const t = Date.now()
  const child = spawn(cmd, args, { env: { ...process.env, ...env } })
  let text = ''
  child.stdout.on('data', (d) => { text += d })
  child.stderr.on('data', (d) => { text += d })
  const status = await new Promise((done) => child.on('close', done))
  const out = text.trim().split('\n')
  const ok = status === 0
  results.push({ name, ok })
  if (ok) { kept[name] = now[name]; keep() }
  console.log(`${ok ? 'ok  ' : 'BAD '} ${name}  ${((Date.now() - t) / 1000).toFixed(1)}s  ${out.at(-1) ?? ''}`)
  if (!ok) console.log(out.slice(-25).map((l) => '      ' + l).join('\n'))
}

await run('lint', 'node_modules/.bin/eslint', ['.'])
await run('stages', 'node', ['scripts/check-stages.js'])
await run('inks', 'node', ['scripts/check-module-inks.mjs'])
await run('library merge', 'node', ['scripts/check-library-merge.mjs'])
await run('fxr patches', 'node', ['scripts/check-fxr-patches.mjs'])
await run('docs data', 'node', ['src/docs/modules.check.mjs'])
await run('draw alpha', 'node', ['scripts/check-drawsignal-alpha.mjs'])

const BROWSER = ['presets', 'raster', 'field bodies', 'docs site', 'app', 'stage', 'rack kind', 'slit-echo']
if (BROWSER.some((n) => due.has(n))) {
const server = spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
let chrome = null
try {
  let up = false
  for (let i = 0; i < 120 && !up; i++) {
    up = await fetch(base).then((r) => r.ok, () => false)
    if (!up) await new Promise((r) => setTimeout(r, 250))
  }
  if (!up) throw new Error(`the dev server did not answer on ${base}`)
  /* launched here, then let go: a client that stays attached holds every new tab paused until it answers */
  const browser = await puppeteer.launch({ headless: true, executablePath: CHROME, args: CHROME_ARGS })
  chrome = browser.process()
  const env = { CHROME_WS: browser.wsEndpoint() }
  await browser.disconnect()
  await run('presets', 'node', ['scripts/check-presets.mjs', base, '--against', 'scripts/check-presets.baseline.txt'], env)
  await run('raster', 'node', ['scripts/check-raster.mjs', base], env)
  await run('field bodies', 'node', ['scripts/check-bodies.mjs', base], env)
  await run('docs site', 'node', ['scripts/check-docs-site.mjs', base], env)
  await run('app', 'node', ['scripts/check-app.mjs', base], env)
  await run('stage', 'node', ['scripts/check-stage.mjs', base], env)
  await run('rack kind', 'node', ['scripts/check-rack-kind.mjs', base], env)
  await run('slit-echo', 'node', ['scripts/capture-slit-echo.mjs', base, '--against', 'scripts/capture-slit-echo.before.json'], env)
} catch (e) {
  results.push({ name: 'browser pass', ok: false })
  console.log('BAD  browser pass  ' + e.message)
} finally {
  chrome?.kill()
  server.kill()
}
}

const bad = results.filter((r) => !r.ok)
console.log(`\npnpm check: ${results.length} checks, ${bad.length} bad${bad.length ? ' (' + bad.map((r) => r.name).join(', ') + ')' : ''}; ${((Date.now() - started) / 1000).toFixed(0)}s`)
process.exit(bad.length ? 1 : 0)
