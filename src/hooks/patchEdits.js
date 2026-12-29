// patchEdits — what was changed in a patch in Work on mobile (`pages/PatchPage.jsx`), kept until the browser's tab is
// closed. Work writes it, and the Rack reads it when Work's Open in rack sends the patch over, so nothing is lost on
// the way. The save itself is not touched: Save in the Patch module is what makes a new one.
const KEY = (id) => `work-patch:${id}`
const held = new Map()

export function keepEdits(id, patch) {
  held.set(id, patch)
  try { sessionStorage.setItem(KEY(id), JSON.stringify(patch)) } catch { /* no room: kept for this page's life */ }
}

export function editsOf(id) {
  if (!id) return null
  if (held.has(id)) return held.get(id)
  try { return JSON.parse(sessionStorage.getItem(KEY(id))) } catch { return null }
}

export function dropEdits(id) {
  held.delete(id)
  try { sessionStorage.removeItem(KEY(id)) } catch { /* storage unavailable */ }
}
