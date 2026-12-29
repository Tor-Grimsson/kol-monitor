// Module wrapper — KOL's ModuleFrame (kol-hardware; plan 20, 2026-12-26; kol-ds-ui
// plan-2026-12-09-fxr-forks-home 4.3) fed the rack's own state: the edit context and the case's power arrive as props.
import { createContext, useContext, useLayoutEffect } from 'react'
import { ModuleFrame } from '@kolkrabbi/kol-hardware'
import { useCasePower } from '../../hooks/useCasePower.jsx'
import { useField } from '../../field/FieldContext.jsx'
import FieldFrame from '../../field/FieldFrame.jsx'

export const ModuleEditContext = createContext(null)

/* in Work on mobile (`pages/PatchPage.jsx`) no frame is drawn: the module hands its face to the page, which makes rows
   of its controls (`chassis/moduleControls.js`) */
export const ModuleWorkContext = createContext(null)
function WorkFrame({ onFace, children }) {
  useLayoutEffect(() => { onFace(children) })
  return children
}

export default function Module(props) {
  const editCtx = useContext(ModuleEditContext)
  const { power } = useCasePower()
  /* on the open field (plan 21) the frame is an outline with the name above it */
  const field = useField()
  const onFace = useContext(ModuleWorkContext)
  if (onFace) return <WorkFrame onFace={onFace}>{props.children}</WorkFrame>
  if (field) return <FieldFrame powered={power} {...props} />
  return <ModuleFrame powered={power} editMode={editCtx?.editMode} onRemove={editCtx?.onRemove} {...props} />
}
