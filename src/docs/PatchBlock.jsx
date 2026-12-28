/* A patch in a doc (plan 23, 6.4): a ```block patch fence with the name inside, drawn from patches.js: its picture, what it is, how many
 * modules and cables, and Load. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@kolkrabbi/kol-component'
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
    <section data-patch-block={id} className="my-4 flex gap-4 rounded-(--kol-radius-8) border border-(--kol-ui-line) bg-surface-secondary p-4 max-md:flex-col">
      {picture && <img src={`/previews/patches/${id}.png`} alt="" onError={() => setPicture(false)} className="aspect-square w-40 shrink-0 rounded-(--kol-radius-4) object-cover" />}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <span className="kol-md-eyebrow">{mods.length} modules, {patch.connections?.length ?? 0} cables</span>
          <Button variant="grey" size="sm" onClick={() => navigate(`/rack/patch/${slug(id)}`)}>Load</Button>
        </header>
        {patch.description && <p className="m-0 text-fg-64">{patch.description}</p>}
        {labels.length > 0 && <p className="m-0 text-fg-32">{labels.join(', ')}</p>}
      </div>
    </section>
  )
}
