/* A module in a doc (plan 23, 6.3): a ```block module fence with the key inside, drawn from the registry: size, group, its ports and
 * controls, and Insert. What it does is the page's own text over it (plan 28, 5.7). Local until it has settled; then a general hook for blocks goes up to KOL. */
import { useNavigate } from 'react-router-dom'
import { Button } from '@kolkrabbi/kol-component'
import { MODULE_DEFS } from '../modules/registry'

const KIND = { knob: 'Knob', input: 'In', output: 'Out', selector: 'Select', toggle: 'Toggle', button: 'Button' }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export default function ModuleBlock({ source }) {
  const id = source.trim()
  const navigate = useNavigate()
  const mod = MODULE_DEFS[id]
  if (!mod) return <p data-module-block={id} className="kol-md-eyebrow">No module is named {id}.</p>
  return (
    <section data-module-block={id} className="my-4 flex flex-col gap-3 rounded-(--kol-radius-8) border border-(--kol-ui-line) bg-surface-secondary p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <span className="kol-md-eyebrow">{mod.hp}HP, {mod.u}U, {cap(mod.category)}</span>
        <Button variant="grey" size="sm" onClick={() => navigate(`/create?insert=${id}`)}>Insert</Button>
      </header>
      {mod.controls?.length > 0 && (
        <table className="w-full border-collapse text-left">
          <tbody>
            {mod.controls.map((c, i) => (
              <tr key={i} className="border-t border-(--kol-ui-line) align-top">
                <td className="kol-md-eyebrow w-16 py-1.5 pr-3">{KIND[c.type] ?? c.type}</td>
                <td className="w-40 py-1.5 pr-3 text-fg-96">{c.name}</td>
                <td className="py-1.5 text-fg-64">{c.description}{(c.range ?? c.signal ?? c.options) ? ` (${c.range ?? c.signal ?? c.options})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
