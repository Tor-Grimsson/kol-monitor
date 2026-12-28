// FieldFrame — a module's frame on the open field (plan 21, 2.1): the name above a 1px outline, no plate. Local to the
// field (his word 2026-12-27): its look is in `look.js` and changes here. The power LED and the bypass dot are the rack
// header's; the name is the handle the card is dragged by. In a closed unit the frame is compact: the name and the shown
// parts, no outline of its own. The tree keeps its shape, so the module is not mounted again when its unit opens or closes.
import { Tooltip } from '@kolkrabbi/kol-component'
import { LedToggle } from '@kolkrabbi/kol-hardware'
import { useFieldCard, useFieldUnit } from './FieldContext.jsx'
import { NAME, OUTLINE } from './look.js'

export default function FieldFrame({ label, enabled, onToggle, powered = true, bypass, onBypass, style, children }) {
  const card = useFieldCard()
  const compact = !!useFieldUnit()?.compact
  return (
    /* `kol-hw-panel` keeps the hardware controls at their panel sizes; it fills nothing */
    <div data-module-frame="outline" className="kol-hw-panel flex h-full w-full select-none flex-col gap-1.5" style={style}>
      {label && (
        <div className="flex shrink-0 items-center gap-1.5 px-0.5">
          <span onClick={() => onToggle?.()} className={compact ? 'hidden' : 'inline-flex cursor-pointer'}>
            <LedToggle value={powered && enabled} size="sm" onChange={() => {}} padding={0} />
          </span>
          <span data-module-handle onPointerDown={card?.onGrab} className={`${NAME} flex-1 ${card?.onGrab ? 'cursor-grab touch-none' : ''}`}>{label}</span>
          {onBypass && (
            <Tooltip label={bypass ? 'Bypassed — click to re-engage' : 'Bypass'} asChild>
              <div onClick={onBypass} className={`size-2 shrink-0 cursor-pointer rounded-full bg-(--kol-ctl-cv-attenuate) ${bypass ? 'opacity-25' : ''}`} />
            </Tooltip>
          )}
        </div>
      )}
      <div data-module-body className={compact ? 'min-h-0 flex-1' : `${OUTLINE} min-h-0 flex-1 overflow-hidden p-1.5`}>
        {children}
      </div>
    </div>
  )
}
