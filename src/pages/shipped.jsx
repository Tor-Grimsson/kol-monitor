import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { downloadBlob, IconFrame } from '@kolkrabbi/kol-component'
import { patches } from '../data/patches'
import { stages, STAGE_KEYS } from '../data/stages'
import { patchSide } from '../modules/sides.js'

/**
 * shipped — WHAT THE APP SHIPS, as the Library's files (kol-ds-ui plan home-library-detail-one-card, 2026-10-24;
 * twin `kol-ds-ui/apps/rack-hub/src/pages/shipped.jsx`). Home is the user's saves; the Library is the shipped patches
 * and stages — system saves; a module is read in the docs (plan 28, 5.17) — and every one is THE card with every field and icon (user 2026-10-24:
 * *"EVERY CARD HAS THE SAME FIELDS AND ICONS … NON NEGOTIABLE"*): title · date · size · cover with download · cog
 * (the rail: Details, tags, note, Upload image) · trash. A card opens its page, `/library/patch/<id>`, never the rack.
 *
 * The verbs write THIS DEVICE's copy of the lists (`monitor-shipped` in localStorage, seeded from the constants when
 * absent): a shipped item the user deletes stays gone; the app's data files are untouched. `data` is never stored:
 * it is re-read from the source by `src` (the shipped id a duplicate came from).
 */
const SHIP_DATE = Date.parse('2026-10-19T12:00:00Z') /* the preset set's stamp — bump it when the set changes */
const DAY = 86400000
const KEY = 'monitor-shipped'
const titleOf = (name) => name.replace(/([A-Z])/g, ' $1').replace(/[-_]/g, ' ').trim()

/* THE KIND ON THE COVER (plan 16 W7.2, user 2026-10-24: "label stage like fxr labels different chromes"): the card's
   top-left mark, by the file's type: a math rack, a raster one (any that holds raster), or a stage. Home's saves wear the same. */
export const MARKS = {
  math: { icon: 'nav-rack', label: 'Math' },
  raster: { icon: 'dither-halftone', label: 'Raster' },
  stage: { icon: 'video', label: 'Stage' },
}
export const fileType = (kind, data) => (kind === 'stage' ? 'stage' : patchSide(data ?? {}) === 'math' ? 'math' : 'raster')
/* the type's colour tile on a row and a card, as fxr draws its kinds; IconFrame has no magenta key, so its fill is set */
const FILLS = { math: { color: 'blue' }, raster: { color: 'purple', style: { '--kol-icon-frame-fill': 'var(--kol-palette-magenta)' } }, stage: { color: 'orange' } }
export const typeTile = (type) => <IconFrame size="3xs" name={MARKS[type].icon} {...FILLS[type]} />
const counts = (src) => [{ label: 'Modules', value: src.rows?.reduce((n, r) => n + (r.modules?.length || 0), 0) || 0 }, { label: 'Connections', value: src.connections?.length || 0 }]

/* A PATCH'S PICTURES (plan 16 W8): the output frame in front, the rack it was built on behind (AppCardBackCover —
   the back shows on hover); both are the file's `images`, so the File Rail can open, swap or drop them */
export const patchImages = (name) => [
  { id: 'output', src: `/previews/patches/${name}.png`, label: 'Output' },
  { id: 'rack', src: `/previews/racks/${name}.png`, label: 'Rack' },
]

const PATCH_NAMES = Object.keys(patches).filter((k) => k !== 'ref' && k !== 'empty')
/* a shipped patch as a file — its cover is the patch's output capture, its back the rack */
export const SHIPPED_PATCHES = PATCH_NAMES.map((name, i) => {
  const src = patches[name]
  const images = patchImages(name)
  return {
    id: name, src: name, kind: 'patch', name: titleOf(name), type: src.type ?? 'patches', tags: src.tags ?? [],
    updatedAt: SHIP_DATE - i * DAY, bytes: new Blob([JSON.stringify(src)]).size, images, cover: images[0].src, back: images[1].src,
    details: counts(src),
  }
})
/* a shipped stage as a file (plan 16 W7.1) — no capture of its own yet, so the empty output frame is its cover */
export const SHIPPED_STAGES = STAGE_KEYS.map((key, i) => {
  const src = stages[key]
  return {
    id: `stage-${key}`, src: key, kind: 'stage', name: src.label, type: 'patches', tags: ['stage'],
    updatedAt: SHIP_DATE - i * DAY, bytes: new Blob([JSON.stringify(src)]).size, images: [], cover: '/previews/patches/empty.png',
    details: counts(src),
  }
})

/* THIS DEVICE'S COPY, MERGED WITH WHAT SHIPS (2026-10-24 — a device seeded before the stages, the backs and the
   images shipped never saw them): every stored file keeps its edits over the shipped fields it lacks; a shipped
   file the device never had is added; one the user deleted stays deleted (`removed`). */
const SHIPPED = [...SHIPPED_PATCHES, ...SHIPPED_STAGES]
function read() {
  let s = null
  try { s = JSON.parse(localStorage.getItem(KEY)) } catch { /* storage blocked or corrupt — the constants */ }
  if (!Array.isArray(s?.patches)) return { patches: SHIPPED, removed: [] }
  const removed = Array.isArray(s.removed) ? s.removed : []
  const byId = new Map(SHIPPED.map((f) => [f.id, f]))
  const kept = s.patches.map((f) => ({ ...(byId.get(f.id) ?? byId.get(f.src) ?? {}), ...f }))
  const have = new Set(kept.map((f) => f.id))
  /* `...s`: what an older version stored beside the patches is left as it is */
  return { ...s, patches: [...kept, ...SHIPPED.filter((f) => !have.has(f.id) && !removed.includes(f.id))], removed }
}
export const dataOf = (f) => (f.kind === 'stage' ? stages[f.src] : patches[f.src])

/* the shipped lists as this device's library, with every verb, and the ONE card both views draw */
export function useShipped() {
  const navigate = useNavigate()
  const [lists, setLists] = useState(read)
  const update = (fn) => setLists((l) => {
    const next = { ...l, patches: fn(l.patches) }
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* quota — keep session state */ }
    return next
  })
  const edit = (f, patch) => update((fs) => fs.map((x) => (x.id === f.id ? { ...x, ...patch } : x)))
  const card = (f) => ({
    key: f.id, title: f.name, date: f.updatedAt, size: f.bytes, media: f.cover, back: f.back, backReveal: 'flip-card', tags: f.tags, details: f.details,
    mark: MARKS[fileType(f.kind, dataOf(f))],
    onTags: (tags) => edit(f, { tags }),
    note: f.note, onNote: (note) => edit(f, { note }),
    /* the File Rail's pictures (FileRailImages): the whole list back on add/remove; Cover and Back are picks (null clears) */
    images: f.images, onImages: (images) => edit(f, { images }),
    onCover: (src) => edit(f, { cover: src }),
    onBack: (src) => edit(f, { back: src }),
    verbs: {
      rename: (name) => edit(f, { name, updatedAt: Date.now() }),
      duplicate: () => update((fs) => [{ ...f, id: `${f.id}-${Date.now().toString(36)}`, name: `${f.name} copy`, updatedAt: Date.now() }, ...fs]),
      remove: () => setLists((l) => {
        const next = { ...l, patches: l.patches.filter((x) => x.id !== f.id), removed: [...(l.removed ?? []), f.id] }
        try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* quota — keep session state */ }
        return next
      }),
    },
    download: () => downloadBlob(new Blob([JSON.stringify(dataOf(f), null, 2)], { type: 'application/json' }), `${f.name}.json`),
    onClick: () => navigate(f.kind === 'stage' ? `/stage/${f.src}` : `/library/patch/${f.src}`),
  })
  return { patches: lists.patches, card }
}
