// PatchPage — `/patch/<id>`, a patch in Work on mobile (kol-ds-ui plan 2026-12-29, 6.3): KOL's `MobileWork` with the
// patch's live output as the picture and a Rail of its modules as tabs, each module's own controls as rows
// (`chassis/moduleControls.js`). The modules run here as they do in the rack, out of sight, so a slider moves the picture.
// What is changed is kept (`hooks/patchEdits.js`) and Open in rack takes it along. A desk has the rack for this and is sent there.
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ControlGroup, ControlSlider, Input, MenuDropdown, Switch } from '@kolkrabbi/kol-component'
import { MobileFileList, MobileWork, PhoneRailPage } from '@kolkrabbi/kol-shell'
import { useFrame } from '../chassis/AppFrame.jsx'
import { controlsOf } from '../chassis/moduleControls.js'
import { pictureModule, useModulePicture } from '../chassis/OutputPicture.jsx'
import { runAllCanvasDraws } from '../hooks/useCanvasLoop.js'
import { useCasePower } from '../hooks/useCasePower.jsx'
import { addToLibrary, findSaved, isSavedId, useOpened } from '../hooks/useLibraryStore'
import { ModuleInitContext } from '../hooks/useModuleEnabled'
import { useModuleRegistry } from '../hooks/useModuleRegistry.jsx'
import { dropEdits, editsOf, keepEdits } from '../hooks/patchEdits.js'
import { downloadPatch, snapshotPatch } from '../hooks/usePatchFile.js'
import { usePatchRouting } from '../hooks/usePatchRouting.jsx'
import { useRack } from '../hooks/useRackContext.jsx'
import { RenderControlProvider } from '../hooks/useRenderControl'
import { useRenderLoop } from '../hooks/useRenderLoop'
import { MODULE_DEFS } from '../modules/registry'
import { ROW_HEIGHT, hpToPx } from '../modules/utility/eurorack'
import { ModuleWorkContext } from '../modules/utility/Module.jsx'
import { useHomeProps } from './HomePage'
import { TYPE_WORDS, newestFirst, rowOf, shippedType, useSavedVerbs, useShippedVerbs } from './files.jsx'
import { dataOf, useShipped } from './shipped'

export default function PatchPage() {
  const { id } = useParams()
  const { phone } = useFrame()
  const { home } = useHomeProps()
  const shipped = useShipped()
  const saved = isSavedId(id)
  const list = saved ? newestFirst(home.files).filter((f) => f.kind !== 'stage') : shipped.patches.filter((f) => f.kind !== 'stage')
  const file = list.find((f) => f.id === id)
  if (!file) return <Navigate to={saved ? '/saved' : '/library'} replace />
  const rackPath = `/rack/patch/${saved ? file.id : file.src}`
  if (!phone) return <Navigate to={rackPath} replace state={{ edits: id }} />
  return <Patch key={id} file={file} list={list} saved={saved} data={saved ? findSaved(id).data : dataOf(file)} rackPath={rackPath} home={home} shipped={shipped} />
}

/* a module that runs with its front out of sight; the one whose canvas is the picture is laid out larger, so the copy is sharp */
const Running = memo(function Running({ mod, zoom, onFace }) {
  const def = MODULE_DEFS[mod.type]
  const report = useCallback((face) => onFace(mod.id, mod.type, face), [mod, onFace])
  if (!def) return null
  const Comp = def.component
  return (
    <div data-module-id={mod.id} className="absolute top-0 left-0 overflow-hidden" style={{ width: hpToPx(mod.hp), height: ROW_HEIGHT[(def.u || 3) === 1 ? '1u' : '3u'], zoom }}>
      <ModuleWorkContext.Provider value={report}>
        <ModuleInitContext.Provider value={mod.state}><Comp id={mod.id} init={mod.state} /></ModuleInitContext.Provider>
      </ModuleWorkContext.Provider>
    </div>
  )
})

function control(c, set) {
  if (c.kind === 'slider') return <ControlGroup aria-label={c.label} value={Number(c.value) || 0} onChange={set} min={c.min} max={c.max} step={c.step} defaultValue={c.rest} readout="text"><ControlSlider /></ControlGroup>
  if (c.kind === 'switch') return <Switch aria-label={c.label} checked={c.value} onChange={() => set(!c.value)} />
  if (c.kind === 'choice') return <MenuDropdown ariaLabel={c.label} className="min-w-0 flex-1" value={c.value} options={c.options} onChange={set} />
  if (c.kind === 'number') return <Input key={c.value} value={String(c.value)} inputMode="numeric" aria-label={c.label} className="min-w-0 flex-1" onCommit={(v) => { if (v.trim() && !isNaN(Number(v))) set(Number(v)) }} />
  return <Input key={c.value} text value={c.value} aria-label={c.label} className="min-w-0 flex-1" onCommit={set} />
}

const same = (a, b) => a?.length === b.length && a.every((c, i) => c.id === b[i].id && c.kind === b[i].kind && c.value === b[i].value)
/* one drag of a slider is one step back */
const ONE_CHANGE = 600

function Patch({ file, list, saved, data, rackPath, home, shipped }) {
  const navigate = useNavigate()
  const { id } = file
  const rack = useRack()
  const routing = usePatchRouting()
  const { modulesRef } = useModuleRegistry()
  const { power, timingRef } = useCasePower()
  const { controlRef } = useRenderLoop(modulesRef, routing.connectionsRef, power, timingRef)
  useOpened(id)

  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    const p = editsOf(id) ?? data
    /* a patch that does not say which modules are on opens with all of them on, so there is a picture */
    rack.loadPreset({ ...p, on: p.on ?? p.rows.flatMap((r) => r.modules.map((m) => m.id)) })
    routing.loadPatch(p.connections ?? [])
    setReady(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once a patch: the page is keyed by it
  const modules = useMemo(() => (ready ? rack.rows.flatMap((r) => [...r.modules].sort((a, b) => a.offset - b.offset)) : []), [ready, rack.rows])
  const picture = useMemo(() => (ready ? pictureModule(rack.rows, routing.connections) : null), [ready, rack.rows, routing.connections])

  const faces = useRef(new Map())
  const [, setSeen] = useState(0)
  const onFace = useCallback((mod, type, face) => {
    const next = controlsOf(type, face), was = faces.current.get(mod)
    faces.current.set(mod, next)
    if (!same(was, next)) setSeen((n) => n + 1)
  }, [])

  /* what was changed, as the patch it makes; `live` is what the last render held, for the moment the page is left */
  const changed = useRef(!!editsOf(id))
  const live = useRef(null)
  live.current = { rack, connections: routing.connections }
  const now = () => (changed.current ? { ...data, ...snapshotPatch(live.current.rack, live.current.connections, modulesRef, file.name, data.description) } : data)
  const keep = useRef(null)
  const gone = useRef(false)
  const save = () => { clearTimeout(keep.current); keep.current = null; if (changed.current && !gone.current) keepEdits(id, now()) }
  useLayoutEffect(() => () => save(), []) // eslint-disable-line react-hooks/exhaustive-deps -- as the page is left

  const [playing, setPlaying] = useState(true)
  const play = () => { if (playing) controlRef.current.pause(); else controlRef.current.resume(); setPlaying(!playing) }
  const [past, setPast] = useState([])
  const [next, setNext] = useState([])
  const moving = useRef(null)
  const still = useRef(null)
  const put = (mod, key, value) => {
    const part = () => faces.current.get(mod)?.find((c) => c.id === key)
    part()?.set(value)
    /* a part that only steps is stepped until it is there */
    const c = part()
    const step = (left) => requestAnimationFrame(() => { const at = part(); if (left > 0 && at && at.value !== value) { at.set(); step(left - 1) } })
    if (c?.steps) step(c.options.length)
    changed.current = true
    clearTimeout(keep.current)
    keep.current = setTimeout(save, 400)
    /* drawn twice: the picture is copied before the module it is copied from draws */
    if (!playing) requestAnimationFrame(() => { controlRef.current.stepFrame(0); runAllCanvasDraws(); runAllCanvasDraws() })
  }
  const change = (mod, c, to) => {
    const key = `${mod}:${c.id}`, on = moving.current === key
    moving.current = key
    clearTimeout(still.current)
    still.current = setTimeout(() => { moving.current = null }, ONE_CHANGE)
    setPast((l) => (on && l.length ? [...l.slice(0, -1), { ...l.at(-1), to }] : [...l, { mod, key: c.id, from: c.value, to }]))
    setNext([])
    put(mod, c.id, to)
  }
  const undo = () => { moving.current = null; const s = past.at(-1); setPast(past.slice(0, -1)); setNext([...next, s]); setTab(s.mod); put(s.mod, s.key, s.from) }
  const redo = () => { const s = next.at(-1); setNext(next.slice(0, -1)); setPast([...past, s]); setTab(s.mod); put(s.mod, s.key, s.to) }

  const [picked, setTab] = useState(null)
  const seen = {}
  const tabs = modules.filter((m) => MODULE_DEFS[m.type]?.category !== 'utility' && faces.current.get(m.id)?.length).map((m) => {
    const { label } = MODULE_DEFS[m.type]
    seen[label] = (seen[label] ?? 0) + 1
    return { value: m.id, label: seen[label] > 1 ? `${label} ${seen[label]}` : label }
  })
  const tab = tabs.some((t) => t.value === picked) ? picked : tabs[0]?.value

  const savedVerbs = useSavedVerbs(home)
  const shippedVerbs = useShippedVerbs(shipped)
  const verbs = saved ? savedVerbs : shippedVerbs
  const download = () => downloadPatch({ ...now(), name: file.name }, file.name)
  const duplicate = (f) => {
    if (changed.current) addToLibrary({ ...now(), name: `${f.name} copy` }, { kind: 'patch', images: f.images })
    else if (saved) home.onDuplicate(f)
    else shipped.card(f).verbs.duplicate()
  }
  const removed = () => { gone.current = true; dropEdits(id) }
  const go = (f) => navigate(`/patch/${f.id}`, { replace: true })
  const step = (d) => go(list[(list.indexOf(file) + d + list.length) % list.length])
  const [choosing, setChoosing] = useState(false)

  const stage = useRef(null)
  const canvas = useRef(null)
  useModulePicture(canvas, picture?.id ?? '', stage, { sharp: true })

  return (
    <RenderControlProvider value={controlRef}>
      <MobileWork title={file.name} sub={TYPE_WORDS[saved ? file.fileType : shippedType(file)]} zoom
        onBack={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(saved ? '/saved' : '/library'))} onName={() => setChoosing(true)} nameLabel="Choose a patch"
        onStep={step} prevLabel="Previous patch" nextLabel="Next patch"
        primary={{ label: 'Export', icon: 'download', onPress: download }} more={verbs.menu(file, { download, duplicate, removed })}
        rail={{
          label: file.name,
          tools: [
            { icon: playing ? 'pause' : 'play', label: playing ? 'Pause' : 'Play', onPress: play },
            { icon: 'undo', label: 'Undo', disabled: !past.length, onPress: undo },
            { icon: 'redo', label: 'Redo', disabled: !next.length, onPress: redo },
          ],
          action: { label: 'Open in rack', icon: 'nav-rack', onPress: () => { save(); navigate(rackPath, { state: { fromWork: true, edits: id } }) } },
          tabs, tab, onTab: setTab,
          rows: (faces.current.get(tab) ?? []).map((c) => ({ id: `${tab}:${c.id}`, label: c.label, control: control(c, (v) => change(tab, c, v)) })),
          catalog: choosing ? <PhoneRailPage title={saved ? 'My files' : 'Library'} onClose={() => setChoosing(false)}><div className="-mx-(--kol-phone-margin)"><MobileFileList files={list.map((f) => rowOf(f, saved ? f.fileType : shippedType(f)))} onOpen={(r) => go(r.file)} /></div></PhoneRailPage> : null,
          onCloseCatalog: () => setChoosing(false),
        }}>
        {picture ? <canvas ref={canvas} data-patch-picture className="block max-h-[min(calc(100vw-32px),44dvh)] w-full rounded-(--kol-radius-8) bg-black object-contain" /> : <img src={file.cover} alt="" className="block w-full rounded-(--kol-radius-8)" />}
        <div ref={stage} aria-hidden="true" inert className="pointer-events-none invisible absolute top-0 left-0 h-0 w-0 overflow-hidden">
          {modules.map((m) => <Running key={m.id} mod={m} zoom={m.id === picture?.id ? 2 : undefined} onFace={onFace} />)}
        </div>
      </MobileWork>
      {verbs.rail}
    </RenderControlProvider>
  )
}
