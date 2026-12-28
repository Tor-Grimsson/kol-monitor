/**
 * mergeLibrary — the user's saves on this device + the rows in D1, newest wins.
 * Pure, so `scripts/check-library-merge.mjs` runs it without a browser.
 * Copied verbatim from kol-mirror (2026-10-15, plan 13 W7) — the same sync, the same rules.
 *
 * A save's stamp is the newer of `savedAt` and `starredAt` (`stampOf`): a star syncs and does
 * not count as an edit, so Last modified stays (plan 28, 5.1). A remote
 * tombstone drops a local save only when it is newer than the save (a delete on one
 * machine must not eat a save made later on another). A local save the remote lacks
 * is kept and pushed up — a machine that saved signed-out reconciles on sign-in.
 *
 * @param {Array} local   the saved items (no presets)
 * @param {Array} rows    `{ id, spec, updatedAt, deleted }` from the API, kind already filtered
 * @returns {{ next: Array, pushes: Array }}  the new local list, and the items to PUT
 */
export const stampOf = (item) => Math.max(item.savedAt ?? 0, item.starredAt ?? 0)

export function mergeLibrary(local, rows) {
  const remote = new Map(rows.map((r) => [r.id, r]))
  const next = []
  const pushes = []
  for (const l of local) {
    const r = remote.get(l.id)
    if (!r) { next.push(l); pushes.push(l); continue }
    if (r.deleted) { if (stampOf(l) > r.updatedAt) { next.push(l); pushes.push(l) } continue }
    if (r.updatedAt >= stampOf(l)) next.push(r.spec)
    else { next.push(l); pushes.push(l) } // starred or edited here while signed out
  }
  const seen = new Set(local.map((l) => l.id))
  for (const r of rows) if (!r.deleted && !seen.has(r.id)) next.push(r.spec)
  return { next, pushes }
}
