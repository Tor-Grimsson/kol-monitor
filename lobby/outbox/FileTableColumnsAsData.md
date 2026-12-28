# FileTableColumnsAsData — fileTable takes its columns as data, and draws Active in file

**Filed:** 2026-12-28 → **kol-ds-ui**
**Entry:** `~/dev/projects/kol-ds-ui/.kol/llm-context/lobby-history/done/FileTableColumnsAsData.md`
**Ledger:** `~/dev/projects/kol-ds-ui/lobby/INDEX.md` — **the truth about this ticket**
**Last known:** 🟢 `closed` 2026-12-28, kol-component 0.470.0, synced 2026-12-28

## Why it went there

Monitor's Home lists saves in `FileTable` (kol-component 0.468.0). The head shows Created, Active in file and Size, and all three cells are blank. Two are Monitor's to fill (it never handed `created` or `size`). The third cannot be filled by anyone: line 82 draws the Active in file cell as an empty `<span role="cell">` whatever the row holds. A column whose head is drawn and whose cell is hard-coded empty reads as a bug in every app that uses the table.

## What stays here

Monitor must update to kol-component 0.470.0, kol-shell 0.186.0 and kol-theme 0.310.0, hand `created`, `size` and `active`, pass `columns` to add Modules and Cables, and sort the rows on `onSort`. Look at the default table once, since that form was not compared box for box.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.3): Home hands `created`, `active` and `size`, and the heads sort through `onSort`. The default columns are kept, so no Modules or Cables column.

## ✅ RETURNED: 2026-12-28, kol-component 0.470.0

🟢 `closed` in **kol-ds-ui**. `FileTable` takes `columns` (`{ accessor, header, width, phone, sortable, render }`: `key` is `accessor`, `label` is `header`, `hideOnPhone` is `phone: false`) and `onSort(accessor)`, with the app holding the sort and passing the rows sorted. Active in file draws `file.active` and an empty value draws a dash. Not measured: the default table with `onSettings` or `onRemove` was not compared box for box, its widths are carried over.

**Remainder here:** none. Done 2026-12-28 (plan 28, 5.3): Home hands `created`, `active` and `size`, and the heads sort through `onSort`. The default columns are kept, so no Modules or Cables column.
