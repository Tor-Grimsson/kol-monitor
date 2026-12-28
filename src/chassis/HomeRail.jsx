// Home's rail (plan 22 W2): KOL's `HomeRail` with Monitor's places. Home has no switcher, so this rail lists
// every screen, Settings last, and the account at its foot. As kol-ds-ui's chess app builds it
// (apps/chess/src/screens/ChessHomeRail.jsx).
import { useLocation, useNavigate } from 'react-router-dom'
import { HomeRail as KolHomeRail, VectorLoader } from '@kolkrabbi/kol-component'
import { getLibraryApi, useLibrarySession, signOutLibrary } from '../hooks/librarySync.js'
import { useLibrary, savedPath } from '../hooks/useLibraryStore.js'
import { LINKS } from '../pages/SettingsPage.jsx'
import { SCREENS, screenOf } from './screens.js'
import { useFrame } from './AppFrame.jsx'

const MARK = (size) => <VectorLoader src="/svg/favicon.svg" size={size} />

export default function HomeRail({ onSignIn, onWalkthrough }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const frame = useFrame()
  const session = useLibrarySession()
  const library = useLibrary()
  const at = pathname === '/saved' ? '/saved' : screenOf(pathname)?.path
  const api = !!getLibraryApi()
  return (
    <KolHomeRail
      title="Monitor"
      mark={MARK}
      homeMenu={[
        ...(onWalkthrough ? [[{ label: 'Walkthrough', run: onWalkthrough }]] : []),
        LINKS.map((l) => ({ label: l.label, icon: 'external-link', run: () => window.open(l.url, '_blank', 'noreferrer') })),
        [{ label: 'Shortcuts', shortcut: 'S', run: () => frame.openShortcuts() }, { label: 'Settings…', shortcut: '⌘,', run: () => frame.openSettings() }],
      ]}
      headAction={{ icon: 'search', label: 'Search', onClick: frame.openCommand }}
      account={api ? (session ? { name: 'Signed in', initial: 'M' } : { name: 'Sign in', initial: '?' }) : undefined}
      accountMenu={api ? [[session ? { label: 'Sign out', run: () => signOutLibrary() } : { label: 'Sign in', run: onSignIn }]] : []}
      {...frame.find.field}
      items={[
        { id: '/', icon: 'clock', label: 'Recents', selected: at === '/', onClick: () => navigate('/') },
        { id: '/saved', icon: 'file', label: 'Saved', selected: at === '/saved', onClick: () => navigate('/saved') },
        ...SCREENS.filter((s) => s.path !== '/').map((s) => ({ id: s.path, icon: s.icon, label: s.label, selected: at === s.path, onClick: () => navigate(s.path) })),
        ...(frame.openMedia ? [{ id: 'media', icon: 'image', label: 'Media', onClick: frame.openMedia }] : []),
        { id: 'settings', icon: 'settings-01', label: 'Settings', onClick: () => frame.openSettings() },
      ]}
      starred={library.filter((e) => e.starred).map((e) => ({ id: e.id, icon: e.kind === 'stage' ? 'video' : 'nav-rack', label: e.name, onClick: () => navigate(savedPath(e)) }))}
    />
  )
}
