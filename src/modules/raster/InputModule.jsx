// Input — a camera, a video file, an image or an SVG in, a picture out (plan 23, 3.6). The module carries its own
// picker: a file button, a drop on the module and a camera number. A camera or video frame is uploaded straight
// from the video every frame, a still once. A saved patch holds the kind, the camera and the file's name, never the
// file: a reloaded patch shows the module empty with the name. A camera or a video runs on its own clock, so an
// offline recording gets the frame the source holds at that moment.
import { makeRasterModule } from '../../raster/module.jsx'
import { upload } from '../../raster/engine/engine.js'
import { getSize } from '../../raster/size.js'

function drop(state) {
  if (state.stream) for (const track of state.stream.getTracks()) track.stop()
  if (state.el?.tagName === 'VIDEO') { state.el.pause(); state.el.removeAttribute('src'); state.el.srcObject = null }
  if (state.url) URL.revokeObjectURL(state.url)
  state.stream = state.el = state.url = state.source = null
  state.live = false; state.cam = -1
}

function openCamera(state, index) {
  state.cam = index
  if (!navigator.mediaDevices?.getUserMedia) { state.note = 'no camera here'; return }
  const mine = (state.ask = (state.ask ?? 0) + 1)
  navigator.mediaDevices.enumerateDevices()
    .then((list) => { const cams = list.filter((d) => d.kind === 'videoinput'); return navigator.mediaDevices.getUserMedia({ video: cams[index]?.deviceId ? { deviceId: { exact: cams[index].deviceId } } : true }) })
    .then((stream) => {
      if (state.ask !== mine || state.gone) { for (const track of stream.getTracks()) track.stop(); return }
      const el = document.createElement('video')
      el.muted = true; el.playsInline = true; el.srcObject = stream
      el.play().catch(() => {})
      state.stream = stream; state.el = state.source = el; state.live = true; state.note = null
    })
    .catch(() => { if (state.ask === mine) state.note = 'camera refused' })
}

export default makeRasterModule({
  type: 'input', label: 'Input', screen: 'out',
  controls: [
    { key: 'kind', label: 'kind', def: 'file', options: [{ value: 'file', label: 'file' }, { value: 'camera', label: 'camera' }] },
    { key: 'cam', label: 'cam', def: 0, options: [0, 1, 2, 3].map((value) => ({ value, label: String(value + 1) })) },
    { key: 'name', def: '' },
  ],
  view(v) { return v.kind === 'camera' ? this.controls.slice(0, 2) : this.controls.slice(0, 1) },
  layout: { stack: true, screen: 'fill' },
  outs: [{ port: 'out' }],
  file: {
    accept: 'image/*,video/*,.svg',
    label: 'file',
    pick(file, { state, set }) {
      drop(state)
      state.ask = (state.ask ?? 0) + 1
      const url = (state.url = URL.createObjectURL(file))
      set('kind', 'file'); set('name', file.name)
      if (file.type.startsWith('video/')) {
        const el = document.createElement('video')
        el.muted = true; el.loop = true; el.playsInline = true; el.src = url
        el.play().catch(() => {})
        state.el = state.source = el; state.live = true
        return
      }
      const img = new Image()
      img.onload = () => {
        if (state.url !== url) return
        state.el = img
        // an SVG is drawn at the working size, so it is sharp at any size it was saved at
        if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
          const [w, h] = getSize(), canvas = document.createElement('canvas'), iw = img.naturalWidth || w, ih = img.naturalHeight || h, k = Math.max(w / iw, h / ih)
          canvas.width = w; canvas.height = h
          canvas.getContext('2d').drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k)
          state.source = canvas
        } else state.source = img
        state.live = false; state.fresh = true
      }
      img.onerror = () => { if (state.url === url) state.note = 'cannot read the file' }
      img.src = url
    },
  },
  dispose(state) { state.gone = true; drop(state) },
  process({ v, kit, state }) {
    if (v.kind === 'camera') { if (state.cam !== v.cam) { drop(state); openCamera(state, v.cam) } }
    else if (state.stream) drop(state)
    const source = state.source
    if (!source) { if (v.kind === 'file') state.note = null; state.info = v.kind === 'file' ? (v.name ? `no file: ${v.name}` : 'no file') : state.note ? null : 'waiting for the camera'; return null }
    state.info = null; if (v.kind === 'file') state.note = null
    const frame = kit.frame('pic')
    if (!frame) return null
    if (state.live) { if (source.readyState >= 2) { upload(frame, source); state.has = frame } }
    else if (state.fresh || state.has !== frame) { upload(frame, source); state.fresh = false; state.has = frame }
    return state.has === frame ? { out: frame } : null
  },
})
