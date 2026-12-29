/**
 * SettingsPage — monitor's settings as the ROWS of the Hub's settings rail (2026-10-24): every word is monitor's,
 * the Hub draws every label, value and note in its own class. Shortcuts · About · Repo are the Hub's own tabs on
 * every rail, drawn from `shortcuts`, `APP.about` and `APP.links` — the last two live here as data. The old page
 * (`SettingsContent` / `AboutContent` as JSX) is in `_tmp/2026-10-24-settings-typed-rows/`.
 */

import { useSyncExternalStore } from 'react'
import { Button } from '@kolkrabbi/kol-component'
import { SIZES, getSize, onSize, setSize } from '../raster/size.js'
import { MODULE_DEFS, CATEGORIES } from '../modules/registry.js'

const IMPORT = 'Loads a JSON patch file into the rack, restoring the full state'
const importRow = (onImport) => (onImport
  ? { value: <div className="flex flex-col items-start gap-2"><span className="kol-mono-12 text-body">{IMPORT}</span><Button variant="primary" onClick={onImport} data-settings-import>Import</Button></div> }
  : { value: IMPORT })

/* a hook, not a constant: the Hub's rail takes TYPED rows only (no `render`), so a live switch is its `on` + `onChange`. `onImport` is mobile's: Home has no Import there, so the Import row has the button */
export const useSettings = ({ onImport } = {}) => {
  const size = useSyncExternalStore(onSize, getSize)
  return {
  sections: [
    { label: 'Display', note: 'Zoom defaults — coming soon' },
    {
      label: 'Raster',
      note: 'The size of every picture on a raster cable. A larger size is sharper and costs more of the graphics card.',
      rows: [
        { id: 'raster-size', label: 'Working size', type: 'choice', options: SIZES.map(([w, h]) => ({ value: `${w}x${h}`, label: `${w}×${h}` })), value: size.join('x'),
          onChange: (v) => { const [w, h] = String(v).split('x').map(Number); setSize(w, h) } },
      ],
    },
    { label: 'Performance', note: 'Frame rate cap, render quality — coming soon' },
    {
      label: 'Patches',
      note: [
        'Sign in to sync your patches across devices; signed out, everything stays in this browser.',
        'Available in the Patch module and the sidebar Presets section.',
      ],
      rows: [
        { label: 'Export', value: 'Downloads the current rack as a JSON file — modules, connections, and settings', align: 'fill' },
        { label: 'Import', align: 'fill', ...importRow(onImport) },
      ],
    },
  ],
  }
}

/* About as DATA — paragraphs the Hub draws. The module count and the categories are the registry's own. */
const MODULE_COUNT = Object.keys(MODULE_DEFS).length
export const ABOUT = [
  `Monitor treats math the way eurorack treats voltage — as a universal, scalable medium. Generators compute geometry through trigonometry and parametric equations. A 3D wireframe is 6 trig calls and a rotation matrix. A Lissajous curve is two sine functions. The system draws geometry, not pixels, which is why ${MODULE_COUNT} modules run at 60fps in a browser.`,
  `The modular rack engine at the core of Monitor. ${MODULE_COUNT} modules across ${CATEGORIES.length} categories — ${CATEGORIES.join(', ')} — connected through virtual patch cables and evaluated in topological order.`,
]

export const LINKS = [
  { label: 'GitHub', url: 'https://github.com/Tor-Grimsson/kol-monitor' },
  { label: 'Kolkrabbi', url: 'https://monitor.kolkrabbi.io' },
  { label: 'Vercel', url: 'https://kol-monitor-six.vercel.app/' },
]
