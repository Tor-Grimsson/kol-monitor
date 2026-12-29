// importPatches — Home's Import: picked patch files become saves in the library, and what could not come along is said.
import { pickPatchFiles } from './usePatchFile.js'
import { readPatches } from './readPatch.js'
import { addImported } from './useLibraryStore.js'

/** The saves made, or an empty list. */
export async function importPatches(modal) {
  const files = await pickPatchFiles(true)
  if (!files) return []
  const patches = [], says = []
  let fxr = false
  for (const file of files) {
    try {
      const found = readPatches(await file.text(), file.name)
      patches.push(...found.patches)
      fxr ||= !!found.fxr
      for (const name of found.bad) says.push(`${name}: could not be read.`)
    } catch (e) { says.push(files.length > 1 ? `${file.name}: ${e.message}` : e.message) }
  }
  const several = patches.length > 1
  for (const p of patches) for (const note of p.notes) says.push(several ? `${p.name}: ${note}` : note)
  let made = []
  if (patches.length) {
    made = addImported(patches)
    if (!made) { await modal.alert('This browser has no room left for that. Nothing was imported.'); return [] }
    /* fxr keeps a patch's older versions; Monitor has no version history, so each is a save of its own */
    const versions = patches.flatMap((p) => p.versions)
    if (versions.length && await modal.confirm(`Import ${versions.length} older ${versions.length === 1 ? 'version' : 'versions'} too? Each becomes a save of its own.`, { okLabel: 'Import', cancelLabel: 'Skip' })) {
      if (addImported(versions)) for (const v of versions) for (const note of v.notes) says.push(`${v.name}: ${note}`)
      else says.push('This browser has no room left for the older versions. They were not imported.')
    }
  }
  if (fxr) says.push('Stars and folders stay in fxr.')
  if (says.length) await modal.alert(says.join('\n'))
  return made
}
