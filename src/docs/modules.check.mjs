// modules.check.mjs (plan 23, 6.3 and 6.4; plan 28, 5.7): the docs and the app name the same things. Every key in the
// registry has one page, <group>/<key>.md, titled its label, with its picture and exactly one ```block module fence;
// every group has one page with its ```block modules fence; every preset in patches.js has exactly one ```block patch
// fence. `node src/docs/modules.check.mjs`, or `pnpm check:docs`.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const registry = readFileSync(join(root, 'src/modules/registry.js'), 'utf8')
const defs = Object.fromEntries([...registry.matchAll(/^ {2}(\w+): *\{ component: \w+,[^\n]*?category: '([^']*)',[^\n]*?label: '([^']*)'/gm)].map((m) => [m[1], { group: m[2], label: m[3] }]))
const { patches } = await import(join(root, 'src/data/patches.js'))

const files = []
const walk = (dir) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.md')) files.push(p) } }
walk(join(root, 'docs/documentation'))

const COMPONENTS = 'docs/documentation/02-components'
const seen = { module: {}, modules: {}, patch: {} }
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const title = /^title: "?(.*?)"?$/m.exec(text)?.[1]
  let open = null
  for (const line of text.split('\n')) {
    /* a ```block module fence, its key on the line inside (the form MarkdownBody reads) */
    if (open) { (seen[open][line.trim()] ??= []).push({ file: file.slice(root.length + 1), title, text }); open = null; continue }
    open = /^```block (modules?|patch)\s*$/.exec(line)?.[1] ?? null
  }
}
const bad = []
for (const [key, { group, label }] of Object.entries(defs)) {
  const at = seen.module[key] ?? [], picture = `module-${key}.png`
  if (at.length !== 1) { bad.push(`module ${key}: ${at.length} blocks`); continue }
  const [page] = at
  if (page.file !== `${COMPONENTS}/${group}/${key}.md`) bad.push(`module ${key}: its page is ${page.file}, not ${COMPONENTS}/${group}/${key}.md`)
  if (page.title !== label) bad.push(`module ${key}: ${page.file} is titled "${page.title}", its label is "${label}"`)
  if (!/^description: .+$/m.test(page.text)) bad.push(`module ${key}: ${page.file} has no description`)
  if (!page.text.includes(`![[_assets/${picture}]]`)) bad.push(`module ${key}: ${page.file} does not embed ${picture}`)
  if (!existsSync(join(root, COMPONENTS, '_assets', picture))) bad.push(`module ${key}: no picture ${COMPONENTS}/_assets/${picture}`)
}
for (const group of new Set(Object.values(defs).map((d) => d.group))) {
  const at = seen.modules[group] ?? []
  if (at.length !== 1 || basename(at[0].file, '.md') !== group) bad.push(`group ${group}: ${at.length} blocks of cards, and they stand in ${at.map((p) => p.file).join(', ') || 'no page'}`)
}
for (const key of Object.keys(seen.module)) if (!defs[key]) bad.push(`module ${key}: a block for a module the registry does not have`)
for (const name of Object.keys(patches)) { const n = (seen.patch[name] ?? []).length; if (n !== 1) bad.push(`patch ${name}: ${n} blocks`) }
for (const name of Object.keys(seen.patch)) if (!patches[name]) bad.push(`patch ${name}: a block for a patch that is not in patches.js`)
/* the About text in Settings counts from the registry, never by hand (plan 24, 3.1) */
const about = readFileSync(join(root, 'src/pages/SettingsPage.jsx'), 'utf8')
if (/\b\d+ (modules|categories)\b/.test(about)) bad.push('SettingsPage.jsx: a module or category count written by hand')
if (!about.includes('Object.keys(MODULE_DEFS).length') || !about.includes('CATEGORIES.length')) bad.push('SettingsPage.jsx: the About text does not count from the registry')
for (const line of bad) console.log('BAD', line)
console.log(`docs check: ${Object.keys(defs).length} modules, ${Object.keys(patches).length} patches, ${bad.length} bad`)
process.exit(bad.length ? 1 : 0)
