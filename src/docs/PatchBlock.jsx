/* A patch in a doc (plan 23, 6.4): a ```block patch fence with the name inside, drawn from patches.js: its picture, what it is, how many
 * modules and cables, and Load. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@kolkrabbi/kol-component'
import { patches } from '../data/patches'
import { MODULE_DEFS } from '../modules/registry'

const slug = (name) => name.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '')

export default function PatchBlock({ source }) {
  const id = source.trim()
  const navigate = useNavigate()
  const [picture, setPicture] = useState(true)
  const patch = patches[id]
  if (!patch) return <p data-patch-block={id} className="kol-md-eyebrow">No patch is named {id}.</p>
  const mods = (patch.rows ?? []).flatMap((r) => r.modules ?? []).map((m) => MODULE_DEFS[m.type]).filter(Boolean)
  const labels = [...new Set(mods.filter((d) => d.category !== 'utility').map((d) => d.label))]
  return (
    <Card data-patch-block={id} size="sm" mediaLeft className="my-4"
      media={picture ? <img src={`/previews/patches/${id}.png`} alt="" onError={() => setPicture(false)} /> : null}
      description={`${mods.length} modules, ${patch.connections?.length ?? 0} cables`}
      action={<Button variant="grey" size="sm" onClick={() => navigate(`/rack/patch/${slug(id)}`)}>Load</Button>}>
      {patch.description && <p className="m-0">{patch.description}</p>}
      {labels.length > 0 && <p className="m-0 mt-3 text-oq-64">{labels.join(', ')}</p>}
    </Card>
  )
}
