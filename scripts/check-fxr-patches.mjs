/**
 * check-fxr-patches — a patch saved in kol-fxr opens here whole (`src/hooks/readPatch.js`).
 *   node scripts/check-fxr-patches.mjs
 *
 * `check-fxr-patches.json` was taken from kol-fxr's own code on 2026-12-29, before its rack left: the ports and the saved
 * values of its 59 modules, and its patches, each in the file its Home's Download writes.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { attachSides } from '../src/modules/sides.js'
import { VECTOR_FILES } from '../src/data/vectors.js'
import { readPatches } from '../src/hooks/readPatch.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { modules: theirs, files } = JSON.parse(readFileSync(join(root, 'scripts/check-fxr-patches.json'), 'utf8'))

/* Monitor's modules, read from the registry and each module's source, as `check-stages.js` reads them */
const registry = readFileSync(join(root, 'src/modules/registry.js'), 'utf8')
const from = Object.fromEntries([...registry.matchAll(/^import (\w+) from '\.\/(.+?)'/gm)].map((m) => [m[1], m[2]]))
const ours = {}
for (const m of registry.matchAll(/^ {2}(\w+): *\{ component: (\w+),[^\n]*?category: '([^']*)'/gm)) {
  const src = readFileSync(join(root, 'src/modules', from[m[2]]), 'utf8')
  const ports = (label) => {
    const at = src.indexOf(`${label}: {`)
    if (at < 0) return null
    let depth = 0, i = src.indexOf('{', at)
    const start = i
    for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}' && --depth === 0) break }
    return [...src.slice(start + 1, i).matchAll(/(\w+)\s*:\s*\{/g)].map((p) => p[1])
  }
  const divs = /const DIVS = \[([^\]]+)\]/.exec(src)?.[1].split(',').map((n) => `d${n.trim()}`)
  /* a picture module is made from a table (`src/raster/module.jsx`): its `ins` and `outs`, its `cv` knobs, its `m` inputs */
  const listed = (label) => [...(new RegExp(`^  ${label}: \\[(.*)\\],$`, 'm').exec(src)?.[1] ?? '').matchAll(/port: '(\w+)'/g)].map((p) => p[1])
  const knobs = [...src.matchAll(/key: '(\w+)'[^\n]*cv: true/g)].map((k) => k[1]), mods = Array.from({ length: +(/mods: (\d)/.exec(src)?.[1] ?? 0) }, (_, i) => `m${i + 1}`)
  ours[m[1]] = { category: m[3], inputs: ports('inputs') ?? [...listed('ins'), ...knobs, ...mods], outputs: ports('outputs') ?? divs ?? listed('outs'), reads: new Set([...src.matchAll(/init\?*\.(\w+)/g)].map((k) => k[1])) }
}
attachSides(ours)

/* 1. every module of theirs is here, with every port and every value it saves; Raster is the one that changed */
assert.equal(Object.keys(theirs).length, 59)
for (const [type, t] of Object.entries(theirs)) {
  if (type === 'raster') { assert.ok(!ours.raster); continue }
  assert.ok(ours[type], `${type}: no such module`)
  for (const p of t.inputs) assert.ok(ours[type].inputs.includes(p), `${type}: no input ${p}`)
  for (const p of t.outputs) assert.ok(ours[type].outputs.includes(p), `${type}: no output ${p}`)
  for (const k of t.state) assert.ok(ours[type].reads.has(k), `${type}: ${k} is saved there and not read here`)
}

/* 2. every patch of theirs comes in whole: rows, modules, places, values, cables, what is on, and its cover */
const read = (file, name = 'x.kol.json') => readPatches(JSON.stringify(file), name)
const mods = (p) => p.rows.flatMap((r) => r.modules)
for (const file of files) {
  const { spec } = file, was = spec.patch.data
  const { patches: [p], bad } = read(file)
  assert.deepEqual(bad, [])
  assert.equal(p.name, spec.name)
  assert.equal(p.cover, spec.thumb)
  assert.equal(p.savedAt, spec.updatedAt)
  assert.equal(p.createdAt, spec.savedAt)
  if (!mods(was).some((m) => m.type === 'raster')) { assert.deepEqual(p.data, was); assert.deepEqual(p.notes, [], p.name); continue }
  assert.equal(p.notes.length, 1)
  const type = new Map(mods(p.data).map((m) => [m.id, m.type]))
  for (const m of mods(was)) assert.ok(type.has(m.id), `${p.name}: ${m.id} is gone`)
  assert.ok(p.data.connections.length > was.connections.length)
  for (const c of p.data.connections) {
    assert.ok(ours[type.get(c.fromModuleId)].outputs.includes(c.fromPort), `${p.name}: no output ${c.fromPort}`)
    assert.ok(ours[type.get(c.toModuleId)].inputs.includes(c.toPort), `${p.name}: no input ${c.toPort}`)
  }
}

/* 3. Raster in each of its six modes, with all three cables: they all land on a port that is there */
for (const mode of ['fb', 'smr', 'blr', 'slit', 'dith', 'ascii']) {
  const cable = (fromModuleId, fromPort, toModuleId, toPort) => ({ fromModuleId, fromPort, toModuleId, toPort })
  const raw = { rows: [{ height: '3u', modules: [{ type: 'wireframe', id: 'w', offset: 0 }, { type: 'pen', id: 'p', offset: 8 }, { type: 'lfo', id: 'l', offset: 14 }, { type: 'raster', id: 'r', offset: 20, state: { mode, amt: 40, res: 30, fade: 60 } }] }], connections: [cable('w', 'out', 'r', 'in'), cable('p', 'out', 'r', 'pen'), cable('l', 'out', 'r', 'amt')], on: ['w', 'r'] }
  const { patches: [p] } = read(raw)
  const type = new Map(mods(p.data).map((m) => [m.id, m.type]))
  assert.equal(p.data.connections.length, 4, mode)
  for (const c of p.data.connections) assert.ok(ours[type.get(c.toModuleId)].inputs.includes(c.toPort), `${mode}: no input ${c.toPort} on ${type.get(c.toModuleId)}`)
  assert.equal(p.data.on.length, 3)
}

/* 4. fxr's Download for Monitor: every patch with its older versions, each a patch of its own, dated */
{
  const [a, b] = files.map((f) => f.spec)
  const old = { ...a, updatedAt: a.updatedAt - 9e5, patch: { ...a.patch, data: { ...a.patch.data, caseHp: 84 } } }
  const { patches, bad, fxr } = readPatches(JSON.stringify({ page: 'kol-fxr-patches', version: 1, files: [
    { spec: { ...a, tags: ['blue'], note: 'For the wall' }, versions: [{ id: '1', at: old.updatedAt, recordedAt: a.updatedAt, item: old }, { at: old.updatedAt, item: { mode: 'monitor' } }] },
    { spec: b }, { spec: { name: 'A drawing', mode: 'editor', layers: [] } }] }))
  assert.equal(patches.length, 2)
  assert.equal(fxr, true)
  assert.deepEqual([patches[0].tags, patches[0].note], [['blue'], 'For the wall'])
  assert.equal(patches[0].versions.length, 1)
  assert.equal(patches[0].versions[0].data.caseHp, 84)
  assert.equal(patches[0].versions[0].savedAt, old.updatedAt)
  assert.match(patches[0].versions[0].name, new RegExp(`^${a.name} \\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d$`))
  assert.equal(bad.length, 2)
  assert.equal(bad[1], 'A drawing')
}

/* 5. a file renamed on fxr's Home keeps the new name; an Export with no name takes the file's; an old stage stays one */
{
  const f = structuredClone(files[1])
  f.spec.name = 'Renamed'
  const p = read(f).patches[0]
  assert.deepEqual([p.name, p.data.name], ['Renamed', 'Renamed'])
  assert.equal(readPatches('{"connections":[]}', 'my patch.json').patches[0].name, 'my patch')
  assert.ok(!readPatches('{"connections":[]}').fxr)
  f.spec.patch.kind = 'stage'
  assert.equal(read(f).patches[0].kind, 'stage')
  assert.equal(read({ ...files[1].spec.patch.data, tap: { module: 'a', port: 'out' } }).patches[0].kind, 'stage')
}

/* 6. what cannot be read is said, and stays in the data */
{
  const raw = { name: 'Odd', rows: [{ height: '1u', modules: [{ type: 'laser', id: 'z1', offset: 0, state: { hue: 3 } }, { type: 'svg', id: 's1', offset: 4, state: { scale: 50, currentName: 'my-logo' } }, { type: 'svg', id: 's2', offset: 14, state: { currentName: VECTOR_FILES[0] } }] }], connections: [{ fromModuleId: 'gone', fromPort: 'out', toModuleId: 's1', toPort: 'scl' }] }
  const { patches: [p] } = read(raw)
  assert.equal(p.notes.length, 3)
  assert.match(p.notes[0], /laser/)
  assert.match(p.notes[1], /^1 cable leads/)
  assert.match(p.notes[2], /my-logo/)
  assert.deepEqual(p.data, raw)
}

/* 7. anything else is refused, in words */
for (const [text, says] of [['nope', /isn't a Monitor patch/], ['null', /isn't a Monitor patch/], ['{"a":1}', /isn't a Monitor patch/], ['{"rows":[{}]}', /isn't a Monitor patch/],
  ['{"page":"kol-design-editor","version":1,"spec":{"mode":"editor","layers":[]}}', /isn't a Monitor patch/], [JSON.stringify({ ...files[0], version: 2 }), /newer fxr/]]) assert.throws(() => readPatches(text), says, text)

console.log(`fxr patches: ${Object.keys(theirs).length} modules, ${files.length} patches, ok`)
