// ModuleSearch — ⌘K "add module", ONE component for the rack and Create (plan 14 W2, user 2026-10-17:
// "it should add modules in create and rack … use categories … so it would be a two step modal").
// kol-component's CommandOverlay with its own drill-in: category rows carry `keepOpen`, so a pick
// swaps the list to that category, and the overlay's back arrow (`onBack`) returns. Typing searches every
// module, grouped by category.
// The matching is KOL's one search (kol-search, ticket OneSearch): the same ranker Home's field and the frame's
// ⌘K ask, over the modules alone, best match first.
import { useMemo, useState } from 'react'
import { CommandOverlay } from '@kolkrabbi/kol-component'
import { createIndex, search } from '@kolkrabbi/kol-search'
import { MODULE_DEFS, CATEGORIES } from '../modules/registry'
import { offers } from '../modules/sides.js'
import { TOTAL_HP } from '../modules/utility/eurorack'

const title = (s) => s[0].toUpperCase() + s.slice(1)

const MODULE_ROWS = Object.entries(MODULE_DEFS).map(([type, def]) => ({
  id: type, label: def.label, hint: `${def.hp}HP ${def.u}U`, group: title(def.category), hp: def.hp, u: def.u, category: def.category,
}))

/* the modules as the one search reads them: the label is the title, the type id and the category keywords (a category facet would turn the word "maths" into a filter and bury the Maths module) */
const ROW_OF = Object.fromEntries(MODULE_ROWS.map((m) => [m.id, m]))
const INDEX = createIndex(MODULE_ROWS.map((m) => ({ id: m.id, title: m.label, keywords: [m.id, m.category] })))
export const findModules = (words) => search(INDEX, words).results.map((r) => ROW_OF[r.item.id])

/* the drill-ins: the five categories, then the two sizes */
const SCOPES = [
  ...CATEGORIES.map((c) => ({ id: `cat:${c}`, label: title(c), group: 'Categories', pick: (m) => m.category === c })),
  { id: 'u:1', label: '1U', group: 'Size', pick: (m) => m.u === 1 },
  { id: 'u:3', label: '3U', group: 'Size', pick: (m) => m.u !== 1 },
]

/* the first row of the module's height with room for it */
export function findCompatibleRow(rows, mod, capacity = TOTAL_HP) {
  const targetHeight = mod.u === 1 ? '1u' : '3u'
  return rows.find((r) => r.height === targetHeight && r.modules.reduce((s, m) => s + m.hp, 0) + mod.hp <= capacity)
}

/* `side`: the rack's; it finds and counts only what a rack of that side takes (plan 28, 6.3) */
export default function ModuleSearch({ open, onClose, side, rows, capacity, onAdd }) {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState(null)
  const taken = useMemo(() => MODULE_ROWS.filter((m) => offers(side, m.id)), [side])
  const scopes = useMemo(() => SCOPES.map((s) => ({ ...s, count: taken.filter(s.pick).length })).filter((s) => s.count).map(({ count, ...s }) => ({ ...s, hint: `${count} modules`, keepOpen: true })), [taken])
  /* a module with no row to land in is a disabled row — muted, skipped by ↑↓, never added */
  const roomed = (list) => list.map((m) => (findCompatibleRow(rows, m, capacity) ? m : { ...m, disabled: true, disabledHint: 'no room' }))
  const results = query.trim() ? roomed(findModules(query).filter((m) => offers(side, m.id))) : []
  const suggestions = scope ? roomed(taken.filter(scope.pick)) : scopes

  const close = () => { setQuery(''); setScope(null); onClose() }
  return (
    <CommandOverlay
      size="lg"
      open={open}
      onClose={close}
      query={query}
      onQueryChange={setQuery}
      results={results}
      suggestions={suggestions}
      placeholder="Search modules…"
      selectLabel="Add module"
      /* the KOL's back arrow (kol-component 0.265.0, CommandOverlayModes): it, or Backspace on an empty field */
      onBack={scope ? () => setScope(null) : undefined}
      backLabel="All modules"
      onSelect={(item) => {
        const s = scopes.find((x) => x.id === item.id)
        if (s) return setScope(s)
        const row = findCompatibleRow(rows, item, capacity)
        if (row) onAdd(item.id, row.id)
        setScope(null)
        setQuery('')
      }}
    />
  )
}
