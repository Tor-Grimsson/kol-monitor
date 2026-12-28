// UnitCard — several modules closed into one card on the open field: its name over a dashed outline. The modules' shown
// parts are laid over it. A cable to a part that is not shown ends at the anchor on that side. Local to the field.
import { NAME, WORD, OUTLINE } from './look.js'

export default function UnitCard({ id, label, count, x = 0, y = 0, width, height, selected = false, onGrab, onEnter }) {
  return (
    <div data-unit-card={id} data-marquee-key={id} className="absolute flex select-none flex-col gap-1.5" style={{ left: x, top: y }}>
      <div className="flex h-4 items-center gap-1.5 px-0.5">
        <span data-unit-handle onPointerDown={onGrab} onDoubleClick={onEnter} className={`${NAME} text-(--kol-fg-body)! flex-1 cursor-grab touch-none whitespace-nowrap`}>{label}</span>
        {count != null && <span className={`${WORD} text-(--kol-fg-subtle)! tabular-nums`}>{count}</span>}
      </div>
      <div className={`${OUTLINE} relative border-dashed ${selected ? 'border-(--kol-fg-88)!' : ''}`} style={{ width, height }}>
        <span data-unit-anchor="in" className="absolute top-1/2 left-0 size-px" />
        <span data-unit-anchor="out" className="absolute top-1/2 right-0 size-px" />
      </div>
    </div>
  )
}
