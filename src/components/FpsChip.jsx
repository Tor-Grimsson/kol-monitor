// The live framerate: KOL's `FpsChip` (kol-component 0.467.0), at the canvas's bottom right, on mobile above the bar. It moves by a drag and remembers its place itself.
import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { FpsChip as KolFpsChip } from '@kolkrabbi/kol-component'
import { WorkOverContext } from '../chassis/WorkScreen.jsx'

export default function FpsChip({ show }) {
  const over = useContext(WorkOverContext)
  const chip = <KolFpsChip show={show} corner="bottom-right" storageKey="monitor-fps" />
  return over === undefined ? chip : over && createPortal(chip, over)
}
