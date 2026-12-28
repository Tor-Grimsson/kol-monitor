// Where each card sits on the field. Kept per patch name in local storage; the patch format is not touched.
import { MODULE_DEFS } from '../modules/registry'
import { hpToPx, ROW_HEIGHT } from '../modules/utility/eurorack'

const KEY = 'field-positions'
const GAP_X = 32
const GAP_Y = 64

const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

export const readPositions = (name) => readAll()[name] || {}

export function writePositions(name, positions) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [name]: positions })) } catch { /* storage full or off */ }
}

/* a card's size at 1x while it shows its rack face */
export function cardSize(mod) {
  const def = MODULE_DEFS[mod.type]
  return { w: hpToPx(mod.hp ?? def?.hp ?? 4), h: ROW_HEIGHT[(def?.u || 3) === 1 ? '1u' : '3u'] }
}

/* A place for every module that has none: the first open lays the patch's rows out left to right, one band per
   row; a module added later goes under everything that is already placed. */
export function fillPositions(rows, positions) {
  const all = rows.flatMap((r) => r.modules)
  const missing = all.filter((m) => !positions[m.id])
  if (!missing.length) return positions
  const next = { ...positions }
  const placed = all.filter((m) => positions[m.id])
  if (!placed.length) {
    let y = 0
    for (const row of rows) {
      let x = 0
      const sorted = [...row.modules].sort((a, b) => a.offset - b.offset)
      for (const m of sorted) { next[m.id] = { x, y }; x += cardSize(m).w + GAP_X }
      if (sorted.length) y += ROW_HEIGHT[row.height] + GAP_Y
    }
    return next
  }
  let y = Math.max(...placed.map((m) => positions[m.id].y + cardSize(m).h)) + GAP_Y
  let x = Math.min(...placed.map((m) => positions[m.id].x))
  for (const m of missing) { next[m.id] = { x, y }; x += cardSize(m).w + GAP_X }
  return next
}

/* The first open again, once the cards are drawn and their real sizes are known: an outline body is as big as
   its content, so the bands are laid out by measured width and height. `sizeOf(id)` is `{ w, h }` or null. */
export function flowPositions(rows, sizeOf) {
  const next = {}
  let y = 0
  for (const row of rows) {
    let x = 0, tall = 0
    for (const m of [...row.modules].sort((a, b) => a.offset - b.offset)) {
      const s = sizeOf(m.id) || cardSize(m)
      next[m.id] = { x, y }
      x += Math.ceil(s.w) + GAP_X
      tall = Math.max(tall, s.h)
    }
    if (row.modules.length) y += Math.ceil(tall) + GAP_Y
  }
  return next
}
