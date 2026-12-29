import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import { ModalProvider } from '@kolkrabbi/kol-component'
import { setLibraryApi, useLibrarySession } from './hooks/librarySync.js'
import { RackProvider } from './hooks/useRackContext.jsx'
import VideoModulo from './rack/VideoModulo.jsx'
import HomePage, { SearchPage } from './pages/HomePage.jsx'
import AppFrame from './chassis/AppFrame.jsx'
import LibraryPage from './pages/LibraryPage.jsx'
import CreatePage from './pages/CreatePage.jsx'
import StagePage from './pages/StagePage.jsx'
import FieldPage from './field/FieldPage.jsx'
import PatchPage from './pages/PatchPage.jsx'

/* Where the saves sync to (`api/`, `monitor-api.kolkrabbi.io` — plan 13 W7). Unset — the `pnpm dev`
   default without `.env.local` — there is no Sign in and everything is localStorage, as before. */
setLibraryApi(import.meta.env.VITE_MONITOR_API)

/* the docs (plan 23, W6): /docs, a screen of the app, lazy with its reader; the old module and patch pages' addresses
   land on a module's page and a patch's heading */
const DocsPage = lazy(() => import('./docs/DocsPage.jsx'))
const DocRedirect = lazy(() => import('./docs/DocRedirect.jsx'))

/* localhost only (user 2026-10-17): the Dev rail page and the preview-capture target never ship */
const DevCapturePage = import.meta.env.DEV ? lazy(() => import('./pages/dev/DevCapturePage.jsx')) : null

/* The switcher's order, Home first: the sequence the ⌥ prefix walks (Settings is not in it) */
const NAV_PATHS = ['/', '/library', '/create', '/rack', '/stage', '/field']
const PREFIX_WINDOW_MS = 1200

/* ⌥ works BOTH ways (user, 2026-08-28): the chord ⌥+1, and tmux-style — tap ⌥ alone, let go,
   then press a digit. The Hub's `navKeys` does only the chord and listens on the same window, so
   it is OFF (`shell.navKeys: false`) and this replaces it.
   "Alone" is the whole trick: any other key, pointer or wheel between ⌥ down and ⌥ up means the
   user was reaching for ⌥-click knob reset or ⌥-wheel zoom, and nothing arms. Capture phase +
   stopImmediatePropagation so the consumed digit never also reaches the rack's 1–9 snap-view binding. */
function useAltPrefixNav(navigate) {
  useEffect(() => {
    let armed = false
    let alone = false
    let timer = null
    const disarm = () => { armed = false; clearTimeout(timer) }
    const busy = () => { alone = false; disarm() }

    const onKeyDown = (e) => {
      if (e.key === 'Alt') { if (!e.repeat) alone = true; return }
      /* BOTH forms fire: any non-Alt key ends the "alone" run, so a chord cannot also arm the
         prefix on the ⌥ release and navigate twice. */
      const chord = e.altKey && !e.metaKey && !e.ctrlKey
      alone = false
      if (!armed && !chord) return
      if (e.target.closest('input, textarea, [contenteditable]')) { disarm(); return }
      /* `code`, not `key`: on macOS ⌥+1 emits '¡', so the chord form has no digit in `e.key`. */
      const digit = /^Digit([1-9])$/.exec(e.code)
      disarm()
      if (!digit) return
      const n = Number(digit[1])
      if (n <= NAV_PATHS.length) {
        e.preventDefault()
        e.stopImmediatePropagation()
        navigate(NAV_PATHS[n - 1])
      }
    }
    const onKeyUp = (e) => {
      if (e.key !== 'Alt' || !alone) return
      alone = false
      armed = true
      clearTimeout(timer)
      timer = setTimeout(() => { armed = false }, PREFIX_WINDOW_MS)
    }

    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('pointerdown', busy)
    window.addEventListener('wheel', busy, { passive: true })
    window.addEventListener('blur', busy)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointerdown', busy)
      window.removeEventListener('wheel', busy)
      window.removeEventListener('blur', busy)
    }
  }, [navigate])
}

/**
 * Shell — the Chassis (plan 22, 2026-12-26), in place of kol-shell's `AppStudio`: `chassis/AppFrame.jsx` is the one
 * frame (the switcher, the main menu, Settings as a window, the overlays), Home and its places stand beside Home's
 * rail, and each working screen is `EditorShell docked`. The source is kol-ds-ui's
 * `docs/documentation/04-compositions/29-chassis.md`.
 *
 * ONE RackProvider above the frame: Library, Create and the Rack share it, so a case being built on /create survives
 * a trip to a module's page and Back (2026-09-02). The Stage and the Field each get their OWN: sharing the rack's
 * would mean loading a stage silently replaces whatever is in the rack.
 */
/* the DS prompt / confirm / alert, app-wide (plan 13 W6): Patch Clear, a bad import, sign-in */
function Shell() {
  return <ModalProvider><ShellBody /></ModalProvider>
}

/* a screen with its own rack state, as the Stage and the Field have */
/* keyed by name: two of these sit at the same place in the route tree, so without the key React keeps ONE provider and the
   Stage's patch walks into the Field */
const OwnRack = ({ name }) => <RackProvider key={name} initialRows={[]}><Outlet /></RackProvider>

function ShellBody() {
  const navigate = useNavigate()
  const session = useLibrarySession()
  useAltPrefixNav(navigate)

  return (
    <RackProvider>
      {/* keyed on the session: signing in or out remounts the frame, so Home reads its files again. Rack state
          lives above it, in RackProvider, and survives. */}
      <Routes key={session ? 'signed-in' : 'signed-out'}>
        <Route element={<AppFrame />}>
          <Route index element={<HomePage view="recent" />} />
          <Route path="saved" element={<HomePage view="saved" />} />
          <Route path="search" element={<SearchPage />} />
          {/* Settings is a window with no address; the old one opens it over Home */}
          <Route path="settings" element={<HomePage view="recent" />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="library/patch/:id" element={<DocRedirect kind="patch" />} />
          <Route path="library/module/:id" element={<DocRedirect kind="module" />} />
          {/* the old module slug keeps working */}
          <Route path="library/:id" element={<LegacyModuleSlug />} />
          <Route path="create" element={<CreatePage />} />
          <Route path="rack" element={<VideoModulo />} />
          <Route path="rack/preset/:presetName" element={<VideoModulo />} />
          <Route path="rack/patch/:presetName" element={<VideoModulo />} />
          {/* a patch in Work, on mobile (a desk goes to the rack): a rack of its own, so the one on /rack is left as it is */}
          <Route element={<OwnRack name="patch" />}>
            <Route path="patch/:id" element={<PatchPage />} />
          </Route>
          <Route element={<OwnRack name="stage" />}>
            <Route path="stage" element={<StagePage />} />
            <Route path="stage/:stageName" element={<StagePage />} />
          </Route>
          <Route element={<OwnRack name="field" />}>
            <Route path="field" element={<FieldPage />} />
            <Route path="field/preset/:presetName" element={<FieldPage />} />
          </Route>
          {/* Docs is a screen of the app; its chunk loads behind the frame, not in place of it */}
          <Route path="docs/*" element={<Suspense fallback={null}><DocsPage /></Suspense>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </RackProvider>
  )
}

/* `/library/<type>` → `/library/module/<type>` */
function LegacyModuleSlug() {
  const { id } = useParams()
  return <Navigate to={`/library/module/${id}`} replace />
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          {DevCapturePage && <Route path="/dev/capture" element={<DevCapturePage />} />}
          {/* the frame's routes are its own (Shell) */}
          <Route path="*" element={<Shell />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
