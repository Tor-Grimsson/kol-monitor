/* The old module and patch pages' addresses (plan 23, 6.5): `/library/module/<type>` and `/library/patch/<name>` land
 * on the module's page and on the doc heading that holds the patch's block. One that has no doc goes to the Library. Loaded with the docs. */
import { Navigate, useParams } from 'react-router-dom'
import { headingId } from '@kolkrabbi/kol-framework'
import { moduleDoc, patchDoc } from './content.js'

export default function DocRedirect({ kind }) {
  const { id } = useParams()
  const to = kind === 'module' ? moduleDoc(id) : patchDoc(id, headingId)
  return <Navigate to={to ?? '/library'} replace />
}
