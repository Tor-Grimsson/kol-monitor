// ModuleMenu — the right-click menu on a module (plan 16 W2): Open module page, Park (Return when the module is
// parked) and Delete, on KOL's one `Menu` as kol-fxr's `MenuModule.jsx` has it. `openAt(e, { mod, parked })` from any
// row that shows a module: the rack's slots, the left Rail's parked list and its Rack rows. The menu closes on any row.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu } from '@kolkrabbi/kol-component'

/* a point the menu opens at */
const pointAnchor = (x, y) => ({ getBoundingClientRect: () => new DOMRect(x, y - 4, 0, 0), contains: () => false })

export function useModuleMenu({ onPark, onReturn, onDelete }) {
  const [at, setAt] = useState(null)
  const navigate = useNavigate()
  const openAt = (e, p) => { e.preventDefault(); setAt({ ...p, anchor: pointAnchor(e.clientX, e.clientY) }) }
  const rows = !at ? [] : [
    { label: 'Open module page', run: () => navigate(`/docs/modules/${at.mod.type}`) },
    at.parked ? (onReturn && { label: 'Return', run: () => onReturn(at.mod.id) }) : (onPark && { label: 'Park', run: () => onPark(at.mod.id) }),
    onDelete && { label: 'Delete', run: () => onDelete(at.mod.id) },
  ].filter(Boolean)
  const element = (
    <Menu aria-label="Module" anchor={at?.anchor} open={!!at} onClose={() => setAt(null)}
      onSelect={(row) => { setAt(null); row.run?.() }} groups={[rows]} />
  )
  return { openAt, element }
}
