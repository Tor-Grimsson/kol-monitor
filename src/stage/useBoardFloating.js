// useBoardFloating — KOL's `useFloating` on the Stage's board (plan 28, 5.12). The hook works in screen pixels and the
// board is zoomed, so the box is kept with the zoom it was made at (`z`) and read back in the board's own pixels: a
// drag keeps to the pointer at any zoom, and an edge resizes from its own side. Edges and corners, no grip.
import { useLayoutEffect } from 'react'
import { useFloating } from '@kolkrabbi/kol-hardware'

const HIT = 6
const at = (box, z) => {
  const k = z / box.z
  return { ...box, x: box.x * k, y: box.y * k, z, ...(box.width !== undefined && { width: box.width * k, height: box.height * k }) }
}

export function useBoardFloating(initial, zoom, { width, minWidth, minHeight = 24, maxWidth, ...options }) {
  const f = useFloating({ ...initial, scale: 1, z: 1 }, {
    ...options, resize: 'edges', hit: HIT / zoom, width: width * zoom, minHeight: minHeight * zoom,
    ...(minWidth !== undefined && { minWidth: minWidth * zoom }), ...(maxWidth !== undefined && { maxWidth: maxWidth * zoom }),
  })
  const { setBox } = f
  useLayoutEffect(() => { setBox((b) => (b.z === zoom ? b : at(b, zoom))) }, [zoom, setBox])
  return { ...f, box: at(f.box, 1) }
}
