// moduleControls — a module's controls as rows for Work on mobile, read off the module itself: the element it draws
// (`modules/utility/Module.jsx` hands it over) and its names in the registry. No list is written per module. A module
// with a body in `field/bodies.js` gives its parts; any other face is a plain function of its props, so it is called
// and what it draws is walked until a part that has a `value` and an `onChange`.
import { Children, isValidElement } from 'react'
import { LedKey, LedToggle, ModuleJoystick } from '@kolkrabbi/kol-hardware'
import { BODIES } from '../field/bodies.js'
import Face from '../field/Face.jsx'
import { MODULE_DEFS } from '../modules/registry'

const JACKS = ['input', 'output', 'display']
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const plain = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const isIn = (short, long) => { let i = 0; for (const c of long) if (c === short[i]) i++; return i === short.length }
const partsOf = (type) => (MODULE_DEFS[type]?.controls ?? []).filter((c) => !JACKS.includes(c.type))
/* `Rise 1/2`, `rX/rY/rZ` and `Level a–d` say several controls at once, so they are no one control's name */
const several = (name) => /[/–]/.test(name)

/* the face's word (`dep`) as the registry says it (`Depth`), when only one name can be meant; `head 1` of its `Head 1–4` */
function nameOf(type, word, kind) {
  const said = String(word ?? '').trim(), w = plain(said)
  if (!w) return ''
  const names = partsOf(type).map((c) => c.name).filter((n) => !several(n))
  const near = names.filter((n) => plain(n)[0] === w[0] && isIn(w, plain(n)))
  const found = names.find((n) => plain(n) === w) ?? (/^[a-z]{2,}$/i.test(said) && near.length === 1 ? near[0] : null)
  if (found) return cap(found)
  const [, head, at] = /^(.*?)\s*([a-z0-9])$/i.exec(said) ?? []
  const row = at && (!head || /\s/.test(said)) && partsOf(type).find((c) => {
    const r = /^(.*)\s([a-z0-9])–([a-z0-9])$/i.exec(c.name)
    return r && r[2] <= at && at <= r[3] && (head ? isIn(plain(head), plain(r[1])) : (c.type === 'toggle') === (kind === 'switch'))
  })
  return row ? `${cap(row.name.replace(/\s\S+$/, ''))} ${at}` : cap(said)
}
/* a choice with no word of its own on the face: the registry's selector or toggle that has those options */
function choiceOf(type, titles, used) {
  const same = used.get(titles.join())
  if (same) return same
  const name = findChoice(type, titles, used)
  used.set(titles.join(), name)
  return name
}
function findChoice(type, titles, used) {
  const free = partsOf(type).filter((c) => ['selector', 'dropdown', 'toggle'].includes(c.type) && ![...used.values()].includes(cap(c.name)))
  const has = (c) => String(c.options ?? (c.type === 'toggle' ? c.name : '')).split(/[,|/]/).map(plain).filter(Boolean)
  const said = titles.map(plain)
  const score = (c) => said.filter((t) => t && has(c).some((o) => o === t || (o.length > 1 && t.length > 1 && o[0] === t[0] && (isIn(o, t) || isIn(t, o))))).length / said.length
  const best = free.map((c) => [score(c), c]).sort((a, b) => b[0] - a[0])[0]
  const c = best?.[0] >= 0.5 ? best[1] : titles.length > 2 ? free.find((x) => x.type !== 'toggle' && !x.options) : free.filter((x) => x.type === 'toggle').length === 1 ? free.find((x) => x.type === 'toggle') : null
  if (!c) return 'Mode'
  return cap(c.name)
}

const option = (o) => { const [value, label] = o !== null && typeof o === 'object' ? [o.value, o.label ?? o.text ?? o.value] : [o, o]; return { value, label: cap(String(label)) } }

function leaf(p, word) {
  const label = p.label ?? word ?? p.title ?? p['aria-label'] ?? ''
  if (typeof p.onCommit === 'function') return { kind: 'text', label, value: String(p.value ?? ''), set: p.onCommit }
  const options = p.options ?? p.items
  if (Array.isArray(options)) return { kind: 'choice', label, value: p.value, options: options.map(option), set: p.onChange }
  if (p.labelA !== undefined && p.positions === 3) return { kind: 'choice', label: '', value: p.value, options: [p.labelA, p.labelB, p.labelC].map((l, value) => ({ value, label: cap(String(l ?? value + 1)) })), set: p.onChange }
  if (p.labelA && p.labelB) return { kind: 'choice', label: '', value: !!p.value, options: [{ value: true, label: cap(p.labelA) }, { value: false, label: cap(p.labelB) }], set: p.onChange }
  if (typeof p.value === 'boolean') return { kind: 'switch', label: label || p.labelA || p.labelB || '', value: p.value, set: p.onChange }
  if (typeof p.value === 'number') return { kind: 'slider', label, value: p.value, min: p.min ?? (p.bipolar ? -100 : 0), max: p.max ?? 100, step: p.step ?? 1, rest: p.defaultValue ?? (p.bipolar ? 0 : undefined), set: p.onChange }
  if (typeof p.value === 'string') return { kind: 'text', label, value: p.value, set: p.onChange }
  return null
}

function fromBody(b) {
  return [
    ...(b.selects ?? []).map((s) => leaf({ ...s, options: s.options })),
    ...(b.faders ?? []).flatMap((f) => [leaf(f), ...(f.on ? [leaf({ ...f.on, label: `${f.label} on` })] : [])]),
    ...(b.knobs ?? []).map((k) => leaf(k)),
    ...(b.flips ?? []).map((f) => leaf(f)),
    ...(b.toggles ?? []).map((t) => leaf(t)),
  ]
}

/* the word a face prints beside a part that has none of its own, and the small words of a switch with three places */
const textOf = (el, css) => (typeof el.props.className === 'string' && el.props.className.includes(css) && ['string', 'number'].includes(typeof el.props.children) ? String(el.props.children) : null)
function printed(children, css, depth, found = []) {
  Children.forEach(children, (el) => {
    if (!isValidElement(el) || typeof el.type !== 'string') return
    const t = textOf(el, css)
    if (t !== null) found.push({ text: t, on: el.props.className.includes('text-fg-72') })
    else if (depth > 1) printed(el.props.children, css, depth - 1, found)
  })
  return found
}
/* a part with none of those is named by the prop it writes to: `onAttenChange` is `atten` */
const propOf = (props, fn) => { const key = Object.keys(props ?? {}).find((k) => props[k] === fn && /^on[A-Z].*Change$/.test(k)); return key && key.slice(2, -6).replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase() }

function walk(node, out, at) {
  Children.forEach(node, (el) => {
    if (!isValidElement(el)) return
    const { type, props: p } = el
    if (type === Face) {
      const { type: kind, hardware: Hardware, ...rest } = p
      if (BODIES[kind]) out.push(...fromBody(BODIES[kind](rest)))
      else open(Hardware, rest, out, at)
      return
    }
    if (type === ModuleJoystick) {
      /* the pad's place is 0 to 100 from the top left; its jacks say it from the middle, up and right */
      const said = [['a', (50 - p.y) * 2, (v) => p.onMove(p.x, 50 - v / 2)], ['b', (p.x - 50) * 2, (v) => p.onMove(50 + v / 2, p.y)], ['c', (p.z - 50) * 2, (v) => p.onZChange(50 + v / 2)]]
      out.push(...said.map(([label, value, set]) => ({ kind: 'slider', label, value, min: -100, max: 100, step: 1, rest: 0, set })))
      out.push({ kind: 'switch', label: 'snap', value: !!p.snap, set: p.onSnapChange })
      return
    }
    if (p.momentary) return
    if (type === LedKey) { if (p.active !== undefined && !p.disabled) out.push({ kind: 'key', label: p.title ?? at.word ?? '', value: !!p.active, set: p.onClick, group: at.group }); return }
    const set = p.onChange ?? p.onCommit
    if (typeof set === 'function' && p.value !== undefined) {
      const word = propOf(at.props, set) ?? at.word
      /* a lamp that is always lit and steps through the words beside it */
      if (type === LedToggle && at.small?.length > 1 && at.small.some((x) => x.on)) out.push({ kind: 'choice', label: word, value: at.small.findIndex((x) => x.on), options: at.small.map((x, value) => ({ value, label: cap(x.text) })), set, steps: true })
      else out.push(leaf(p.positions === 3 && !p.labelA && at.small?.length === 3 ? { ...p, label: word, options: at.small.map((x, value) => ({ value, label: x.text })) } : p, word))
      return
    }
    const next = { ...at, group: typeof type === 'string' ? {} : at.group }
    if (typeof p.label === 'string' && p.children && !p.asChild) next.word = p.label
    if (typeof type === 'string') {
      const word = printed(p.children, 'kol-hw-label', 2), small = printed(p.children, 'kol-hw-micro', 3)
      if (word.length === 1) next.word = word[0].text
      if (small.length) next.small = small
    }
    if (typeof type === 'function' && !p.children && !p.port && !p.moduleId && open(type, p, out, next)) return
    if (p.children) walk(p.children, out, next)
  })
}
/* a part with state of its own cannot be called here; it is passed over */
function open(type, props, out, at) {
  try { walk(type(props), out, { ...at, props }); return true } catch { return false }
}

/* keys side by side are one choice when one of them is lit, else a switch each */
function joinKeys(list) {
  const out = []
  for (let i = 0; i < list.length;) {
    if (list[i].kind !== 'key') { out.push(list[i++]); continue }
    const group = []
    while (list[i]?.kind === 'key' && (!group.length || list[i].group === group[0].group)) group.push(list[i++])
    if (group.length > 1 && group.filter((k) => k.value).length === 1) {
      out.push({ kind: 'choice', label: '', value: group.findIndex((k) => k.value), options: group.map((k, value) => ({ value, label: cap(String(k.label)) })), set: (v) => group[v].set() })
    } else out.push(...group.map((k) => ({ ...k, kind: 'switch' })))
  }
  return out
}

/** The controls of a module of `type`, from the element its `Module` frame holds. A part no word can be found for is left out. */
export function controlsOf(type, element) {
  const found = [], used = new Map()
  walk(element, found, { group: {} })
  const numbers = partsOf(type).filter((c) => c.type === 'numeric').flatMap((c) => c.name.split('/').map(plain))
  const list = joinKeys(found.filter(Boolean)).map((c) => ({
    ...c,
    kind: c.kind === 'slider' && numbers.includes(plain(c.label)) ? 'number' : c.kind,
    label: c.kind === 'choice' && !c.label ? choiceOf(type, c.options.map((o) => o.label), used) : nameOf(type, c.label, c.kind),
  })).filter((c) => c.label)
  /* a value and its own switch say one word on the face: `Head 1` and `Head 1 on` */
  for (const c of list) if (c.kind === 'switch' && list.some((o) => o.kind !== 'switch' && o.label === c.label)) c.label = `${c.label} on`
  const count = {}, seen = {}
  for (const c of list) count[c.label] = (count[c.label] ?? 0) + 1
  return list.map((c) => {
    seen[c.label] = (seen[c.label] ?? 0) + 1
    const label = count[c.label] > 1 ? `${c.label} ${seen[c.label]}` : c.label
    return { ...c, id: label, label }
  })
}
