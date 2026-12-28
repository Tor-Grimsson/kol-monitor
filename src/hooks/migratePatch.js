// migratePatch — a patch saved before plan 28 may hold a `raster` module, which left the tree. Each becomes a Rasterize
// feeding the module that does its saved mode, with its knobs and its three cables. Every patch from outside the app's
// own code goes through here once, where it comes in: the library, a patch file, the session's custom patch.
// This file is the only place that still knows the type `raster`. It imports nothing, so the library store can use it.

// modules whose `out` is a picture: Rasterize takes no picture in, so a cable from one goes straight to the effect
const PICTURES = new Set(['rasterize', 'input', 'rastergen', 'fx', 'tape', 'feedback', 'mix', 'color', 'slitEcho'])

// `res` was cells across the picture; the units want a cell's size in pixels of a 960 wide one
const cell = (res) => 960 / (16 + res * 0.8)
// `fade` was what was left of the history after a sixtieth of a second; Smear wants tenths of a second until it is gone
const tenths = (fade) => Math.max(1, Math.round((Math.log(0.01) / Math.log(0.5 + fade * 0.0049) / 60) * 10))
// an FX with one unit in the first slot; `m1` stands in for the old `amt` input, pointed at the knob `amt` became
const fx = (unit, knobs, target, depth = 100) => ({ type: 'fx', port: 'm1', state: { u0: unit, ...Object.fromEntries(knobs.map((v, i) => [`s0k${i}`, Math.round(v)])), m1t: target, m1d: depth } })

// by mode: the module, the port the `amt` cable moves to, and the saved values
const MODES = {
  // Feedback has no zoom, which is what `amt` was here: it is carried to `mix`, kept high enough that the trail stays
  fb: ({ amt, fade }) => ({ type: 'feedback', port: 'mix', state: { decay: Math.round(50 - fade * 0.49), mix: Math.round(90 + amt * 0.1) } }),
  smr: ({ amt, fade }) => fx('smear', [amt, tenths(fade)], 's0k0'),
  blr: ({ amt }) => ({ type: 'color', port: 'blur', state: { blur: amt } }),
  // the old ring reached 23 sixtieths of a second back, this one 31 thirtieths: 37 hundredths of it
  slit: ({ amt, res }) => fx('slitscan', [amt * 0.37, 4 + res * 0.44, 0], 's0k0', 37),
  dith: ({ amt, res }) => fx('dither', [Math.min(16, cell(res)), amt, 0, 0], 's0k1'),
  ascii: ({ amt, res }) => fx('ascii', [Math.min(32, cell(res)), 50 + amt, 0], 's0k1'),
}

function migrateOne(patch, old) {
  const { mode, amt = 60, res = 50, fade = 70 } = old.state ?? {}
  const { type, port, state } = (MODES[mode] ?? MODES.fb)({ amt, res, fade })
  const id = `${old.id}_${type}`
  const types = new Map(patch.rows.flatMap((r) => r.modules.map((m) => [m.id, m.type])))
  // Rasterize keeps the id, so the cables on `in` and `pen` stay as they are; both start at the old place and the load
  // moves what stands in the way (`loadPreset`)
  const rows = patch.rows.map((r) => ({ ...r, modules: r.modules.flatMap((m) => (m === old ? [{ type: 'rasterize', id: m.id, offset: m.offset }, { type, id, offset: m.offset, state }] : [m])) }))
  const connections = [{ fromModuleId: old.id, fromPort: 'out', toModuleId: id, toPort: 'in' }]
  for (const c of patch.connections ?? []) {
    if (c.toModuleId !== old.id) connections.push(c)
    else if (c.toPort === 'amt') connections.push({ ...c, toModuleId: id, toPort: port })
    else if (c.toPort === 'in' && PICTURES.has(types.get(c.fromModuleId))) { connections.shift(); connections.unshift({ ...c, toModuleId: id }) }
    else connections.push(c)
  }
  const next = { ...patch, rows, connections }
  if (patch.on?.includes(old.id)) next.on = [...patch.on, id]
  // a stage's faders, and a field's units
  if (patch.cv) next.cv = patch.cv.map((c) => (c.module === old.id && c.port === 'amt' ? { ...c, module: id, port } : c))
  if (patch.units) next.units = patch.units.map((u) => (u.members.includes(old.id) ? { ...u, members: [...u.members, id], shown: u.shown.map((k) => (k === `${old.id}:in:amt` ? `${id}:in:${port}` : k)) } : u))
  return next
}

export function migratePatch(patch) {
  const old = Array.isArray(patch?.rows) ? patch.rows.flatMap((r) => r.modules ?? []).filter((m) => m.type === 'raster') : []
  return old.reduce(migrateOne, patch)
}
