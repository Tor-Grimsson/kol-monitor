// files — a file's verbs, its File Rail and the lists, for the user's saves and for what the app ships. The desk's Home
// and Library, mobile's Home and Files, and mobile's Work (`PatchPage.jsx`) all open the same menu and the same Rail.
import { useState } from 'react'
import { RailFile, useModal } from '@kolkrabbi/kol-component'
import { MARKS, dataOf, fileType } from './shipped'

/** What a file is, under its name on mobile */
export const TYPE_WORDS = { math: 'Math Rack', raster: 'Raster Rack', stage: 'Stage' }
export const shippedType = (f) => fileType(f.kind, dataOf(f))

/** A file as a row of KOL's `MobileFileList` */
export const rowOf = (f, type) => ({ id: f.id, name: f.name, sub: TYPE_WORDS[type], cover: f.cover, glyph: MARKS[type].icon, starred: f.starred, file: f })

/** The user's saves: `home` is `useHomeProps()`'s. `menu(file, own)`: `own.open` adds Open, and `duplicate`, `download` and `removed` are a screen's own where the file is open. */
export function useSavedVerbs(home) {
  const modal = useModal()
  const [fileId, setFileId] = useState(null)
  const open = home.files.find((f) => f.id === fileId)
  const rename = async (f) => { const name = await modal.prompt('Rename', f.name); if (name && name !== f.name) home.onRename(f, name) }
  const remove = async (f, after) => { if (!(await modal.confirm(`Delete "${f.name}"?`))) return false; home.onRemove(f); after?.(); return true }
  const menu = (f, own = {}) => [
    [...(own.open ? [{ label: 'Open', run: () => own.open(f) }] : []), { label: 'File…', run: () => setFileId(f.id) }],
    [{ label: 'Rename', run: () => rename(f) }, { label: 'Duplicate', run: () => (own.duplicate ?? home.onDuplicate)(f) }, { label: 'Download', run: () => (own.download ?? home.onDownload)(f) }, { label: f?.starred ? 'Unstar' : 'Star', run: () => home.onStar(f) }],
    [{ label: 'Delete', run: () => remove(f, own.removed) }],
  ]
  /* a file's File rail (KOL's `RailFile`): its name, tags, note, pictures (with the cover and back picks) and details, and the same verbs */
  const rail = open && (
    <RailFile key={open.id} file={{ id: open.id, name: open.name, tags: open.tags, note: open.note, details: open.details, images: open.images, cover: open.cover, back: open.back }} onClose={() => setFileId(null)}
      onImages={(images) => home.onImages(open, images)} onCover={(src) => home.onCover(open, src)} onBack={(src) => home.onBack(open, src)}
      onRename={(name) => home.onRename(open, name)} onTags={(tags) => home.onTags(open, tags)} onNote={(text) => home.onNote(open, text)}
      onDownload={() => home.onDownload(open)} onDuplicate={() => home.onDuplicate(open)}
      onRemove={() => remove(open, () => setFileId(null))} />
  )
  return { menu, rail, openFile: setFileId }
}

/** What the app ships: `useShipped()`'s, whose `card(file)` holds a file's verbs. */
export function useShippedVerbs({ patches, card }) {
  const modal = useModal()
  const [fileId, setFileId] = useState(null)
  const open = patches.find((f) => f.id === fileId)
  const verbs = open && card(open)
  const rename = async (f) => { const name = await modal.prompt('Rename', f.name); if (name && name !== f.name) card(f).verbs.rename(name) }
  const remove = async (f, after) => { if (!(await modal.confirm(`Delete "${f.name}"?`))) return false; card(f).verbs.remove(); after?.(); return true }
  const menu = (f, own = {}) => [
    [...(own.open ? [{ label: 'Open', run: () => own.open(f) }] : []), { label: 'File…', run: () => setFileId(f.id) }],
    [{ label: 'Rename', run: () => rename(f) }, { label: 'Duplicate', run: () => (own.duplicate ? own.duplicate(f) : card(f).verbs.duplicate()) }, { label: 'Download', run: () => (own.download ? own.download(f) : card(f).download()) }],
    [{ label: 'Delete', run: () => remove(f, own.removed) }],
  ]
  const rail = open && (
    <RailFile key={open.id} file={{ id: open.id, name: open.name, tags: open.tags, note: open.note, details: open.details, ...(open.images ? { images: open.images, cover: open.cover, back: open.back } : null) }} onClose={() => setFileId(null)}
      onRename={verbs.verbs.rename} onTags={verbs.onTags} onNote={verbs.onNote}
      {...(open.images ? { onImages: verbs.onImages, onCover: verbs.onCover, onBack: verbs.onBack } : null)}
      onDownload={verbs.download} onDuplicate={verbs.verbs.duplicate}
      onRemove={() => remove(open, () => setFileId(null))} />
  )
  return { menu, rail, openFile: setFileId }
}

const pick = (id, label, all, value, onChange, values, name = (v) => v) => ({ id, label, value, onChange, options: [{ value: 'all', label: all }, ...values.map((v) => ({ value: v, label: name(v) }))] })

/** The Library's list with its filters and order */
export function useShippedListing(patches) {
  const [tag, setTag] = useState('all')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('modified')
  const uniq = (of) => [...new Set(patches.flatMap(of))].sort()
  const files = patches
    .filter((f) => (tag === 'all' || (f.tags ?? []).includes(tag)) && (type === 'all' || shippedType(f) === type))
    .sort(sort === 'name' ? (x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }) : (x, y) => (y.updatedAt ?? 0) - (x.updatedAt ?? 0))
  const controls = {
    filters: [pick('tags', 'Tags', 'All tags', tag, setTag, uniq((f) => f.tags ?? [])), pick('type', 'Type', 'All types', type, setType, uniq((f) => [shippedType(f)]), (k) => MARKS[k]?.label ?? k)],
    sort: { value: sort, options: [{ value: 'modified', label: 'Last modified' }, { value: 'name', label: 'Name' }], onChange: setSort },
  }
  return { files, controls }
}

/* the orders a save's own record gives; the files come newest first. Active in file is this browser's note, below */
const ORDERS = {
  modified: () => 0,
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
  created: (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
  size: (a, b) => b.bytes - a.bytes,
}
export const newestFirst = (files) => [...files].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))

/** The saves' list with its filters and order; `opened` is `useOpenedTimes()`, `only` how many of the newest it takes */
export function useSavedListing(saves, opened, only = Infinity, stars = false) {
  const [star, setStar] = useState('all')
  const [tag, setTag] = useState('all')
  const [kind, setKind] = useState('all')
  const [sort, setSort] = useState('modified')
  const pool = newestFirst(saves).slice(0, only)
  const tags = [...new Set(pool.flatMap((f) => f.tags ?? []))].sort()
  const kinds = [...new Set(pool.map((f) => f.fileType))]
  const files = pool
    .filter((f) => (tag === 'all' || (f.tags ?? []).includes(tag)) && (kind === 'all' || f.fileType === kind) && (star === 'all' || f.starred))
    .sort(ORDERS[sort] ?? ((a, b) => (opened[b.id] ?? 0) - (opened[a.id] ?? 0)))
  const controls = {
    filters: [
      ...(tags.length > 0 ? [pick('tags', 'Tags', 'All tags', tag, setTag, tags)] : []),
      pick('type', 'Type', 'All types', kind, setKind, kinds, (k) => MARKS[k]?.label ?? k),
      /* on mobile, where Home's rail and its Starred do not stand */
      ...(stars && (star !== 'all' || pool.some((f) => f.starred)) ? [pick('starred', 'Starred', 'All files', star, setStar, ['starred'], () => 'Starred')] : []),
    ],
    sort: { value: sort, options: [{ value: 'modified', label: 'Last modified' }, { value: 'created', label: 'Created' }, { value: 'active', label: 'Active in file' }, { value: 'size', label: 'Size' }, { value: 'name', label: 'Name' }], onChange: setSort },
  }
  return { files, controls }
}
