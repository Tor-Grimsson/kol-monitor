// usePatchFile — save/load rack state as JSON files
import { readPatches } from './readPatch.js'

/* THE PATCH, AS DATA — rows in left-to-right order with each module's offset and non-default state, the
   cables, the modules that are on. One shape for the file Export writes and the library Save keeps
   (plan 13 W7; the Patch module's clipboard copy built the same thing by hand). */
export function snapshotPatch(rack, connections, modulesRef, name = 'Untitled', description) {
  const modules = modulesRef.current
  const rows = rack.rows.map(row => ({
    height: row.height,
    modules: [...row.modules]
      .sort((a, b) => a.offset - b.offset)
      .map(m => {
        const entry = { type: m.type, id: m.id, offset: m.offset }
        const state = modules.get(m.id)?.stateRef?.current
        if (state && Object.keys(state).length > 0) entry.state = { ...state }
        return entry
      }),
  }))
  const on = []
  for (const [id, mod] of modules) if (mod.enabledRef?.current) on.push(id)
  const patch = { name, caseHp: rack.caseHp, side: rack.side, rows, connections: connections.map(c => ({ ...c })), on }
  if (description) patch.description = description
  return patch
}

export function savePatchFile(rack, connections, modulesRef, name = 'Untitled', description) {
  downloadPatch(snapshotPatch(rack, connections, modulesRef, name, description))
}

/* a patch object → the Export file; the Library's download control writes the same file */
export function downloadPatch(patch, name = patch.name || 'Untitled') {
  const json = JSON.stringify(patch, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const date = new Date().toISOString().slice(0, 10)
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  a.download = `monitor-${slug}-${date}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/* the browser's file picker, for patch files: the files, or null when none was picked */
export const pickPatchFiles = (multiple = false) => new Promise((resolve) => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.multiple = multiple
  input.onchange = () => resolve(input.files?.length ? [...input.files] : null)
  input.addEventListener('cancel', () => resolve(null))
  input.click()
})

/* THE RACK'S IMPORT: resolves the one patch in the picked file, or null when there is none to load. It says why itself,
   and what of the patch Monitor cannot read. A file of several patches goes in through Home (`importPatches.js`). */
export async function loadPatchFile(modal) {
  const [file] = await pickPatchFiles() ?? []
  if (!file) return null
  let found
  try { found = readPatches(await file.text(), file.name) } catch (e) { await modal?.alert(e.message); return null }
  const [patch] = found.patches
  if (found.patches.length > 1 || found.bad.length || patch.versions.length) { await modal?.alert('That file holds more than one patch. Import it on Home.'); return null }
  if (patch.notes.length) await modal?.alert(patch.notes.join('\n'))
  return patch.data
}
