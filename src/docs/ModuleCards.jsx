/* A group's modules in a doc (plan 28, 5.7): a ```block modules fence with the group's key inside, drawn from the registry: a card a
 * module, its picture and name, each going to the module's page. */
import { Link } from 'react-router-dom'
import { Card } from '@kolkrabbi/kol-component'
import { getModulesByCategory } from '../modules/registry'
import { PICTURES } from './content.js'

export default function ModuleCards({ source }) {
  const group = source.trim()
  return (
    <div data-module-cards={group} className="my-4 grid grid-cols-2 gap-4 md:grid-cols-3">
      {getModulesByCategory(group).map(({ type, label }) => (
        <Link key={type} to={`/docs/modules/${type}`} data-module-card={type} className="min-w-0 no-underline">
          <Card size="sm" title={label} className="h-full" media={(
            <div className="aspect-square p-4"><img src={PICTURES[`module-${type}.png`]} alt="" loading="lazy" className="size-full object-contain" /></div>
          )} />
        </Link>
      ))}
    </div>
  )
}
