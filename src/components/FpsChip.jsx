// The live framerate: KOL's `FpsChip` (kol-component 0.467.0), at the canvas's bottom right. It moves by a drag and remembers its place itself.
import { FpsChip as KolFpsChip } from '@kolkrabbi/kol-component'

export default function FpsChip({ show }) {
  return <KolFpsChip show={show} corner="bottom-right" storageKey="monitor-fps" />
}
