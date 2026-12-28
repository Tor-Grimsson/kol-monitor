// The keyboard shortcuts, ONE array for both places that show them: the Settings window's Shortcuts tab (all of them)
// and the `S` sheet (`AppFrame`), which shows App and the sections of the screen you are on.
//
// `routes`: the screens a section's keys work on. A section with none works everywhere. Every row here is a key
// that screen really handles (checked against `useKeybindings`, `RackViewport`, `FieldViewport`, `StagePage`,
// `usePanZoom` and `AppFrame` on 2026-12-27).
export const SHORTCUT_SECTIONS = [
  {
    section: 'App',
    items: [
      { label: 'Go to page', combo: '⌥ then 1–6' },
      { label: 'Settings', combo: ',' },
      { label: 'Shortcuts', combo: 'S' },
      { label: 'Left Rail', combo: '[' },
      { label: 'Right Rail', combo: ']' },
      { label: 'Switcher', combo: '\\' },
    ],
  },
  {
    section: 'Home',
    routes: ['/', '/saved', '/library', '/search'],
    items: [
      { label: 'Search', combo: '⌘ K' },
    ],
  },
  {
    section: 'Rack',
    routes: ['/rack', '/field'],
    items: [
      { label: 'Rack settings', combo: 'H' },
      { label: 'Add module', combo: '⌘ K' },
      { label: 'Edit mode', combo: 'E' },
      { label: 'Mute all', combo: 'M' },
      { label: 'Output in the corner', combo: 'W' },
    ],
  },
  {
    section: 'Create',
    routes: ['/create'],
    items: [
      { label: 'Add module', combo: '⌘ K' },
      { label: 'Zoom in / out', combo: '+ / −' },
      { label: 'Reset zoom', combo: '0' },
      { label: 'Fit height', combo: 'Z' },
    ],
  },
  {
    section: 'Stage',
    routes: ['/stage'],
    items: [
      { label: 'Stage settings', combo: 'H' },
      { label: 'Edit mode', combo: 'E' },
      { label: 'Start / stop', combo: 'Space' },
      { label: 'All modules on / off', combo: 'M' },
      { label: 'Cable visibility', combo: 'O' },
      { label: 'Framerate', combo: 'F' },
      { label: 'Patch table', combo: 'P' },
      { label: 'Background video', combo: 'V' },
      { label: 'Grid dots', combo: 'G' },
      { label: 'Output only', combo: 'B' },
      { label: 'Zoom in / out', combo: '+ / −' },
      { label: 'Reset zoom', combo: '0' },
    ],
  },
  {
    section: 'Cables',
    routes: ['/rack', '/field'],
    items: [
      { label: 'Cable lock', combo: 'C' },
      { label: 'Cable visibility', combo: 'O' },
      { label: 'Patch table', combo: 'P' },
      { label: 'Clear display', combo: 'D' },
    ],
  },
  {
    section: 'View',
    routes: ['/rack'],
    items: [
      { label: 'Lock view', combo: 'L' },
      { label: 'Zoom in / out', combo: '+ / −' },
      { label: 'Reset zoom', combo: '0' },
      { label: 'Fit height', combo: 'Z' },
      { label: 'Framerate', combo: 'F' },
      { label: 'Snap positions', combo: '1–9' },
    ],
  },
  {
    section: 'Field',
    routes: ['/field'],
    items: [
      { label: 'Lock view', combo: 'L' },
      { label: 'Zoom in / out', combo: '+ / −' },
      { label: 'Reset zoom', combo: '0' },
      { label: 'Framerate', combo: 'F' },
      { label: 'Group', combo: 'G' },
      { label: 'Ungroup', combo: '⇧ G' },
      { label: 'Up a level', combo: 'U' },
    ],
  },
  {
    section: 'Pointer',
    routes: ['/rack', '/field', '/create', '/stage'],
    items: [
      { label: 'Pan', combo: 'Space' },
      { label: 'Zoom', combo: 'Alt+Scroll' },
      { label: 'Pan', combo: 'Scroll' },
    ],
  },
  {
    section: 'Joystick',
    routes: ['/rack'],
    items: [
      { label: 'Joystick axis lock', combo: 'Shift' },
    ],
  },
]

/* the sections whose keys work at this address: App, then the screen's own */
export const shortcutsAt = (pathname) => SHORTCUT_SECTIONS.filter((s) => !s.routes || s.routes.some((r) => (r === '/' ? pathname === '/' : pathname === r || pathname.startsWith(`${r}/`))))

/* the key a row presses when picked in the S window: one plain key, or Cmd K. Rows that are a hold, a scroll or a range
   (Space, Shift, Alt+Scroll, 1–9) only show their keys */
const KEY = { '⌘ K': { key: 'k', metaKey: true }, '⇧ G': { key: 'G', shiftKey: true } }
const keyOf = (combo) => KEY[combo] ?? (/^[A-Z0-9,[\]\\]$/.test(combo) ? { key: combo.toLowerCase() } : null)
export const shortcutRowsAt = (pathname) => shortcutsAt(pathname).map(({ section, items }) => ({
  section,
  items: items.map((k) => {
    const key = keyOf(k.combo)
    return { id: `${section}-${k.label}`, label: k.label, combo: k.combo, ...(key && { run: () => setTimeout(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { ...key, bubbles: true }))) }) }
  }),
}))
