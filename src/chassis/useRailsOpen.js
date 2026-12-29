// useRailsOpen — a working screen's two Rails and their keys (plan 22, 3.3): `[` the left Rail, `]` the right one.
// The key or its place on the keyboard counts, as KOL's own rail keys match.
// Both start shut (plan 28, 5.13); `open` says otherwise. Mobile has one Rail at a time, so there one shuts the other.
import { useCallback, useEffect, useState } from 'react'
import { useMobile } from '@kolkrabbi/kol-component'

export function useRailsOpen(open = false) {
  const mobile = useMobile()
  const [left, setL] = useState(open)
  const [right, setR] = useState(open)
  const setLeft = useCallback((v) => { setL(v); if (mobile) setR(false) }, [mobile])
  const setRight = useCallback((v) => { setR(v); if (mobile) setL(false) }, [mobile])
  const close = useCallback(() => { setL(false); setR(false) }, [])
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key === '[' || e.code === 'BracketLeft') { e.preventDefault(); setLeft((v) => !v) }
      if (e.key === ']' || e.code === 'BracketRight') { e.preventDefault(); setRight((v) => !v) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setLeft, setRight])
  return { left, setLeft, right, setRight, close }
}
