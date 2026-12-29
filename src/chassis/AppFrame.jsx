// AppFrame — the app's one frame (plan 22 W1), the Chassis as kol-ds-ui documents it
// (docs/documentation/04-compositions/29-chassis.md, "Building one" steps 5 and 6) and as its chess app builds it
// (apps/chess/src/screens/Frame.jsx): the switcher left of every screen but Home, the mark's main menu, Settings
// as a window with no address, the shortcuts overlay, the command overlay, and on mobile KOL's `PhoneLayout`.
// Every part is KOL's; this file only wires Monitor's screens and settings into them.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CommandOverlay, MediaLibrary, Menu, RailSwitcher, useMobile, useModal, VectorLoader } from '@kolkrabbi/kol-component'
import { HubSettingsRail, PhoneLayout } from '@kolkrabbi/kol-shell'
import { useColors, useStyle } from '@kolkrabbi/kol-shell/src/style.js'
import { headingId, useTheme } from '@kolkrabbi/kol-framework'
import { signOutLibrary, useLibrarySession } from '../hooks/librarySync.js'
import { importPatches } from '../hooks/importPatches.js'
import { savedPath } from '../hooks/useLibraryStore.js'
import { useRack } from '../hooks/useRackContext.jsx'
import { client as mediaClient } from '../hooks/useMediaLibrary.js'
import { publishMediaPick } from '../hooks/mediaPick.js'
import { useSettings, ABOUT, LINKS } from '../pages/SettingsPage.jsx'
import { SHORTCUT_SECTIONS, shortcutRowsAt } from '../data/shortcuts.js'
import { MOBILE_PLACES, SCREENS, ownFoot, screenOf, onHome } from './screens.js'
import { useAppSearch } from './search.js'

const MARK = <VectorLoader src="/svg/favicon.svg" size={18} />
const typing = (e) => e.target.closest?.('input, textarea, select, [contenteditable]')
/* the screens that bind Cmd+K themselves (Add module) */
const OWN_COMMAND = ['/rack', '/field', '/create']

const FrameContext = createContext(null)
export const useFrame = () => useContext(FrameContext)

/* a screen's own menus, listed in the mark's menu while the screen is up */
export function useScreenMenus(groups) {
  const frame = useFrame()
  if (frame) frame.menus.current = groups
  useEffect(() => () => { if (frame) frame.menus.current = [] }, [frame])
}

export default function AppFrame() {
  /* the defaults: kolbox type and shapes with classic colours (his word 2026-12-27); what he picks in Settings is saved and wins */
  useStyle('kolbox')
  useColors('classic')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const theme = useTheme()
  const rack = useRack()
  const { find, openItem } = useAppSearch()
  const [command, setCommand] = useState(false)
  const [query, setQuery] = useState('')
  const [keys, setKeys] = useState(false)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('settings')
  const [hidden, setHidden] = useState(false)
  const [menu, setMenu] = useState(false)
  /* Media, signed in: KOL's library as a picker; a pick goes out through the one seam (`mediaPick`), today to the SVG module */
  const session = useLibrarySession()
  const modal = useModal()
  const [media, setMedia] = useState(false)
  const onMediaPick = (url) => {
    const name = decodeURIComponent(url.split('/').pop())
    if (!/\.svg$/i.test(name)) return modal.alert('The SVG module takes .svg files.')
    if (!publishMediaPick({ url: mediaClient.proxied(url), name })) modal.alert('Add an SVG module to the rack to use this file.')
  }
  const menus = useRef([])
  const mark = useRef(null)
  const narrow = useMobile()
  /* Home has no Import on mobile, so it stands in Settings there */
  const onImport = async () => {
    const made = await importPatches(modal)
    if (!made.length) return
    setOpen(false)
    navigate(made.length === 1 ? savedPath(made[0]) : '/saved')
  }
  const settings = useSettings(narrow ? { onImport } : undefined)

  const atSettings = pathname === '/settings'
  const home = onHome(pathname)
  const screen = screenOf(pathname)
  const shown = open || atSettings

  const openSettings = (t = 'settings') => { setTab(t); setOpen(true) }
  const closeSettings = () => { setOpen(false); if (atSettings) navigate('/') }

  const pathRef = useRef(pathname)
  pathRef.current = pathname
  useEffect(() => {
    const down = (e) => {
      const mod = e.metaKey || e.ctrlKey
      const own = OWN_COMMAND.some((p) => pathRef.current.startsWith(p))
      if (mod && e.key.toLowerCase() === 'k' && !own) { e.preventDefault(); setCommand((o) => !o); return }
      if (mod || e.altKey || typing(e)) return
      if ((e.key === 's' || e.key === 'S') && !e.shiftKey) { e.preventDefault(); setKeys((o) => !o) }
      else if (e.key === '\\') { e.preventDefault(); setHidden((h) => !h) }
      /* `,` alone is this app's Settings key (the shortcuts list); the window binds Cmd+, itself */
      else if (e.key === ',') { e.preventDefault(); setTab('settings'); setOpen((o) => !o) }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  const rows = useMemo(() => [
    ...SCREENS.map((s) => ({ id: s.path, label: s.label, icon: s.icon, group: 'Pages', run: () => navigate(s.path) })),
    { id: 'mode', label: theme.isDark ? 'Light mode' : 'Dark mode', icon: 'contrast', keywords: 'theme switch mode', group: 'Actions', run: theme.toggle },
    { id: 'keys', label: 'Keyboard shortcuts', icon: 'command', group: 'Actions', run: () => setKeys(true) },
    { id: 'settings', label: 'Settings', icon: 'settings-01', group: 'Actions', run: () => openSettings() },
  ], [theme.isDark]) // eslint-disable-line react-hooks/exhaustive-deps

  /* the docs' pages and chapters, read when the search first opens: the markdown stays out of the first screen */
  const [docRows, setDocRows] = useState([])
  useEffect(() => {
    if (!command || docRows.length) return
    import('../docs/content.js').then((docs) => setDocRows(docs.searchRows(headingId)))
  }, [command, docRows.length])

  const q = query.trim().toLowerCase()
  const results = useMemo(() => {
    if (!q) return []
    const found = find.top(query, 8).map(({ item, type }) => ({ id: `${type.id}:${item.id}`, label: item.title, hint: item.kind, icon: item.icon, group: type.label, run: () => openItem(item) }))
    const docs = docRows.filter((r) => `${r.label} ${r.keywords ?? ''}`.toLowerCase().includes(q)).slice(0, 8)
      .map((r) => ({ id: r.id, label: r.label, hint: r.hint, icon: 'book-open', group: 'Docs', run: () => navigate(r.to) }))
    return [...rows.filter((r) => `${r.label} ${r.keywords ?? ''}`.toLowerCase().includes(q)), ...found, ...docs, ...find.allRow(query)]
  }, [q, rows, find, docRows]) // eslint-disable-line react-hooks/exhaustive-deps
  const closeCommand = () => { setCommand(false); setQuery('') }

  const frame = useMemo(() => ({ openMedia: session ? () => setMedia(true) : null, openSettings, openCommand: () => setCommand(true), openShortcuts: () => setKeys(true), menus, phone: narrow, find, openItem }), [narrow, find, session]) // eslint-disable-line react-hooks/exhaustive-deps

  const openSide = (side) => navigate(rack.rows.some((r) => r.modules.length) && (rack.side === side || rack.side === 'mixed') ? '/rack' : `/create?side=${side}`)
  const places = [
    ...MOBILE_PLACES.map(({ also, ...p }) => ({
      ...p,
      ...(also?.some((a) => pathname === a) && { selected: true }),
      ...(p.menu && { menu: p.menu.map(({ side, ...m }) => (side ? { ...m, onPress: () => openSide(side) } : m)) }),
    })),
    ...(session ? [{ id: 'media', label: 'Media', icon: 'image', onPress: () => setMedia(true) }] : []),
    { id: 'walkthrough', label: 'Walkthrough', icon: 'signpost', onPress: () => navigate('/', { state: { walkthrough: true } }) },
    { id: 'settings', label: 'Settings', icon: 'settings-01', onPress: () => openSettings() },
    ...(session ? [{ id: 'sign-out', label: 'Sign out', icon: 'log-out', onPress: () => signOutLibrary() }] : []),
  ]

  const switcher = !home && !narrow && !hidden

  return (
    <FrameContext.Provider value={frame}>
      <div className="flex h-dvh" data-app-frame>
        {switcher && (
          <RailSwitcher ref={mark} mark={MARK} markOpen={menu} onMark={() => setMenu((o) => !o)} markLabel="Main menu"
            items={SCREENS.map((s) => ({ value: s.path, icon: s.icon, label: s.label }))}
            foot={[...(session ? [{ value: 'media', icon: 'image', label: 'Media' }] : []), { value: 'settings', icon: 'settings-01', label: 'Settings' }]}
            value={shown ? 'settings' : screen?.path}
            onSelect={(r) => (r.value === 'settings' ? openSettings() : r.value === 'media' ? setMedia(true) : navigate(r.value))} />
        )}
        <Menu aria-label="Main menu" anchor={mark} open={menu && switcher} onClose={() => setMenu(false)} placement="right-start"
          onSelect={(r) => { setMenu(false); r.run?.() }}
          groups={[
            [{ label: 'Home', icon: 'home-01', run: () => navigate('/') }],
            [{ label: 'Actions…', icon: 'search', shortcut: '⌘K', run: () => setCommand(true) }],
            ...(menus.current.length ? [menus.current] : []),
            [{ label: 'About', run: () => openSettings('about') }, { label: 'Shortcuts', shortcut: 'S', run: () => setKeys(true) }, { label: 'Settings…', shortcut: '⌘,', run: () => openSettings() }],
          ]} />
        {narrow ? (
          <PhoneLayout nav={!ownFoot(pathname)} currentPath={pathname === '/settings' || pathname === '/search' ? '/' : pathname} onNavigate={(to) => navigate(to)} places={places}>
            <Outlet />
          </PhoneLayout>
        ) : (
          <div className="relative h-full min-h-0 min-w-0 flex-1" data-app-screen>
            <Outlet />
          </div>
        )}
        <CommandOverlay open={command} onClose={closeCommand} query={query} onQueryChange={setQuery} results={results} suggestions={rows}
          onSelect={(row) => row.run?.()} placeholder="Go to, search patches and modules…" selectLabel="Open" />
        <HubSettingsRail frame="window" open={shown} onOpen={() => openSettings()} onClose={closeSettings} tab={tab} onTabChange={setTab}
          sections={settings.sections} shortcuts={SHORTCUT_SECTIONS} app={{ name: 'About', about: ABOUT, links: LINKS }} />
        {session && <MediaLibrary variant="picker" open={media} client={mediaClient} accept={['image']} onClose={() => setMedia(false)} onSelect={(url) => { setMedia(false); onMediaPick(url) }} />}
        {/* S: KOL's command window in its shortcuts mode, as fxr has it: searchable, a row presses its key */}
        <CommandOverlay mode="shortcuts" open={keys} onClose={() => setKeys(false)} shortcuts={shortcutRowsAt(pathname)} empty="No shortcut by that name." />
      </div>
    </FrameContext.Provider>
  )
}
