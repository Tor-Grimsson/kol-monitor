// check.mjs — `pnpm check`: every check, once. Lint and the static checks, then the five browser checks
// against one dev server and one headless Chrome, both started here and stopped here.
// The rule for when it runs is in .kol/llm-plan/README.md: once, when a plan closes.
import { spawn } from 'node:child_process'
import puppeteer from 'puppeteer-core'
import { CHROME, CHROME_ARGS } from './_browser.mjs'

const PORT = 5199
const base = `http://127.0.0.1:${PORT}`
const started = Date.now()
const results = []

async function run(name, cmd, args, env = {}) {
  const t = Date.now()
  const child = spawn(cmd, args, { env: { ...process.env, ...env } })
  let text = ''
  child.stdout.on('data', (d) => { text += d })
  child.stderr.on('data', (d) => { text += d })
  const status = await new Promise((done) => child.on('close', done))
  const out = text.trim().split('\n')
  const ok = status === 0
  results.push({ name, ok })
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

const bad = results.filter((r) => !r.ok)
console.log(`\npnpm check: ${results.length} checks, ${bad.length} bad${bad.length ? ' (' + bad.map((r) => r.name).join(', ') + ')' : ''}; Chrome launched 1 time; ${((Date.now() - started) / 1000).toFixed(0)}s`)
process.exit(bad.length ? 1 : 0)
