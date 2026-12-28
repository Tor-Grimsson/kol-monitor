// Module wrapper — KOL's ModuleFrame (kol-hardware; plan 20, 2026-12-26; kol-ds-ui
// plan-2026-12-09-fxr-forks-home 4.3) fed the rack's own state: the edit context and the case's power arrive as props.
import { createContext, useContext } from 'react'
import { ModuleFrame } from '@kolkrabbi/kol-hardware'
import { useCasePower } from '../../hooks/useCasePower.jsx'
import { useField } from '../../field/FieldContext.jsx'
import FieldFrame from '../../field/FieldFrame.jsx'

export const ModuleEditContext = createContext(null)

export default function Module(props) {
  const editCtx = useContext(ModuleEditContext)
  const { power } = useCasePower()
  /* on the open field (plan 21) the frame is an outline with the name above it */
  const field = useField()
  if (field) return <FieldFrame powered={power} {...props} />
  return <ModuleFrame powered={power} editMode={editCtx?.editMode} onRemove={editCtx?.onRemove} {...props} />
}
