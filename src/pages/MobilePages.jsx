// MobilePages — Home and Files on mobile (kol-ds-ui plan 2026-12-29, 6.2): KOL's `MobileHome` and `MobileFiles` over
// the data the desk's Home and Library read. Start is the two racks and Recents the newest saves; Files is the saves
// and the Library as two tabs, at the addresses they have on the desk. A patch opens in Work (`PatchPage.jsx`).
import { useLocation, useNavigate } from 'react-router-dom'
import { Input } from '@kolkrabbi/kol-component'
import { MobileFiles, MobileHome } from '@kolkrabbi/kol-shell'
import { useFrame } from '../chassis/AppFrame.jsx'
import { getLibraryApi, useLibrarySession } from '../hooks/librarySync.js'
import { savedPath, useOpenedTimes } from '../hooks/useLibraryStore'
import { Tour, useHomeProps, useSignIn } from './HomePage'
import { newestFirst, rowOf, shippedType, useSavedListing, useSavedVerbs, useShippedListing, useShippedVerbs } from './files.jsx'
import { useShipped } from './shipped'

const RECENT_FILES = 12
/* a stage opens on the Stage, a patch in Work */
const workPath = (f) => (f.kind === 'stage' ? savedPath(f) : `/patch/${f.id}`)
const shippedPath = (f) => (f.kind === 'stage' ? `/stage/${f.src}` : `/patch/${f.id}`)

export function MobileHomePage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const frame = useFrame()
  const session = useLibrarySession()
  const { home, walkthrough } = useHomeProps()
  const verbs = useSavedVerbs(home)
  const sign = useSignIn()
  const open = (f) => navigate(workPath(f))
  const signedIn = session || !getLibraryApi()
  return (
    <>
      <MobileHome user={signedIn ? { name: 'Monitor' } : undefined} onAvatar={signedIn ? () => frame.openSettings() : sign.open}
        sections={[
          { title: 'Start', presses: home.actions.filter((a) => a.id !== 'import') },
          { title: 'Recents', files: newestFirst(home.files).slice(0, RECENT_FILES).map((f) => rowOf(f, f.fileType)), onOpen: (r) => open(r.file), menu: (r) => verbs.menu(r.file, { open }) },
        ]} />
      {verbs.rail}
      {sign.window}
      {state?.walkthrough && (
        <div className="fixed inset-0 z-50 bg-surface-primary"><Tour steps={walkthrough} onClose={() => navigate('/', { replace: true })} /></div>
      )}
    </>
  )
}

const TABS = { files: '/saved', library: '/library' }

export function MobileFilesPage({ tab }) {
  const navigate = useNavigate()
  const { find } = useFrame()
  const { home } = useHomeProps()
  const saved = useSavedListing(home.files, useOpenedTimes(), Infinity, true)
  const savedVerbs = useSavedVerbs(home)
  const shipped = useShipped()
  const library = useShippedListing(shipped.patches)
  const libraryVerbs = useShippedVerbs(shipped)
  const openSaved = (f) => navigate(workPath(f))
  const openShipped = (f) => navigate(shippedPath(f))
  return (
    <>
      <MobileFiles value={tab} onChange={(t) => navigate(TABS[t], { replace: true })}
        under={<Input aria-label="Search" placeholder="Search" {...find.bar} />}
        tabs={[
          { value: 'files', label: 'My files', controls: saved.controls, files: saved.files.map((f) => rowOf(f, f.fileType)), onOpen: (r) => openSaved(r.file), menu: (r) => savedVerbs.menu(r.file, { open: openSaved }) },
          { value: 'library', label: 'Library', controls: library.controls, files: library.files.map((f) => rowOf(f, shippedType(f))), onOpen: (r) => openShipped(r.file), menu: (r) => libraryVerbs.menu(r.file, { open: openShipped }) },
        ]} />
      {savedVerbs.rail}
      {libraryVerbs.rail}
    </>
  )
}
