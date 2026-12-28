// useRailsOpen — a working screen's two Rails and their keys (plan 22, 3.3): `[` the left Rail, `]` the right one.
// The key or its place on the keyboard counts, as KOL's own rail keys match.
// Both start shut (plan 28, 5.13), but on a phone, which has no keys to open them; `open` says otherwise.
import { useEffect, useState } from 'react'
import { useNarrow } from '../hooks/useNarrow'

export function useRailsOpen(open) {
  const narrow = useNarrow()
  const [left, setLeft] = useState(open ?? narrow)
  const [right, setRight] = useState(open ?? narrow)
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat || e.target.closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key === '[' || e.code === 'BracketLeft') { e.preventDefault(); setLeft((v) => !v) }
      if (e.key === ']' || e.code === 'BracketRight') { e.preventDefault(); setRight((v) => !v) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return { left, setLeft, right, setRight }
}
