// The app's screens (plan 22): one list for the switcher, Home's rail, mobile's places bar, the command
// overlay and the Alt keys. `home: true` is a place on Home: it stands beside Home's rail and has no switcher.
export const SCREENS = [
  { path: '/', label: 'Home', icon: 'home-01', home: true },
  { path: '/library', label: 'Library', icon: 'library', home: true },
  { path: '/create', label: 'Create', icon: 'nav-create' },
  { path: '/rack', label: 'Rack', icon: 'nav-rack' },
  { path: '/stage', label: 'Stage', icon: 'video' },
  { path: '/field', label: 'Field', icon: 'node-graph' },
  { path: '/docs', label: 'Docs', icon: 'book-open' },
]

/* Home's own places that are not screens of their own: Saved and the search results */
export const HOME_PLACES = ['/saved', '/search', '/settings']

/* mobile's bar: Home, Files, Rack and More, as kol-fxr has it (`src/editor/nav/spaces.js`). Rack opens the four screens
   a patch is made or played on; a `side` row opens the rack that is up when it is of that side, else a new one */
export const RACK_ITEMS = [
  { id: 'math', label: 'Math Rack', icon: 'nav-rack', side: 'math' },
  { id: 'raster', label: 'Raster Rack', icon: 'dither-halftone', side: 'raster' },
  { path: '/stage', label: 'Stage', icon: 'video' },
  { path: '/field', label: 'Field', icon: 'node-graph' },
]
export const MOBILE_PLACES = [
  { path: '/', label: 'Home', icon: 'home-nav' },
  { path: '/saved', label: 'Files', icon: 'file-nav', also: ['/library'] },
  { id: 'rack', label: 'Rack', icon: 'nav-rack', menu: RACK_ITEMS },
  { path: '/create', label: 'Create', icon: 'nav-create' },
  { path: '/docs', label: 'Docs', icon: 'book-open' },
]

/* the working screens: on mobile each has a foot bar of its own in place of the places bar */
export const OWN_FOOT = ['/create', '/rack', '/stage', '/field', '/patch']
export const ownFoot = (pathname) => OWN_FOOT.some((p) => pathname === p || pathname.startsWith(`${p}/`))

export const screenOf = (pathname) => SCREENS.filter((s) => (s.path === '/' ? pathname === '/' : pathname === s.path || pathname.startsWith(`${s.path}/`)))[0] ?? null

export const onHome = (pathname) => !!screenOf(pathname)?.home || HOME_PLACES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
