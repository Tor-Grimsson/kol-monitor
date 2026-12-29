// One search for the whole app (plan 22, 4.1): the saved patches, the shipped patches, the stages and the modules,
// by name. Home's field, the results place and the command overlay all ask this one model, so they answer alike.
import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSearch } from '@kolkrabbi/kol-component'
import { createSearch } from '@kolkrabbi/kol-search'
import { useLibrary } from '../hooks/useLibraryStore'
import { useRack } from '../hooks/useRackContext.jsx'
import { offers } from '../modules/sides.js'
import { MODULE_DEFS } from '../modules/registry'
import { SHIPPED_PATCHES, SHIPPED_STAGES, dataOf, fileType } from '../pages/shipped'

const by = (key) => (a, b) => String(a[key] ?? '').localeCompare(String(b[key] ?? ''), undefined, { numeric: true })

const shipped = (list, kind, icon, to) => list.map((f) => ({ id: `${kind}:${f.src ?? f.id}`, title: f.name, kind, icon, type: f.kind && fileType(f.kind, dataOf(f)), keywords: f.tags ?? [], to: to(f) }))
const SHIPPED = [
  ...shipped(SHIPPED_PATCHES, 'Patch', 'nav-rack', (f) => `/library/patch/${f.src}`),
  ...shipped(SHIPPED_STAGES, 'Stage', 'video', (f) => `/stage/${f.src}`),
]
/* a module is read in the docs (plan 28, 5.17) */
const MODULES = shipped(Object.entries(MODULE_DEFS).map(([src, def]) => ({ src, name: def.label, tags: [def.category] })), 'Module', 'nav-create', (f) => `/docs/modules/${f.src}`)

export function useAppSearch() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const library = useLibrary()
  /* over a rack the modules are the ones it takes (plan 28, 6.3); elsewhere no rack is in front of him, so all of them */
  const rackSide = useRack()?.side
  const side = /^\/(rack|create)(\/|$)/.test(pathname) ? rackSide : undefined
  const key = library.map((e) => `${e.id}:${e.name}`).join()
  const model = useMemo(() => {
    const saved = library.map((e) => ({ id: `saved:${e.id}`, title: e.name, kind: 'Saved', icon: e.kind === 'stage' ? 'video' : 'nav-rack', type: fileType(e.kind, e.data), keywords: e.tags ?? [], to: e.kind === 'stage' ? `/stage/${e.id}` : `/rack/patch/${e.id}` }))
    return createSearch({
      given: 'Name',
      types: [
        { id: 'patches', label: 'Patches', icon: 'nav-rack', items: [...saved, ...SHIPPED] },
        { id: 'modules', label: 'Modules', icon: 'nav-create', items: MODULES.filter((m) => offers(side, m.id.slice('Module:'.length))) },
      ],
      filters: [{ id: 'kind', label: 'Kind', all: 'All kinds', hint: 'Filter by kind', field: 'kind' }],
      sorts: [{ id: 'name', label: 'Name', by: by('title') }],
    })
  }, [key, side]) // eslint-disable-line react-hooks/exhaustive-deps
  const openItem = (item) => navigate(item.to)
  const find = useSearch(model, {
    recent: model.types[0].items.slice(0, 5),
    address: { read: () => (pathname === '/search' ? search.slice(1) : ''), write: (text, { replace }) => navigate({ pathname: text ? '/search' : '/', search: text ? `?${text}` : '' }, { replace }) },
    row: (item) => ({ name: item.title, tile: { name: item.icon }, folder: item.kind, edited: '', onOpen: () => openItem(item) }),
  })
  return { find, openItem }
}
