// The raster side's one working size (plan 23, 1.2). Every frame on a raster cable is this wide and tall.
// The math side has no size and never reads this.
const KEY = 'raster-size'
export const SIZES = [[640, 360], [960, 540], [1280, 720], [1920, 1080]]
export const DEFAULT_SIZE = [960, 540]

const read = () => {
  try {
    const [w, h] = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? []
    if (SIZES.some(([a, b]) => a === w && b === h)) return [w, h]
  } catch { /* unreadable: the default */ }
  return DEFAULT_SIZE
}

let size = typeof localStorage === 'undefined' ? DEFAULT_SIZE : read()
const listeners = new Set()

export const getSize = () => size
export function setSize(w, h) {
  if (!SIZES.some(([a, b]) => a === w && b === h)) return
  size = [w, h]
  try { localStorage.setItem(KEY, JSON.stringify(size)) } catch { /* private mode: this visit only */ }
  listeners.forEach((fn) => fn(size))
}
export function onSize(fn) { listeners.add(fn); return () => listeners.delete(fn) }
