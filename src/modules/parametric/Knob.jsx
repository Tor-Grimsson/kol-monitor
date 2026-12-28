// Seam over the ONE Knob (kol-component, `variant="panel"`) — what monitor's
// `parametric/Knob.jsx` becomes on the kol-hardware 0.4.0 bump. Two things moved:
// the label placement is `labelPlacement` (was `variant`), and a touch hold no
// longer opens the sheet by itself — it reports `onHold`, and this seam renders
// `ParamSheet` for it, so no module changes.
import { useState } from 'react'
import { ControlKnob as KolKnob } from '@kolkrabbi/kol-hardware'
import { ParamSheet } from '@kolkrabbi/kol-hardware'

// an unsized knob is the 24 px one: `xs` since kol-hardware 0.15 moved the names one step down
export default function Knob({ variant, size = 'xs', value, onChange, ...props }) {
  const [held, setHeld] = useState(null)
  return (
    <>
      <KolKnob variant="panel" labelPlacement={variant} size={size} value={value} onChange={onChange} onHold={setHeld} {...props} />
      {held && <ParamSheet {...held} value={value} onChange={onChange} onClose={() => setHeld(null)} />}
    </>
  )
}
