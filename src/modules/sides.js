// Which side a module belongs to (plan 28, W6): `math`, `raster`, or `both` for what drives or shows either.
// The registry's category says it; EXCEPTIONS is for a module whose jacks say otherwise. Nothing here imports the
// registry: its last line hands the defs over (`attachSides`).

/* utility is `both`: Patch, Power and Perf run the rack, whatever is on it */
const BY_CATEGORY = { control: 'both', display: 'both', utility: 'both', math: 'math', generators: 'math', raster: 'raster' }
/* Switch hands on whatever is plugged in: its four signal inputs take a picture as well as a drawing */
const EXCEPTIONS = { switch: 'both' }
/* the two ways across belong to the side they deliver into, but holding one does not make a patch that side */
const BRIDGES = ['rasterize', 'ruttEtra']

/* what the rack's name bar says */
export const SIDE_WORDS = { math: 'Math', raster: 'Raster', mixed: 'Math, Raster' }

const SIDES = {}, HIDDEN = new Set()
export function attachSides(defs) {
  for (const [type, def] of Object.entries(defs)) {
    SIDES[type] = def.side = EXCEPTIONS[type] ?? BY_CATEGORY[def.category]
    if (def.hidden) HIDDEN.add(type)
  }
}

export const sideOf = (type) => SIDES[type]

/* does a rack of this side offer the module? No side, or a `mixed` one, offers all. A `hidden` module (Mult) still
   loads in a patch that holds it, and no list offers it */
export const offers = (side, type) => !HIDDEN.has(type) && (!side || side === 'mixed' || sideOf(type) === 'both' || sideOf(type) === side)

/* a patch's side: the one it was made with, else its modules' (raster if any is, else math); holding both is `mixed` */
export function patchSide({ side, rows }) {
  if (side === 'mixed') return side
  const held = new Set((rows ?? []).flatMap((r) => r.modules).filter((m) => !BRIDGES.includes(m.type)).map((m) => sideOf(m.type)))
  if (held.has('math') && held.has('raster')) return 'mixed'
  const own = held.has('raster') ? 'raster' : held.has('math') ? 'math' : null
  if (!side) return own ?? 'math'
  return own && own !== side ? 'mixed' : side
}
