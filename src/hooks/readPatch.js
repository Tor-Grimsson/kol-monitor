// readPatch — a patch file's text → the patches in it. Three files are read:
//   Monitor's own Export, and fxr's (the same object): the patch, bare
//   fxr's Download of one patch (`<name>.kol.json`): { page: 'kol-design-editor', version: 1, spec }
//   fxr's Download for Monitor (`fxr-patches.kol.json`): { page: 'kol-fxr-patches', version: 1, files: [{ spec, versions }] },
//     every patch with its version history, a version being { at, recordedAt, item }
// `spec` and `item` are fxr's library file: { name, mode: 'monitor', thumb?, tags?, note?, savedAt, updatedAt,
//   patch: { kind, description, data } }, `data` being the object Export writes.
// Pure, so `scripts/check-fxr-patches.mjs` runs it without a browser. What a patch holds that Monitor cannot read is in
// its `notes`, in words; nothing is dropped unsaid.
import { migratePatch } from './migratePatch.js'
import { sideOf } from '../modules/sides.js'
import { VECTOR_FILES } from '../data/vectors.js'

const NOT = "That file isn't a Monitor patch."
const NEWER = "That file is from a newer fxr. Monitor can't read it."

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const isPatch = (d) => isObject(d) && (Array.isArray(d.rows) || Array.isArray(d.connections))
  && (d.rows ?? []).every((r) => isObject(r) && Array.isArray(r.modules) && r.modules.every((m) => typeof m?.type === 'string' && typeof m.id === 'string'))
  && (d.connections ?? []).every(isObject)

/* what of a patch, as it was saved, Monitor cannot give back as it was */
function notesOf(raw) {
  const modules = (raw.rows ?? []).flatMap((r) => r.modules)
  const ids = new Set(modules.map((m) => m.id))
  const notes = []
  const unknown = [...new Set(modules.map((m) => m.type).filter((t) => t !== 'raster' && !sideOf(t)))]
  if (unknown.length) notes.push(`Monitor has no module called ${unknown.join(', ')}. It is not drawn.`)
  if (modules.some((m) => m.type === 'raster')) notes.push('Raster is now Rasterize and an effect module. Check its look.')
  /* a bare list of cables has no modules to miss */
  const loose = raw.rows ? (raw.connections ?? []).filter((c) => !ids.has(c.fromModuleId) || !ids.has(c.toModuleId)).length : 0
  if (loose) notes.push(`${loose} ${loose === 1 ? 'cable leads' : 'cables lead'} to a module that is not in the patch.`)
  /* the SVG module saves the name alone, in fxr too */
  for (const m of modules) if (m.type === 'svg' && m.state?.currentName && !VECTOR_FILES.includes(m.state.currentName)) notes.push(`The SVG "${m.state.currentName}" is not in the file. Load it again.`)
  return notes
}

/* a stage's Export has no word for what it is, but it alone holds a `tap` */
const entry = (raw, name, rest) => ({ kind: isObject(raw.tap) ? 'stage' : 'patch', description: raw.description ?? '', versions: [], ...rest, name, notes: notesOf(raw), data: { ...migratePatch(raw), name } })

/* fxr's library file → a patch, or null. fxr's Home renames the file and not the patch in it, so the file's name is the name */
function fromSpec(spec, name) {
  const raw = spec?.mode === 'monitor' ? spec.patch?.data : null
  if (!isPatch(raw)) return null
  const savedAt = spec.updatedAt ?? spec.savedAt
  return entry(raw, name ?? (spec.name || raw.name || 'Untitled'), {
    kind: spec.patch.kind === 'stage' ? 'stage' : 'patch', description: spec.patch.description || raw.description || '',
    cover: spec.thumb, tags: spec.tags?.length ? spec.tags : undefined, note: spec.note || undefined, savedAt, createdAt: spec.savedAt ?? savedAt,
  })
}

const two = (n) => String(n).padStart(2, '0')
const stamp = (at) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}` }

/** → { patches, bad, fxr }: the patches, the names of what could not be read, and whether fxr's Home made the file. Throws, in words, when there is none. */
export function readPatches(text, fileName = '') {
  let file
  try { file = JSON.parse(text) } catch { throw new Error(NOT) }
  const called = fileName.replace(/(\.kol)?\.json$/i, '')
  if (!file?.page) {
    if (!isPatch(file)) throw new Error(NOT)
    return { patches: [entry(file, file.name || called || 'Untitled')], bad: [] }
  }
  const many = file.page === 'kol-fxr-patches'
  if (!many && (file.page !== 'kol-design-editor' || file.spec?.mode !== 'monitor')) throw new Error(NOT)
  if (file.version !== 1) throw new Error(NEWER)
  const files = many ? (Array.isArray(file.files) ? file.files : []) : [{ spec: { ...file.spec, name: file.spec.name || called } }]
  const patches = [], bad = []
  for (const f of files) {
    const patch = fromSpec(f?.spec)
    if (!patch) { bad.push(f?.spec?.name || 'Untitled'); continue }
    for (const v of f.versions ?? []) {
      const at = v?.at ?? v?.recordedAt
      const name = Number.isFinite(at) ? `${patch.name} ${stamp(at)}` : patch.name
      const old = fromSpec(v?.item, name)
      if (old) patch.versions.push({ ...old, savedAt: at ?? old.savedAt })
      else bad.push(name)
    }
    patches.push(patch)
  }
  if (!patches.length) throw new Error(NOT)
  return { patches, bad, fxr: true }
}
