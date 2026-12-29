import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { BrowserTopBar, CatalogHome, CatalogFrame, CatalogSearch, PhonePage, PhoneRow, WalkthroughPanel, WindowSignIn } from '@kolkrabbi/kol-shell'
import { Button, FileTable, Menu, formatSize, useModal } from '@kolkrabbi/kol-component'
import { IconLoader } from '@kolkrabbi/kol-icons'
import HomeRail from '../chassis/HomeRail.jsx'
import { useFrame } from '../chassis/AppFrame.jsx'
import { signInLibrary, UnauthorizedError } from '../hooks/librarySync.js'
import { patches } from '../data/patches'
import { Illustration } from '../walkthrough'
import { useLibrary, addToLibrary, renameInLibrary, removeFromLibrary, editSaved, savedPath, toggleStar, useOpenedTimes } from '../hooks/useLibraryStore'
import { MARKS, fileType, patchImages, typeTile } from './shipped'
import { useSavedListing, useSavedVerbs } from './files.jsx'
import { MobileFilesPage, MobileHomePage } from './MobilePages.jsx'
import { downloadPatch } from '../hooks/usePatchFile'
import { importPatches } from '../hooks/importPatches'

/**
 * HomePage — `/` and `/saved`. `useHomeProps()` is the DATA: the library's saves as files, every verb, and the
 * walkthrough's steps. The screen itself is at the foot of this file: kol-shell's `CatalogHome` beside KOL's
 * `HomeRail`, as the Chassis draws Home (plan 22, 2026-12-26; before that kol-shell's `AppStudio` drew `HubHome`).
 */

/* a link inside a sentence: KOL's text Button at the sentence's own size, as kol-shell's WindowSignIn sets its inline link */
const INLINE = 'h-auto! border-0! p-0! [font:inherit]! tracking-[inherit]! underline'

const WALKTHROUGH_STEPS = [
  {
    title: '1. Build',
    svg: 'build',
    text: ['Add rows to your case and pick modules from the workbench. Use the icons in the bottom-right corner to add 1U/3U rows and set HP width.', 'Filter and search modules by category, or name your case with the edit button.'],
  },
  {
    title: '2. Patch',
    svg: 'patch',
    text: ['Click an output jack, then click an input jack — a cable connects them and signals flow.', 'Press C to lock cables, O to toggle cable visibility, D to clear the display.'],
  },
  {
    title: '3. Modulate',
    svg: 'modulate',
    text: ['Patch an LFO or envelope into any CV jack to animate parameters.', 'Sync modules to a shared Clock source for internal rhythm.'],
  },
  {
    title: '4. Watch',
    svg: 'watch',
    text: ['Your signal appears on display modules — Monitor, Scope, Console, Output.', 'Patch a Pen module into the pen input to control stroke, dash, and opacity of the signal vector.'],
  },
  {
    title: '5. Record & Save',
    svg: 'record',
    text: [
      'The Recorder module captures .webm video. Set resolution (720p–4K), frame rate (30/60fps), aspect ratio (1:1, 16:9, 9:16, and more), and duration before recording.',
      <>Convert with <Button variant="text" href="https://formulae.brew.sh/formula/ffmpeg" target="_blank" rel="noopener noreferrer" className={INLINE}>ffmpeg</Button>: ffmpeg -i render.webm output.mp4 — or use a transcoder app like <Button variant="text" href="https://handbrake.fr" target="_blank" rel="noopener noreferrer" className={INLINE}>HandBrake</Button>.</>,
      'Export your patch as a JSON file from the Patch module or the sidebar. Import it later to restore your rack, modules, connections, and settings.',
    ],
  },
  {
    title: 'Get Started',
    actions: true,
  },
]

const PRESET_NAMES = Object.keys(patches).filter(k => k !== 'ref' && k !== 'empty')

/* a save (the library — plan 13 W7) as a file. Its pictures (plan 16 W8): what it stores, else a seeded starter's
   output + rack, else the old single `thumb`; the cover and the back are picks from them, else the first two —
   and with nothing at all, the empty case's frame. The mark names the kind (W7.2). */
const saveFile = (item) => {
  const p = item.data
  const images = item.images ?? (item.seedOf ? patchImages(item.seedOf) : item.thumb ? [{ id: 'output', src: item.thumb, label: 'Output' }] : [])
  return {
    id: item.id,
    name: item.name,
    kind: item.kind ?? 'patch',
    fileType: fileType(item.kind, p),
    type: 'patches',
    tags: item.tags ?? [],
    note: item.note,
    updatedAt: item.updatedAt ?? item.savedAt,
    createdAt: item.createdAt ?? item.savedAt,
    bytes: new Blob([JSON.stringify(p)]).size,
    images,
    cover: item.cover ?? item.thumb ?? images[0]?.src ?? '/previews/patches/empty.png',
    back: item.back !== undefined ? item.back : images[1]?.src,
    details: [
      { label: 'Modules', value: p.rows?.reduce((n, r) => n + (r.modules?.length || 0), 0) || 0 },
      { label: 'Connections', value: p.connections?.length || 0 },
    ],
  }
}

const TAGS = [...new Set(PRESET_NAMES.flatMap(n => patches[n].tags || []))]
/* TYPE stacks as a narrow column (`stack`), TAGS wraps beside it — the DS's own group shapes; Type is exclusive */
export const FILTER_GROUPS = [
  { label: 'Type', key: 'type', values: ['envelope', 'effects', 'patches'], stack: true, exclusive: true },
  { label: 'Tags', key: 'tags', values: TAGS },
]

/* HOME IS A DATA CONTRACT: the library's saves as files — the Hub draws the cards and picks RECENT (the 12
   newest) and SAVED (all). Signed in or not — signed out is a user with a local library (seeded with the
   starters), sign-in only syncs it (user 2026-10-18). A new rack is Math or Raster, the two action buttons (plan 28, 6.2). */
export function useHomeProps() {
  const navigate = useNavigate()
  const modal = useModal()
  const library = useLibrary()
  /* ids AND save stamps: a picked cover or an added image (editSaved) re-stamps its save, so the card follows */
  const key = library.map((e) => `${e.id}:${e.savedAt}`).join()
  const [files, setFiles] = useState(() => library.map(saveFile))
  /* re-seed when the library's ids change — during render, React's "adjust state on a prop change", not an effect */
  // ponytail: a Duplicate or Delete re-seeds from the library, so session-only tags and notes on other files reset then; lifts when the store carries tags
  const [seeded, setSeeded] = useState(key)
  if (seeded !== key) { setSeeded(key); setFiles(library.map(saveFile)) }
  const entry = (id) => library.find((e) => e.id === id)
  const edit = (id, patch) => setFiles((fs) => fs.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  const walkthrough = WALKTHROUGH_STEPS.map(s => s.actions
    /* the Get started actions as DATA: the Hub draws the DS Buttons and closes the walkthrough before each handler */
    ? { ...s, actions: [{ label: 'Create Rack', onClick: () => navigate('/create') }, { label: 'Browse Library', onClick: () => navigate('/library') }] }
    : {
        title: s.title,
        text: Array.isArray(s.text) ? s.text : [s.text],
        illustration: (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="text-fg-48">
            <Illustration name={s.svg} />
          </div>
        ),
      })

  const home = {
    files: files.map((f) => ({ ...f, starred: !!entry(f.id)?.starred })),
    onOpen: (f) => navigate(savedPath(f)),
    onDownload: (f) => { const e = entry(f.id); downloadPatch(e.data, e.name) },
    onRename: (f, name) => { renameInLibrary(f.id, name); edit(f.id, { name, updatedAt: Date.now() }) },
    onDuplicate: (f) => { const e = entry(f.id); addToLibrary({ ...e.data, name: `${e.name} copy` }, { kind: e.kind, images: f.images }) },
    onRemove: (f) => removeFromLibrary(f.id),
    onStar: (f) => toggleStar(f.id),
    onTags: (f, tags) => edit(f.id, { tags }),
    onNote: (f, note) => edit(f.id, { note }),
    /* the File Rail's pictures (FileRailImages): the whole list on add/remove; Cover and Back are picks, null clears */
    onImages: (f, images) => editSaved(f.id, { images }),
    onCover: (f, src) => editSaved(f.id, { cover: src }),
    onBack: (f, src) => editSaved(f.id, { back: src }),
    filterGroups: FILTER_GROUPS,
    actions: [
      /* patch files, Monitor's own and fxr's: one opens, several are listed under Saved */
      { id: 'import', label: 'Import', icon: 'upload', onClick: async () => { const made = await importPatches(modal); if (made.length) navigate(made.length === 1 ? savedPath(made[0]) : '/saved') } },
      { id: 'math', label: 'Math Rack', icon: MARKS.math.icon, onClick: () => navigate('/create?side=math') },
      { id: 'raster', label: 'Raster Rack', icon: MARKS.raster.icon, onClick: () => navigate('/create?side=raster') },
    ],
  }
  return { home, walkthrough }
}


/* THE HOME SCREEN (plan 22 W2): the Chassis's Home, kol-shell's `CatalogHome` beside KOL's `HomeRail`, in place of
   the Studio's `HubHome`. The saves are the files: Recents is the twelve newest, Saved is all of them. A double press
   opens a file; its verbs are on the right-click menu. */
const RECENT_FILES = 12
const nav = (navigate) => ({ back: window.history.state?.idx > 0 ? () => navigate(-1) : undefined, forward: () => navigate(1) })

/* the sign-in window: `open()` shows it, `window` is what to draw */
export function useSignIn() {
  const [signing, setSigning] = useState(false)
  const modal = useModal()
  const signIn = async ({ password }) => {
    try {
      const n = await signInLibrary(password)
      setSigning(false)
      await modal.alert(`Signed in. ${n} ${n === 1 ? 'save' : 'saves'} in the library; saves now sync, and Media is in the rail.`)
    } catch (e) {
      throw new Error(e instanceof UnauthorizedError ? 'Wrong password. Still local only.' : `Sign in failed: ${e?.message || e}`, { cause: e })
    }
  }
  return {
    open: () => setSigning(true),
    window: signing && (
      <WindowSignIn title="Sign in" okLabel="Sign in" fields={[{ id: 'password', placeholder: 'Password', type: 'password', autoComplete: 'current-password' }]}
        onSubmit={signIn} onClose={() => setSigning(false)} />
    ),
  }
}

/* the walkthrough over the page; a step's action closes it first */
export const Tour = ({ steps, onClose }) => (
  <WalkthroughPanel steps={steps.map((s) => (s.actions ? { ...s, actions: s.actions.map((a) => ({ ...a, onClick: () => { onClose(); a.onClick() } })) } : s))} iconComponent={IconLoader} onClose={onClose} />
)

/* Home's rail with the two things it opens: the walkthrough over the page, and the sign-in window */
export function HomeFrame({ children, walkthrough }) {
  const [touring, setTouring] = useState(false)
  const sign = useSignIn()
  return (
    <div className="h-full">
      <CatalogFrame sidebar={<HomeRail onSignIn={sign.open} onWalkthrough={walkthrough ? () => setTouring(true) : undefined} />}>
        {touring
          ? <div className="relative min-h-0 flex-1"><Tour steps={walkthrough} onClose={() => setTouring(false)} /></div>
          : children}
      </CatalogFrame>
      {sign.window}
    </div>
  )
}

function DeskHome({ view }) {
  const navigate = useNavigate()
  const modal = useModal()
  const { home, walkthrough } = useHomeProps()
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null)
  /* the listing's filters, order and view, as fxr's Home hands them to KOL's browse controls */
  const [layout, setLayout] = useState('list')
  const opened = useOpenedTimes()
  const { files, controls } = useSavedListing(home.files, opened, view === 'recent' ? RECENT_FILES : undefined)
  const verbs = useSavedVerbs(home)
  /* a save as the file card's record: its cover as the picture, its kind as the mark */
  const cards = files.map((f) => ({ id: f.id, name: f.name, thumb: f.cover, mark: MARKS[f.fileType], icon: typeTile(f.fileType), modified: f.updatedAt, created: f.createdAt, active: opened[f.id], starred: f.starred, kind: f.kind, file: f }))
  const of = (card) => card.file
  return (
    <HomeFrame walkthrough={walkthrough}>
      <CatalogHome
        topBar={<BrowserTopBar nav={nav(navigate)} crumbs={[view === 'recent' ? 'Recents' : 'Saved']}
          actions={home.actions.map((a) => <Button key={a.id} size="md" radius="full" onClick={a.onClick} data-create-pill={a.id}>{a.label}</Button>)} />}
        listTop
        controls={{ ...controls, onView: setLayout }}
        view={layout}
        list={(v) => <FileTable rows={cards.map((c) => ({ ...c, size: formatSize(c.file.bytes) }))} sort={controls.sort.value} onSort={controls.sort.onChange} {...v} />}
        cards={cards}
        cardProps={{
          onOpen: (card) => home.onOpen(of(card)),
          onDownload: (card) => home.onDownload(of(card)),
          onStar: (card) => home.onStar(of(card)),
          onSettings: (card) => verbs.openFile(card.id),
          onMenu: (card, e) => setMenu({ card, at: { x: e.clientX, y: e.clientY } }),
        }}
        selected={selected} onSelect={setSelected} scope={view}
        onDelete={async (ids) => { const hit = cards.filter((c) => ids.includes(c.id)); if (hit.length && await modal.confirm(`Delete ${hit.length === 1 ? `"${hit[0].name}"` : `${hit.length} files`}?`)) hit.forEach((c) => home.onRemove(of(c))) }}
      />
      <Menu aria-label="File" open={!!menu} anchor={menu?.at} onClose={() => setMenu(null)} onSelect={(r) => { setMenu(null); r.run() }} groups={verbs.menu(menu?.card.file, { open: home.onOpen })} />
      {verbs.rail}
    </HomeFrame>
  )
}

/* on mobile Home is KOL's `MobileHome` and Saved is Files' first tab (`MobilePages.jsx`) */
export default function HomePage({ view = 'recent' }) {
  const { phone } = useFrame()
  if (!phone) return <DeskHome view={view} />
  return view === 'saved' ? <MobileFilesPage tab="files" /> : <MobileHomePage />
}

/* a result on mobile is the row the Library draws: its tile, its name over its kind */
const rowsOf = (openItem) => (items) => (
  <div className="flex flex-col">
    {items.map((i) => <PhoneRow key={i.id} title={i.title} sub={i.kind} onClick={() => openItem(i)} lead={i.type ? typeTile(i.type) : <span className="flex text-oq-64"><IconLoader name={i.icon} size={24} /></span>} />)}
  </div>
)

/* SEARCH RESULTS, a place on Home (plan 22, 4.1): the one model's results in the canvas */
export function SearchPage() {
  const navigate = useNavigate()
  const { find, openItem, phone } = useFrame()
  useLocation()
  const results = (
    <CatalogSearch {...find.results} defaultView="list" onOpen={openItem} flow={phone} listing={phone ? rowsOf(openItem) : undefined}
      columns={[{ header: 'Name', render: (i) => i.title }, { header: 'Kind', render: (i) => i.kind }]} />
  )
  if (phone) return <div className="fixed inset-0 bg-surface-secondary"><PhonePage title="Search results">{results}</PhonePage></div>
  return (
    <HomeFrame>
      <BrowserTopBar nav={nav(navigate)} crumbs={['Search results']} />
      {results}
    </HomeFrame>
  )
}
