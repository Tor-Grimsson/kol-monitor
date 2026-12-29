import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrowserTopBar, CatalogHome } from '@kolkrabbi/kol-shell'
import { FileTable, Menu, useModal } from '@kolkrabbi/kol-component'
import { HomeFrame } from './HomePage'
import { MARKS, typeTile, useShipped } from './shipped'
import { shippedType, useShippedListing, useShippedVerbs } from './files.jsx'
import { MobileFilesPage } from './MobilePages.jsx'
import { useFrame } from '../chassis/AppFrame.jsx'

/**
 * LibraryPage — `/library`, a place on Home (plan 22): what the app SHIPS (`shipped.jsx`), the patches and the
 * stages, on kol-shell's `CatalogHome` beside Home's rail, as Home draws the saves. A module is read in the docs (plan 28,
 * 5.17). The filters, the order and grid or list are KOL's browse controls. A double press opens a file's page;
 * its verbs are on the right-click menu and its File rail. Home's saves are not here (user 2026-10-24: Home is the
 * user's saves, the Library the system's). The page on `CatalogPage` is in `_local/retired/008-library-on-old-catalog/`.
 */
const nav = (navigate) => ({ back: window.history.state?.idx > 0 ? () => navigate(-1) : undefined, forward: () => navigate(1) })

function DeskLibrary() {
  const navigate = useNavigate()
  const modal = useModal()
  const shipped = useShipped()
  const { patches, card } = shipped
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null)
  const [layout, setLayout] = useState('list')
  const { files, controls } = useShippedListing(patches)
  const verbs = useShippedVerbs(shipped)
  const cards = files.map((f) => ({ id: f.id, name: f.name, thumb: f.cover, mark: MARKS[shippedType(f)], icon: typeTile(shippedType(f)), modified: f.updatedAt, kind: f.kind, file: f }))
  /* a file's verbs, as `useShipped` hands them */
  const of = (c) => card(c.file)
  return (
    <HomeFrame>
      <CatalogHome
        topBar={<BrowserTopBar nav={nav(navigate)} crumbs={['Library']} />}
        listTop
        controls={{ ...controls, onView: setLayout }}
        view={layout}
        list={(v) => <FileTable rows={cards} sort={controls.sort.value} {...v} />}
        cards={cards}
        cardProps={{
          onOpen: (c) => of(c).onClick(),
          onDownload: (c) => of(c).download(),
          onSettings: (c) => verbs.openFile(c.id),
          onMenu: (c, e) => setMenu({ card: c, at: { x: e.clientX, y: e.clientY } }),
        }}
        selected={selected} onSelect={setSelected} scope="library"
        onDelete={async (ids) => { const hit = cards.filter((c) => ids.includes(c.id)); if (hit.length && await modal.confirm(`Delete ${hit.length === 1 ? `"${hit[0].name}"` : `${hit.length} files`}?`)) hit.forEach((c) => of(c).verbs.remove()) }}
      />
      <Menu aria-label="File" open={!!menu} anchor={menu?.at} onClose={() => setMenu(null)} onSelect={(r) => { setMenu(null); r.run() }} groups={verbs.menu(menu?.card.file, { open: (f) => card(f).onClick() })} />
      {verbs.rail}
    </HomeFrame>
  )
}

/* on mobile the Library is Files' second tab (`MobilePages.jsx`) */
export default function LibraryPage() {
  const { phone } = useFrame()
  return phone ? <MobileFilesPage tab="library" /> : <DeskLibrary />
}
