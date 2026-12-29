// WorkScreen — the frame of the four working screens: the Rack, the Field, the Stage and Create. On a desk it is KOL's
// `EditorShell docked` with the two Rails and the tools in the dock. On mobile it is KOL's `PhoneTopBar`, with
// the tools behind More, over KOL's `PhoneScreen`: the work, and a foot bar in place of the places bar. A Rail opens over
// the work, one at a time (`useRailsOpen`), and a swipe down or its handle puts it away; on a tablet held upright it stands
// at the right with no handle, the foot's own press puts it away, and the work and the foot bar end where it begins. The work is `data-density="desk"`: a module's front
// is drawn hardware at its own size, with none of the phone's type.
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EditorShell, useMobile } from '@kolkrabbi/kol-component'
import { PhoneRail, PhoneScreen, PhoneTopBar, ToolRail } from '@kolkrabbi/kol-shell'

/* the tools as the More menu's groups, a line where the dock draws one */
const menuOf = (tools) => tools.reduce((groups, t) => {
  if (t.divider) groups.push([])
  else groups.at(-1).push({ label: t.label, icon: t.icon, check: t.lit, run: t.onClick })
  return groups
}, [[]]).filter((g) => g.length)

/* a new one each time a Rail opens, so it starts at half */
function WorkRail({ label, top, onClose, children }) {
  const [rest, setRest] = useState('half')
  return <PhoneRail label={label} rest={rest} top={top} onRest={(r) => (r === 'min' ? onClose() : setRest(r))}>{children}</PhoneRail>
}

/**
 * @param {string}    title    what is open, in the top bar on mobile
 * @param {Array}     tools    the dock's tools; one named in `foot` is left out of mobile's More, and so is one with `desk`
 * @param {Array}     foot     mobile's foot presses, `[{ id, icon, label, lit, onClick }]`
 * @param {ReactNode} left     the left Rail, while it is open
 * @param {ReactNode} right    the right Rail, while it is open
 * @param {Function}  onClose  shuts the open Rail on mobile
 */
export default function WorkScreen({ title, tools, foot, left, right, onClose, children }) {
  const mobile = useMobile()
  const bar = useRef(null)
  const navigate = useNavigate()
  if (!mobile) return (
    /* the docked shell is `h-full`: this box gives it the viewport's height */
    <div className="h-dvh">
      <EditorShell docked canvasBg="var(--kol-surface-primary)" toolbar={<ToolRail tools={tools} />} left={left} right={right}>{children}</EditorShell>
    </div>
  )
  const inFoot = foot.map((f) => f.id)
  /* a tablet's rail has no handle: the press that opened it closes it */
  const open = left ? 'left' : right ? 'right' : null
  const presses = foot.map((f) => (f.id === open ? { ...f, lit: true, onClick: onClose } : f))
  return (
    <>
      <PhoneTopBar ref={bar} title={title} onBack={() => navigate('/')} more={menuOf(tools.filter((t) => !t.desk && !inFoot.includes(t.id)))} />
      <PhoneScreen scroll={false} foot={presses}>
        <div className="min-h-0 flex-1 pt-[calc(var(--kol-safe-top)+var(--kol-phone-top))]" data-bleed data-density="desk">{children}</div>
      </PhoneScreen>
      {(left || right) && <WorkRail key={left ? 'left' : 'right'} label={title} top={bar} onClose={onClose}>{left || right}</WorkRail>}
    </>
  )
}
