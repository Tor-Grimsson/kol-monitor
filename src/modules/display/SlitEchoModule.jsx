// SlitEchoModule — analog TV emulator, the raster descendant of Magneto.
// Broadcast repeater chain + vidicon persistence + slitscan + Vasulka/Paik
// hacking layer (scanline skew, v-roll, chroma split, sync tear).
// It runs on the raster engine (plan 23, 3.10) as two passes: slitscan with persistence and the repeater chain, then
// the hack chain. The 2D engine it replaced is in `_local/retired/014-slit-echo-2d-engine/`. It takes a vector
// signal, which it draws itself, or a picture, and it has an `out`.
// What changed with the move: every delay is in seconds of the loop's time (48 frames at 60 a second = 0.8 s), where
// it was counted in frames; the VHS noise is a hash of the frame, the same on every run; and `trail` and `spin` work
// (in the 2D engine the live picture was laid over the persistence with no holes, so neither could be seen).
// Design doc: .kol/llm-plan/08-slit-echo-dev.md
// 24HP 3U, raster category.
// The face is KOL's `ModuleSlitEcho` (kol-hardware; kol-ds-ui plan-2026-12-09-fxr-forks-home 4.4); the engine, state and
// wiring are this repo's. The face has no `out` jack yet, so one sits under it here.

import { useRef, useState } from 'react'
import { useCanvasLoop } from '../../hooks/useCanvasLoop'
import { useModuleEnabled } from '../../hooks/useModuleEnabled.js'
import { useModule } from '../../hooks/useModuleRegistry.jsx'
import { raster, readCv, readScalar } from '../../hooks/signals'
import Module from '../utility/Module'
import { useConnectedPorts } from '../../hooks/usePatchRouting.jsx'
import { drawRaster, drawSignal } from './drawSignal'
import JackSocket from '../utility/JackSocket'
import { LabeledJack, ModuleSlitEcho } from '@kolkrabbi/kol-hardware'
import { pass, supported, upload } from '../../raster/engine/engine.js'
import { useRasterKit } from '../../raster/engine/kit.js'
import { RING_GLSL, ringUniforms } from '../../raster/units/ring.js'

// The ring: 32 frames at 640×360, written 30 times a second, a little over a second back. The slit reads up to 0.8 s.
const RING = 32, RING_W = 640, RING_H = 360
const SLIT_REACH = 47 / 60
const TEAR_SECONDS = 0.3
const DUMMY_HIST = new Float32Array(2)
// the vector picture is drawn on a canvas of this size, scaled from the screen's own size, so a line weighs on the
// picture what it weighs on the screen
const FRESH_W = 640, FRESH_H = 360
const LINE_WEIGHT = 271 / 238

// 1. slitscan across the ring, the repeater chain, persistence
const SLIT = RING_GLSL + `uniform sampler2DArray ring; uniform sampler2D src, last;
uniform float slit, bands, axis, gens, hop, fade, keep, spin;
// the tube before it was switched on is black, not the first frame over again
vec4 back(vec2 uv, float age) { return age * 30.0 - uRingPhase > uRingFilled - 0.5 ? vec4(0.0) : past(ring, uv, age); }
vec3 soft(vec2 uv, float age, float g) {
  // each relay hop is softer and paler
  vec2 d = g * 0.5 / vec2(320.0, 180.0);
  vec3 c = (back(uv + vec2(d.x, 0.0), age) + back(uv - vec2(d.x, 0.0), age) + back(uv + vec2(0.0, d.y), age) + back(uv - vec2(0.0, d.y), age)).rgb * 0.25;
  return mix(vec3(luma(c)), c, max(0.4, 1.0 - g * 0.12));
}
void main() {
  vec3 c = texture(src, vUv).rgb;
  if (slit >= 0.02) {
    float pos = axis > 0.5 ? vUv.x : 1.0 - vUv.y;
    float age = floor(floor(pos * bands) / max(1.0, bands - 1.0) * slit * 47.0 + 0.5) / 60.0;
    if (age > 0.02) c = back(vUv, age).rgb;
  }
  float a = 1.0;
  for (int g = 1; g <= 6; g++) {
    if (float(g) > gens) break;
    a *= fade;
    if (a * 0.55 < 0.02) break;
    c += soft(vUv, float(g) * hop, float(g)) * a * 0.55;
  }
  // persistence: what was on the tube fades by a rate per second, and turns with spin as it goes
  if (keep > 0.001) {
    vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float cs = cos(spin), sn = sin(spin);
    p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs) / vec2(uRes.x / uRes.y, 1.0) + 0.5;
    if (p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0) c = max(c, texture(last, p).rgb * keep);
  }
  o = vec4(min(c, 1.0), 1.0);
}`

// 2. the hack chain: roll, skew and tear, wobbulator, chroma split, vhs, crt
const HACK = `uniform sampler2D src;
uniform float roll, skew, tear, seed, wob, split, vhs, crt;
// the hue turned as a CSS hue-rotate turns it, which keeps the brightness: the ghosts were drawn with that filter
vec3 turn(vec3 c, float a) {
  float k = cos(a), n = sin(a);
  return clamp(vec3(
    dot(c, vec3(0.213 + k * 0.787 - n * 0.213, 0.715 - k * 0.715 - n * 0.715, 0.072 - k * 0.072 + n * 0.928)),
    dot(c, vec3(0.213 - k * 0.213 + n * 0.143, 0.715 + k * 0.285 + n * 0.140, 0.072 - k * 0.072 - n * 0.283)),
    dot(c, vec3(0.213 - k * 0.213 - n * 0.787, 0.715 - k * 0.715 + n * 0.715, 0.072 + k * 0.928 + n * 0.072))), 0.0, 1.0);
}
// the picture after roll, skew and wobble, at a point counted from the top left
vec3 hacked(vec2 p) {
  if (wob >= 0.02) p.y -= sin(floor(p.x * 24.0) * 0.8 + uTime * 1.9) * wob * 0.06;
  if (p.y < 0.0 || p.y > 1.0) return vec3(0.0);
  float b = floor(p.y * 24.0), dx = 0.0;
  if (skew > 0.02 || tear > 0.5) dx = sin(b * 0.7 + uTime * 2.2) * skew * 0.06;
  if (tear > 0.5 && hash(vec2(b, seed)) > 0.72) dx += (hash(vec2(seed, b)) - 0.5) * 0.3;
  p.x -= dx;
  if (p.x < 0.0 || p.x > 1.0) return vec3(0.0);
  return texture(src, vec2(p.x, 1.0 - fract(p.y - roll))).rgb;
}
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y);
  vec3 c = hacked(p);
  if (split >= 0.02) {
    float off = split * 0.02 + (tear > 0.5 ? 0.00625 : 0.0);
    c += (turn(hacked(p - vec2(off, 0.0)), 2.0944) + turn(hacked(p + vec2(off, 0.0)), 4.1888)) * 0.35;
  }
  if (vhs >= 0.02) {
    // the tracking band at the foot, thrown sideways anew every frame, and a few white dropout streaks
    float band = max(0.011, 0.07 * vhs);
    if (p.y > 1.0 - band) c = hacked(p - vec2((hashT(vec2(3.0, 9.0)) - 0.5) * 0.12 * vhs, 0.0));
    float row = floor(p.y * 180.0);
    float n = floor(vhs * 5.0 * hashT(vec2(1.0, 2.0)) + 0.5);
    for (int i = 0; i < 5; i++) {
      if (float(i) >= n) break;
      float k = float(i) * 7.0, at = floor(hashT(vec2(k, 4.0)) * 180.0), x0 = hashT(vec2(k, 5.0)) * 0.7;
      if (row == at && p.x > x0 && p.x < x0 + 0.05 + hashT(vec2(k, 6.0)) * 0.25) c = mix(c, vec3(1.0), 0.5);
    }
  }
  if (crt >= 0.02) {
    if (mod(floor(p.y * 180.0), 3.0) == 1.0) c *= 1.0 - crt * 0.35;
    float d = distance(p * vec2(320.0, 180.0), vec2(160.0, 90.0));
    c *= 1.0 - crt * 0.7 * 0.55 * smoothstep(63.0, 240.0, d);
  }
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`

function SlitEchoPanel({ enabled, onToggle, outRef, ...face }) {
  return (
    <Module label="Slit-Echo" enabled={enabled} onToggle={onToggle}>
      <div className="flex h-full flex-col gap-1">
        <div className="min-h-0 flex-1"><ModuleSlitEcho jack={JackSocket} {...face} /></div>
        <div className="flex shrink-0 justify-end">
          <LabeledJack jackComponent={JackSocket} type="out" port="out" moduleId={face.id} signalRef={outRef} label="out" size="sm" />
        </div>
      </div>
    </Module>
  )
}

const NULL_REF = { current: null }

/* the preview and the live module are two components, so no hook follows a return */
export default function SlitEchoModule(props) {
  return props.preview ? <SlitEchoModulePreview {...props} /> : <SlitEchoModuleLive {...props} />
}

function SlitEchoModulePreview({ id = 'slitEcho1' }) {
  return <SlitEchoPanel canvasRef={{ current: null }} trail={55} echo={40} space={30} fade={60} slit={45} bands={40} axis={false} skew={20} roll={0} split={25} wob={0} spin={0} crt={30} vhs={0} enabled={false} onToggle={() => {}} id={id}
    onTrail={() => {}} onEcho={() => {}} onSpace={() => {}} onFade={() => {}} onSlit={() => {}} onBands={() => {}} onAxis={() => {}} onSkew={() => {}} onRoll={() => {}} onSplit={() => {}} onWob={() => {}} onSpin={() => {}} onCrt={() => {}} onVhs={() => {}}
    inConn={false} inRef={NULL_REF} outRef={NULL_REF} penConn={false} penRef={NULL_REF} trigConn={false} trigRef={NULL_REF} sltConn={false} sltRef={NULL_REF} skwConn={false} skwRef={NULL_REF} rllConn={false} rllRef={NULL_REF} splConn={false} splRef={NULL_REF} wobConn={false} wobRef={NULL_REF} />
}

function SlitEchoModuleLive({ id = 'slitEcho1', init }) {

  const canvasRef = useRef(null)
  const [trail, setTrail] = useState(init?.trail ?? 55)
  const [echo, setEcho] = useState(init?.echo ?? 40)
  const [space, setSpace] = useState(init?.space ?? 30)
  const [fade, setFade] = useState(init?.fade ?? 60)
  const [slit, setSlit] = useState(init?.slit ?? 45)
  const [bands, setBands] = useState(init?.bands ?? 40)
  const [axis, setAxis] = useState(init?.axis ?? false) // false = h bands, true = v columns
  const [skew, setSkew] = useState(init?.skew ?? 20)
  const [roll, setRoll] = useState(init?.roll ?? 0)
  const [split, setSplit] = useState(init?.split ?? 25)
  const [wob, setWob] = useState(init?.wob ?? 0)
  const [spin, setSpin] = useState(init?.spin ?? 0) // bipolar [-100,100], 0 = no rotation
  const [crt, setCrt] = useState(init?.crt ?? 0)
  const [vhs, setVhs] = useState(init?.vhs ?? 0)
  const [enabled, setEnabled] = useModuleEnabled()

  const trailRef = useRef(55); trailRef.current = trail
  const echoRef = useRef(40); echoRef.current = echo
  const spaceRef = useRef(30); spaceRef.current = space
  const fadeRef = useRef(60); fadeRef.current = fade
  const slitRef = useRef(45); slitRef.current = slit
  const bandsRef = useRef(40); bandsRef.current = bands
  const axisRef = useRef(false); axisRef.current = axis
  const skewRef = useRef(20); skewRef.current = skew
  const rollRef = useRef(0); rollRef.current = roll
  const splitRef = useRef(25); splitRef.current = split
  const wobRef = useRef(0); wobRef.current = wob
  const spinRef = useRef(0); spinRef.current = spin
  const crtRef = useRef(0); crtRef.current = crt
  const vhsRef = useRef(0); vhsRef.current = vhs
  const enabledRef = useRef(true); enabledRef.current = enabled

  const inSigRef = useRef(null)
  const penInRef = useRef(null)
  const trigInRef = useRef(null)
  const sltInRef = useRef(null)
  const skwInRef = useRef(null)
  const rllInRef = useRef(null)
  const splInRef = useRef(null)
  const wobInRef = useRef(null)
  const prevTrigRef = useRef(false)
  const tearUntilRef = useRef(0)
  const tearSeedRef = useRef(1)
  const rollPosRef = useRef(0)

  const kit = useRasterKit()
  const outRef = useRef(null)
  const eng = useRef({ canvas: null, ctx: null, flip: false, a: {}, b: {}, ina: {}, inb: {} }).current

  const cp = useConnectedPorts(id)
  const saveStateRef = useRef({})
  saveStateRef.current = { trail, echo, space, fade, slit, bands, axis, skew, roll, split, wob, spin, crt, vhs }

  useModule({
    id,
    stateRef: saveStateRef,
    inputs: {
      in: { type: 'any', raster: true },
      pen: { type: 'pen' },
      trig: { type: 'scalar' },
      slt: { type: 'scalar', cv: 'offset' },
      skw: { type: 'scalar', cv: 'offset' },
      rll: { type: 'scalar', cv: 'offset' },
      spl: { type: 'scalar', cv: 'offset' },
      wob: { type: 'scalar', cv: 'offset' },
    },
    outputs: { out: { type: 'raster' } },
    process: (inputs, dt, t) => {
      inSigRef.current = inputs.in
      penInRef.current = inputs.pen
      trigInRef.current = inputs.trig
      sltInRef.current = inputs.slt
      skwInRef.current = inputs.skw
      rllInRef.current = inputs.rll
      splInRef.current = inputs.spl
      wobInRef.current = inputs.wob
      // Sync tear — rising edge on trig kicks a short burst of band displacement
      const trigHigh = inputs.trig ? readScalar(inputs.trig) > 0 : false
      if (trigHigh && !prevTrigRef.current) {
        tearUntilRef.current = t + TEAR_SECONDS
        tearSeedRef.current = (tearSeedRef.current * 16807) % 2147483647 || 1
      }
      prevTrigRef.current = trigHigh
      // v-roll position advances at roll rate (dt-based, knob+CV)
      const rollVal = readCv(inputs.rll, rollRef.current) / 100
      rollPosRef.current = (rollPosRef.current + dt * rollVal * 0.8) % 1

      outRef.current = null
      if (!supported()) return { out: null }
      // ---- fresh: a picture as it comes, or the vector signal drawn here ----
      const sig = inputs.in
      let fresh
      if (sig?.type === 'raster') fresh = sig.value
      else {
        fresh = kit.frame('fresh')
        if (!fresh) return { out: null }
        if (!eng.canvas) { eng.canvas = document.createElement('canvas'); eng.canvas.width = FRESH_W; eng.canvas.height = FRESH_H; eng.ctx = eng.canvas.getContext('2d') }
        const fctx = eng.ctx
        fctx.setTransform(1, 0, 0, 1, 0, 0)
        fctx.fillStyle = '#000' // inks: canvas
        fctx.fillRect(0, 0, FRESH_W, FRESH_H)
        // the line keeps the weight it had: the `out` jack row took 33 px off the screen (271 to 238), and a pen's
        // thickness is in screen pixels, so drawn at the screen's own size the line covered 6.5 percent more of it
        const sw = (canvasRef.current?.width || 320) * LINE_WEIGHT, sh = (canvasRef.current?.height || 180) * LINE_WEIGHT
        fctx.setTransform(FRESH_W / sw, 0, 0, FRESH_H / sh, 0, 0)
        if (sig) drawSignal(fctx, sig, 0, 0, sw, sh, DUMMY_HIST, 0, DUMMY_HIST.length, inputs.pen)
        upload(fresh, eng.canvas)
      }
      const ring = kit.ring('ring', RING, RING_W, RING_H)
      eng.flip = !eng.flip
      const acc = kit.frame(eng.flip ? 'accA' : 'accB'), prev = kit.frame(eng.flip ? 'accB' : 'accA'), target = kit.target()
      if (!ring || !acc || !prev || !target) return { out: null }
      kit.feed(ring, fresh, t)

      // ---- 1. slitscan, repeater chain, persistence ----
      const a = eng.a
      ringUniforms(ring, t, a)
      a.slit = readCv(inputs.slt, slitRef.current) / 100
      a.bands = Math.max(4, Math.round(4 + (bandsRef.current / 100) * 60))
      a.axis = axisRef.current ? 1 : 0
      a.gens = Math.round((echoRef.current / 100) * 6)
      a.hop = (2 + Math.round((spaceRef.current / 100) * 12)) / 60
      a.fade = fadeRef.current / 100
      a.keep = Math.pow((trailRef.current / 100) * 0.97, dt * 60)
      a.spin = (spinRef.current / 100) * 0.05 * dt * 60
      eng.ina.src = fresh; eng.ina.ring = ring; eng.ina.last = prev
      pass(SLIT, eng.ina, a, acc)

      // ---- 2. hack chain: roll → skew(+tear) → wobbulator → split → vhs → crt ----
      const b = eng.b
      b.roll = rollPosRef.current
      b.skew = readCv(inputs.skw, skewRef.current) / 100
      b.tear = t < tearUntilRef.current ? 1 : 0
      b.seed = tearSeedRef.current % 1000
      b.wob = readCv(inputs.wob, wobRef.current) / 100
      b.split = readCv(inputs.spl, splitRef.current) / 100
      b.vhs = vhsRef.current / 100
      b.crt = crtRef.current / 100
      eng.inb.src = acc
      pass(HACK, eng.inb, b, target)
      outRef.current = raster(target)
      return { out: outRef.current }
    },
  })

  useCanvasLoop(canvasRef, () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    if (!w || !h) return
    ctx.fillStyle = enabledRef.current ? '#000' : 'rgba(8,8,8,1)' // inks: canvas
    ctx.fillRect(0, 0, w, h)
    if (enabledRef.current && outRef.current) drawRaster(ctx, outRef.current, 0, 0, w, h)
  })

  return <SlitEchoPanel canvasRef={canvasRef} trail={trail} echo={echo} space={space} fade={fade} slit={slit} bands={bands} axis={axis} skew={skew} roll={roll} split={split} wob={wob} spin={spin} crt={crt} vhs={vhs} enabled={enabled} onToggle={() => setEnabled(!enabled)} id={id}
    onTrail={setTrail} onEcho={setEcho} onSpace={setSpace} onFade={setFade} onSlit={setSlit} onBands={setBands} onAxis={setAxis} onSkew={setSkew} onRoll={setRoll} onSplit={setSplit} onWob={setWob} onSpin={setSpin} onCrt={setCrt} onVhs={setVhs}
    inConn={cp.has('in')} inRef={inSigRef} outRef={outRef} penConn={cp.has('pen')} penRef={penInRef} trigConn={cp.has('trig')} trigRef={trigInRef} sltConn={cp.has('slt')} sltRef={sltInRef} skwConn={cp.has('skw')} skwRef={skwInRef} rllConn={cp.has('rll')} rllRef={rllInRef} splConn={cp.has('spl')} splRef={splInRef} wobConn={cp.has('wob')} wobRef={wobInRef} />
}
