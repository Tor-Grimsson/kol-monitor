// A raster module's own frames and rings (plan 23, 1.1 and 2.3). Nothing is made until the module's first `process`,
// so a module shown in a preview or a library card takes no video memory. A module keeps two frames and alternates:
// what it puts out this turn is never the frame a looped cable is still reading.
import { useEffect, useState } from 'react'
import { frameOk, freeFrame, freeRing, makeFrame, makeRing, pushRing, ready, ringOk } from './engine.js'

export const RING_RATE = 30 // a ring is written this many times a second, in loop time

export function createKit() {
  const kit = {
    a: null, b: null, flip: false, extra: {}, rings: {},
    /* the frame to draw into this turn */
    target() {
      if (!ready()) return null
      if (!frameOk(kit.a)) { freeFrame(kit.a); kit.a = makeFrame() }
      if (!frameOk(kit.b)) { freeFrame(kit.b); kit.b = makeFrame() }
      kit.flip = !kit.flip
      return kit.flip ? kit.a : kit.b
    },
    /* the frame drawn last turn */
    last() { const f = kit.flip ? kit.b : kit.a; return frameOk(f) ? f : null },
    /* a further frame of the module's own, by name, at the working size or one given */
    frame(name, w, h) {
      if (!ready()) return null
      if (!frameOk(kit.extra[name], w, h)) { freeFrame(kit.extra[name]); kit.extra[name] = makeFrame(w, h) }
      return kit.extra[name]
    },
    /* a ring by name; null when the video memory budget is spent (`kit.full` says so) */
    ring(name, count, w, h) {
      if (!ready()) return null
      let r = kit.rings[name]
      if (!ringOk(r) || r.layers !== count || r.w !== w || r.h !== h) {
        freeRing(r)
        r = makeRing(count, w, h)
        kit.rings[name] = r
        kit.full = !r
        if (r) { r.wrote = -1; r.reach = (count - 1) / RING_RATE }
      }
      return r
    },
    /* write the ring on its fixed tick; returns true when a frame went in */
    feed(ring, frame, t) {
      if (!ring || !frame) return false
      if (ring.wrote >= 0 && t >= ring.wrote && t - ring.wrote < 1 / RING_RATE - 1e-6) return false
      // the tick this write belongs to, so the ring's time does not drift with the frame rate
      ring.wrote = ring.wrote < 0 || t < ring.wrote || t - ring.wrote > 4 / RING_RATE ? t : ring.wrote + Math.floor((t - ring.wrote) * RING_RATE + 1e-6) / RING_RATE
      pushRing(ring, frame)
      return true
    },
    /* where in the ring a picture `age` seconds old sits, as a layer and the blend toward the next older one */
    at(ring, age, t) {
      const back = Math.max(0, (Math.min(age, ring.reach) - (t - ring.wrote)) * RING_RATE)
      const max = Math.max(0, ring.filled - 1)
      const k = Math.min(back, max)
      const i = Math.floor(k)
      return [(ring.head - i + ring.layers * 4) % ring.layers, (ring.head - Math.min(i + 1, max) + ring.layers * 4) % ring.layers, k - i]
    },
    dispose() {
      freeFrame(kit.a); freeFrame(kit.b); kit.a = kit.b = null
      for (const k in kit.extra) freeFrame(kit.extra[k])
      for (const k in kit.rings) freeRing(kit.rings[k])
      kit.extra = {}; kit.rings = {}
    },
  }
  return kit
}

export function useRasterKit() {
  const [kit] = useState(createKit)
  useEffect(() => () => kit.dispose(), [kit])
  return kit
}
