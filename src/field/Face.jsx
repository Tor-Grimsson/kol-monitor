// Face — the one line a module file mounts its panel through (plan 21, 2.2). On the rack it is the kol-hardware
// face, untouched. On the open field, a module that has an outline body in `bodies.js` draws that instead, fed
// the same props.
import { useField } from './FieldContext.jsx'
import { BODIES } from './bodies.js'
import OutlineBody from './OutlineBody.jsx'

export default function Face({ type, hardware: Hardware, ...props }) {
  const field = useField()
  const body = field && BODIES[type]
  if (body) return <OutlineBody id={props.id} {...body(props)} />
  return <Hardware {...props} />
}
