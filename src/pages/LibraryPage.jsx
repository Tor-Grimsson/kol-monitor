import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrowserTopBar, CatalogHome } from '@kolkrabbi/kol-shell'
import { FileTable, Menu, RailFile, useModal } from '@kolkrabbi/kol-component'
import { HomeFrame } from './HomePage'
import { MARKS, dataOf, fileType, typeTile, useShipped } from './shipped'

/**
 * LibraryPage — `/library`, a place on Home (plan 22): what the app SHIPS (`shipped.jsx`), the patches and the
 * stages, on kol-shell's `CatalogHome` beside Home's rail, as Home draws the saves. A module is read in the docs (plan 28,
 * 5.17). The filters, the order and grid or list are KOL's browse controls. A double press opens a file's page;
 * its verbs are on the right-click menu and its File rail. Home's saves are not here (user 2026-10-24: Home is the
 * user's saves, the Library the system's). The page on `CatalogPage` is in `_local/retired/008-library-on-old-catalog/`.
 */
const nav = (navigate) => ({ back: window.history.state?.idx > 0 ? () => navigate(-1) : undefined, forward: () => navigate(1) })
const pick = (id, label, all, value, onChange, values, name = (v) => v) => ({ id, label, value, onChange, options: [{ value: 'all', label: all }, ...values.map((v) => ({ value: v, label: name(v) }))] })

export default function LibraryPage() {
  const navigate = useNavigate()
  const modal = useModal()
  const { patches, card } = useShipped()
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null)
  const [fileId, setFileId] = useState(null)
  const [tag, setTag] = useState('all')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('modified')
  const [layout, setLayout] = useState('list')
  const uniq = (of) => [...new Set(patches.flatMap(of))].sort()
  const typeOf = (f) => fileType(f.kind, dataOf(f))
  const files = patches
    .filter((f) => (tag === 'all' || (f.tags ?? []).includes(tag)) && (type === 'all' || typeOf(f) === type))
    .sort(sort === 'name' ? (x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }) : (x, y) => (y.updatedAt ?? 0) - (x.updatedAt ?? 0))
  const controls = {
    filters: [pick('tags', 'Tags', 'All tags', tag, setTag, uniq((f) => f.tags ?? [])), pick('type', 'Type', 'All types', type, setType, uniq((f) => [typeOf(f)]), (k) => MARKS[k]?.label ?? k)],
    sort: { value: sort, options: [{ value: 'modified', label: 'Last modified' }, { value: 'name', label: 'Name' }], onChange: setSort },
    onView: setLayout,
  }
  const cards = files.map((f) => ({ id: f.id, name: f.name, thumb: f.cover, mark: MARKS[typeOf(f)], icon: typeTile(typeOf(f)), modified: f.updatedAt, kind: f.kind, file: f }))
  /* a file's verbs, as `useShipped` hands them */
  const of = (c) => card(c.file)
  const open = patches.find((f) => f.id === fileId)
  const verbs = open && card(open)
  const rename = async (c) => { const name = await modal.prompt('Rename', c.name); if (name && name !== c.name) of(c).verbs.rename(name) }
  const remove = async (c) => { if (await modal.confirm(`Delete "${c.name}"?`)) of(c).verbs.remove() }
  return (
    <HomeFrame>
      <CatalogHome
        topBar={<BrowserTopBar nav={nav(navigate)} crumbs={['Library']} />}
        listTop
        controls={controls}
        view={layout}
        list={(v) => <FileTable rows={cards} sort={sort} {...v} />}
        cards={cards}
        cardProps={{
          onOpen: (c) => of(c).onClick(),
          onDownload: (c) => of(c).download(),
          onSettings: (c) => setFileId(c.id),
          onMenu: (c, e) => setMenu({ card: c, at: { x: e.clientX, y: e.clientY } }),
        }}
        selected={selected} onSelect={setSelected} scope="library"
        onDelete={async (ids) => { const hit = cards.filter((c) => ids.includes(c.id)); if (hit.length && await modal.confirm(`Delete ${hit.length === 1 ? `"${hit[0].name}"` : `${hit.length} files`}?`)) hit.forEach((c) => of(c).verbs.remove()) }}
      />
      <Menu aria-label="File" open={!!menu} anchor={menu?.at} onClose={() => setMenu(null)} onSelect={(r) => { const c = menu.card; setMenu(null); r.run(c) }}
        groups={[
          [{ label: 'Open', run: (c) => of(c).onClick() }, { label: 'File…', run: (c) => setFileId(c.id) }],
          [{ label: 'Rename', run: rename }, { label: 'Duplicate', run: (c) => of(c).verbs.duplicate() }, { label: 'Download', run: (c) => of(c).download() }],
          [{ label: 'Delete', run: remove }],
        ]} />
      {open && (
        <RailFile key={open.id} file={{ id: open.id, name: open.name, tags: open.tags, note: open.note, details: open.details, ...(open.images ? { images: open.images, cover: open.cover, back: open.back } : null) }} onClose={() => setFileId(null)}
          onRename={verbs.verbs.rename} onTags={verbs.onTags} onNote={verbs.onNote}
          {...(open.images ? { onImages: verbs.onImages, onCover: verbs.onCover, onBack: verbs.onBack } : null)}
          onDownload={verbs.download} onDuplicate={verbs.verbs.duplicate}
          onRemove={async () => { if (!(await modal.confirm(`Delete "${open.name}"?`))) return false; verbs.verbs.remove(); setFileId(null); return true }} />
      )}
    </HomeFrame>
  )
}
