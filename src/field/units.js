// Units — the open field's levels (plan 21 W3). A unit holds a group of modules and shows, closed, only the
// parts marked as shown. The engine stays flat: a module keeps its id, its registry entry and its cables whether
// it sits in a unit or not, so grouping changes what is drawn and nothing that runs.
//
//   { id, name, parent, members, shown }
//   parent   the unit this one sits in, or null on the root level
//   members  module ids held directly (a unit held by this one names it as its `parent`)
//   shown    part keys drawn while the unit is closed: `<module>:in:<port>`, `<module>:out:<port>`, `<module>:knob:<label>`
//
// Kept per patch name in local storage, and written into the patch file as `units` (FieldRails).
const KEY = 'field-units'
export const UNITS_EVENT = 'field-units'

const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

export const readUnits = (name) => readAll()[name] || []

export function writeUnits(name, units, announce = false) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [name]: units })) } catch { /* storage full or off */ }
  if (announce) window.dispatchEvent(new CustomEvent(UNITS_EVENT, { detail: name }))
}

export const jackKey = (moduleId, dir, port) => `${moduleId}:${dir}:${port}`

/* the units from the root down to the one that holds this module directly */
export function chainOf(units, moduleId) {
  const chain = []
  let u = units.find((x) => x.members.includes(moduleId))
  while (u) { chain.unshift(u.id); u = u.parent ? units.find((x) => x.id === u.parent) : null }
  return chain
}

/* every module id under a unit, through the units it holds */
export function modulesUnder(units, unitId) {
  const u = units.find((x) => x.id === unitId)
  if (!u) return []
  return [...u.members, ...units.filter((x) => x.parent === unitId).flatMap((x) => modulesUnder(units, x.id))]
}

/* GROUP: the picked modules and units of one level become one unit on that level. Shown by default: every jack
   with a cable that leaves the group, so the unit closes with its connections on its face. */
export function group(units, { moduleIds, unitIds, parent, connections }) {
  let n = 1
  while (units.some((u) => u.id === `unit${n}`)) n++
  const id = `unit${n}`
  const moved = units.map((u) => (unitIds.includes(u.id) ? { ...u, parent: id } : { ...u, members: u.id === parent ? u.members.filter((m) => !moduleIds.includes(m)) : u.members }))
  const inside = new Set([...moduleIds, ...unitIds.flatMap((u) => modulesUnder(units, u))])
  const shown = []
  for (const c of connections) {
    const a = inside.has(c.fromModuleId), b = inside.has(c.toModuleId)
    if (a && !b && moduleIds.includes(c.fromModuleId)) shown.push(jackKey(c.fromModuleId, 'out', c.fromPort))
    if (b && !a && moduleIds.includes(c.toModuleId)) shown.push(jackKey(c.toModuleId, 'in', c.toPort))
  }
  return { units: [...moved, { id, name: `Unit ${n}`, parent, members: [...moduleIds], shown: [...new Set(shown)] }], id }
}

/* UNGROUP: what the unit held goes back to the level the unit sat on */
export function ungroup(units, unitId) {
  const u = units.find((x) => x.id === unitId)
  if (!u) return units
  return units.filter((x) => x.id !== unitId).map((x) => {
    if (x.parent === unitId) return { ...x, parent: u.parent }
    if (x.id === u.parent) return { ...x, members: [...x.members, ...u.members] }
    return x
  })
}

export function toggleShown(units, unitId, key) {
  return units.map((u) => (u.id !== unitId ? u : { ...u, shown: u.shown.includes(key) ? u.shown.filter((k) => k !== key) : [...u.shown, key] }))
}
