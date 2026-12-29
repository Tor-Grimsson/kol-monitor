import { useEffect, useSyncExternalStore } from 'react'
import { patches } from '../data/patches'
import { pushSave, pushRemove } from './librarySync'
import { migratePatch } from './migratePatch'

/**
 * The library store — the user's saves, ONE localStorage list (plan 13 W7, 2026-10-15, kol-mirror's
 * store). Presets stay where they are (`src/data/patches.js`, `src/data/stages.js`, read-only); this
 * holds what Save makes — the Patch module's and the stage's (plan 16 W7). Every entry:
 *   { id: 'usr-…', kind: 'patch' | 'stage', name, description, savedAt, seedOf?, data,
 *     images?: [{ id, src, label? }], cover?, back?, createdAt?, starred?, starredAt?, tags?, note? }
 * `createdAt` is when it was first made; a save from before 2026-12-28 has none, read as its `savedAt`.
 * `tags` and `note` come with a patch brought in from a file (`addImported`).
 * `starredAt` is when the star last changed, on or off: the sync's stamp (`stampOf`).
 * `images` are the file's pictures (plan 16 W8, FileRailImages): the output frame Save captures, uploads;
 * `cover` / `back` are srcs picked from them (the card's front and its hover back). Synced whole — the
 * API stores the item as its `spec`. A save from before 2026-10-24 carries `thumb`: read as the cover.
 * `data` is `snapshotPatch`'s shape — the same object Export writes to disk, its `side` (math, raster, mixed) included. Ids are URL-safe
 * (`usr-<base36>`) because the rack loads one at `/rack/patch/<id>` and the API routes on it.
 */
const KEY = 'monitor-library'

/* the starters every user gets as their own files, signed in or not — Home's first SAVED */
export const STARTERS = ['init', 'morph', 'trail-spin', 'raster', 'slit-echo']

/* a save from before plan 28 may hold a Raster */
const migrated = (list) => list.map((i) => (i?.data ? { ...i, data: migratePatch(i.data) } : i))

function read() {
  try { const arr = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(arr) ? migrated(arr) : [] } catch { return [] }
}
let items = read()
const listeners = new Set()
/* `must`: write nothing and say so (false) when the browser has no room, instead of keeping it for the session alone */
function write(next, must = false) {
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { if (must) return false /* else quota — keep session state */ }
  items = next
  listeners.forEach((l) => l())
  return true
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
const getSnapshot = () => items

export const isSavedId = (id) => typeof id === 'string' && id.startsWith('usr-')

/* the screen a save opens on */
export const savedPath = (item) => (item.kind === 'stage' ? `/stage/${item.id}` : `/rack/patch/${item.id}`)

/* `thumb` (the output frame Save captured) becomes the first image and the cover */
export function addToLibrary(patch, { thumb, kind = 'patch', images } = {}) {
  const imgs = images ?? (thumb ? [{ id: 'output', src: thumb, label: 'Output' }] : [])
  const now = Date.now()
  const item = { id: `usr-${now.toString(36)}`, kind, name: patch.name || 'Untitled', description: patch.description || '', savedAt: now, createdAt: now, images: imgs, ...(imgs[0] && { cover: imgs[0].src }), data: patch }
  write([...items, item])
  pushSave(item)
  return item
}

/* PATCHES FROM A FILE (`readPatch.js`'s entries): each a save of its own, with its cover, tags, note and times. All of them
   or none: null when the browser has no room for them. An id is new here, so one file read twice makes two saves. */
export function addImported(entries) {
  const taken = new Set(items.map((i) => i.id))
  let at = Date.now()
  const newId = () => { let id; do id = `usr-${(at--).toString(36)}`; while (taken.has(id)); taken.add(id); return id }
  const now = Date.now()
  const made = entries.map(({ kind, name, description, cover, tags, note, savedAt = now, createdAt = savedAt, data }) => ({
    id: newId(), kind, name, description, savedAt, createdAt, images: cover ? [{ id: 'output', src: cover, label: 'Output' }] : [],
    ...(cover && { cover }), ...(tags && { tags }), ...(note && { note }), data,
  }))
  if (!write([...items, ...made], true)) return null
  made.forEach(pushSave)
  return made
}

export function renameInLibrary(id, name) {
  const next = items.map((i) => (i.id === id ? { ...i, name, data: { ...i.data, name } } : i))
  write(next)
  pushSave(next.find((i) => i.id === id))
}

export function removeFromLibrary(id) {
  write(items.filter((i) => i.id !== id))
  pushRemove(id)
}

/* THE FIRST FILES (kol-mirror, 2026-10-14): an account with no patch yet starts with copies of the
   starters as its OWN files — removable, exportable, synced. Stable ids, so two devices never seed twice. */
export function seedLibrary(names = STARTERS) {
  const now = Date.now()
  const copies = names.map((name, i) => ({
    id: `usr-seed-${name}`, kind: 'patch', name, description: patches[name].description || '', seedOf: name, savedAt: now - i, createdAt: now - i,
    data: { name, ...patches[name] },
  }))
  write([...items, ...copies])
  copies.forEach(pushSave)
  return copies
}

/* a save's pictures and its picks — `images`, `cover`, `back` (plan 16 W8); a data URL or a path, synced with the save */
export function editSaved(id, patch) {
  let changed = null
  write(items.map((i) => (i.id === id ? (changed = { ...i, ...patch, createdAt: i.createdAt ?? i.savedAt, savedAt: Date.now() }) : i)))
  if (changed) pushSave(changed)
}

/* the star, on or off: it syncs with the save and leaves its saved time alone */
export function toggleStar(id) {
  let changed = null
  write(items.map((i) => (i.id === id ? (changed = { ...i, starred: !i.starred, starredAt: Date.now() }) : i)))
  if (changed) pushSave(changed)
}

/* when a save was last open here: this browser's own note, not synced and not a change to the save. Stamped as it opens
   and as it closes, so Home reads the end of the visit. */
const OPENED = 'monitor-opened'
let opened = (() => { try { return JSON.parse(localStorage.getItem(OPENED)) ?? {} } catch { return {} } })()
function noteOpened(id) {
  opened = { ...opened, [id]: Date.now() }
  try { localStorage.setItem(OPENED, JSON.stringify(opened)) } catch { /* storage unavailable */ }
  listeners.forEach((l) => l())
}
export function useOpened(id) {
  useEffect(() => {
    if (!isSavedId(id)) return undefined
    const note = () => noteOpened(id)
    note()
    window.addEventListener('pagehide', note)
    return () => { window.removeEventListener('pagehide', note); note() }
  }, [id])
}
const getOpened = () => opened
/** id to when it was last open here */
export const useOpenedTimes = () => useSyncExternalStore(subscribe, getOpened)

export const findSaved = (id) => items.find((i) => i.id === id)

/* the sign-in merge (`librarySync.js`) reads the saves and writes the merged list back */
export const getSaved = () => items
export const replaceSaved = (next) => write(migrated(next))

/** The user's saved patches, oldest first. */
export const useLibrary = () => useSyncExternalStore(subscribe, getSnapshot)
