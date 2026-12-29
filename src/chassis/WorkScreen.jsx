// WorkScreen — the frame of the four working screens: the Rack, the Field, the Stage and Create. On a desk it is KOL's
// `EditorShell docked` with the two Rails and the tools in the dock. On mobile it is KOL's `MobileWork` with `tools`: the
// work fills the whole screen behind the top row, which has the name, what it is, and the rest of the tools behind the
// dots, and the foot's presses stand in KOL's bar. A Rail opens over the work, one at a time (`useRailsOpen`), and a
// swipe down, its handle or the press that opened it puts it away. The work is `data-density="desk"`: a module's front
// is drawn hardware at its own size, with none of mobile's type.
import { createContext, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { EditorShell, useMobile } from '@kolkrabbi/kol-component'
import { MobileWork, ToolRail } from '@kolkrabbi/kol-shell'

/* the tools as the dots' menu groups, a line where the dock draws one */
const menuOf = (tools) => tools.reduce((groups, t) => {
  if (t.divider) groups.push([])
  else groups.at(-1).push({ label: t.label, icon: t.icon, check: t.lit, run: t.onClick })
  return groups
}, [[]]).filter((g) => g.length)

/* mobile's place over the work and above the bar, for the output window (`OutputPicture.jsx`); null until it is on the
   page, undefined on a desk, where the window stands in the canvas */
export const WorkOverContext = createContext(undefined)

/**
 * @param {string}    title    what is open, in the top row on mobile
 * @param {string}    [sub]    what it is, under the name on mobile
 * @param {boolean}   [moved]  the work is away from where it opened, so mobile's top row is drawn see-through over it
 * @param {Array}     tools    the dock's tools; one named in `foot` is left out of mobile's dots, and so is one with `desk`
 * @param {Array}     foot     mobile's foot presses, `[{ id, icon, label, lit, onClick }]`
 * @param {ReactNode} left     the left Rail, while it is open
 * @param {ReactNode} right    the right Rail, while it is open
 * @param {Function}  onClose  shuts the open Rail on mobile
 */
export default function WorkScreen({ title, sub, moved = false, tools, foot, left, right, onClose, children }) {
  const mobile = useMobile()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [over, setOver] = useState(null)
  const [rest, setRest] = useState('half')
  if (!mobile) return (
    /* the docked shell is `h-full`: this box gives it the viewport's height */
    <div className="h-dvh">
      <EditorShell docked canvasBg="var(--kol-surface-primary)" toolbar={<ToolRail tools={tools} />} left={left} right={right}>{children}</EditorShell>
    </div>
  )
  const inFoot = foot.map((f) => f.id)
  const open = left ? 'left' : right ? 'right' : null
  const close = () => { setRest('half'); onClose() }
  const presses = foot.map((f) => (f.id === open ? { ...f, lit: true, onClick: close } : f))
  return (
    <WorkOverContext.Provider value={over}>
      <MobileWork title={title} sub={sub} moved={moved} tools={presses} more={menuOf(tools.filter((t) => !t.desk && !inFoot.includes(t.id)))}
        onBack={() => (state?.fromWork ? navigate(-1) : navigate('/'))} over={<span ref={setOver} className="contents" />}
        rail={open && { label: title, flush: true, content: left || right, rest, onRest: (r) => (r === 'min' ? close() : setRest(r)) }}>
        {children}
      </MobileWork>
    </WorkOverContext.Provider>
  )
}
