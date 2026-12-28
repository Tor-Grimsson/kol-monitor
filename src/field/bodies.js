// The outline bodies (plan 21, 2.2): per module type, a function from the props its kol-hardware face takes to
// the parts `OutlineBody` draws. Ports, labels and ranges are read off that face, so the field and the rack
// show the same module. A type that is not here keeps its rack face inside the outline frame.
// the raster modules that describe their own body
const RASTER_TYPES = ['rasterize', 'fx', 'mix', 'tape', 'feedback', 'color', 'rastergen', 'input']

const opts = (...values) => values.map((value) => ({ value }))

const DIVS = [1, 2, 3, 4, 5, 6, 7, 8]
const CHANNELS = ['a', 'b', 'c', 'd']

// the Monitor and the Scope share one face and its jacks
const monitorPorts = (p) => ({
  ins: [
    { port: 'a', active: p.aConnected, signalRef: p.inputARef },
    { port: 'b', active: p.bConnected, signalRef: p.inputBRef },
    { port: 'pen', active: p.penConnected, signalRef: p.penRef },
  ],
  outs: [
    { port: 'a', signalRef: p.outARef },
    { port: 'b', signalRef: p.outBRef },
  ],
})

const PAGE = 8
const cap = (s) => s[0].toUpperCase() + s.slice(1)

export const BODIES = {
  sequencer: (p) => {
    const off = p.page * PAGE
    return {
      ins: [
        { port: 'clock', label: 'clk', active: p.clockConnected, signalRef: p.clockInRef },
        { port: 'reset', label: 'rst', active: p.resetConnected, signalRef: p.resetInRef },
      ],
      outs: [
        { port: 'gate', label: 'gte', signalRef: p.gateOutRef },
        { port: 'out', label: 'out', signalRef: p.outRef },
      ],
      selects: [{ label: 'page', value: p.page, onChange: p.onPageChange, options: ['A', 'B', 'C', 'D'].map((label, value) => ({ value, label })) }],
      knobs: [{ label: 'len', value: p.length, onChange: p.onLengthChange, cv: { port: 'lenCV', active: p.lenCvConnected, signalRef: p.lenCvRef } }],
      steps: {
        values: p.steps.slice(off, off + PAGE), gates: p.gates.slice(off, off + PAGE), current: p.currentStep - off,
        onStep: (i, v) => { const next = [...p.steps]; next[off + i] = v; p.onStepsChange(next) },
        onGate: (i, g) => p.onGateChange(off + i, g),
      },
      columns: 1,
    }
  },
  console: (p) => ({
    screen: { canvasRef: p.canvasRef, width: 320, height: 192 },
    ins: [
      ...CHANNELS.map((ch) => ({ port: ch, active: p.chConns[ch], signalRef: { get current() { return p.chRefs.current[ch] } } })),
      { port: 'rtn1', label: 'rtn 1', active: p.rtn1Conn, signalRef: p.rtn1InRef },
      { port: 'rtn2', label: 'rtn 2', active: p.rtn2Conn, signalRef: p.rtn2InRef },
      { port: 'mstBg', label: 'bg', active: p.mstBgConn, signalRef: p.mstBgRef },
      { port: 'bgCV', label: 'bg cv', active: p.bgConn, signalRef: p.bgInRef },
      { port: 'pen', label: 'pen', active: p.penConn, signalRef: p.penRef },
    ],
    outs: [
      { port: 'snd1', label: 'snd 1', signalRef: p.send1Ref },
      { port: 'snd2', label: 'snd 2', signalRef: p.send2Ref },
      { port: 'out', label: 'out', signalRef: p.masterOutRef },
    ],
    faders: [
      ...CHANNELS.map((ch) => ({ label: ch, value: p[`lvl${cap(ch)}`], onChange: p[`setLvl${cap(ch)}`], on: { value: !p[`mute${cap(ch)}`], onChange: (v) => p[`setMute${cap(ch)}`](!v) } })),
      { label: 'mst', value: p.masterLvl, onChange: p.setMasterLvl, on: { value: p.masterOn, onChange: p.setMasterOn } },
    ],
    knobs: [
      ...CHANNELS.map((ch) => ({ label: `${ch} s1`, value: p[`s1${cap(ch)}`], onChange: p[`setS1${cap(ch)}`] })),
      { label: 'mst s1', value: p.mstS1, onChange: p.setMstS1 },
      ...CHANNELS.map((ch) => ({ label: `${ch} s2`, value: p[`s2${cap(ch)}`], onChange: p[`setS2${cap(ch)}`] })),
      { label: 'mst s2', value: p.mstS2, onChange: p.setMstS2 },
      { label: 'rtn 1', value: p.rtn1, onChange: p.setRtn1 },
      { label: 'rtn 2', value: p.rtn2, onChange: p.setRtn2 },
      { label: 'bg', value: p.bg, onChange: p.setBg },
      { label: 'trails', value: p.trails, onChange: p.setTrails },
    ],
    toggles: [
      { label: 'r1', value: p.send1On, onChange: p.setSend1On },
      { label: 'r2', value: p.send2On, onChange: p.setSend2On },
    ],
    columns: 5,
  }),
  clock: (p) => ({
    outs: DIVS.map((d) => ({ port: `d${d}`, label: d === 1 ? '1' : `1/${d}`, signalRef: p.outRefs[d] })),
    knobs: [{ label: 'BPM', value: p.bpm, onChange: p.onBpmChange, min: 20, max: 300 }],
    flips: [{ labelA: 'run', labelB: 'stop', value: p.running, onChange: p.onRunningChange, led: { on: p.clockPulse, color: 'yellow' } }],
    columns: 1,
  }),
  lfo: (p) => ({
    ins: [{ port: 'clk', label: 'clk', active: p.syncConnected, signalRef: p.syncInRef }],
    outs: [{ port: 'out', label: 'out', signalRef: p.outRef }],
    selects: [{ label: 'shape', value: p.shape, onChange: p.onShapeChange, options: opts('sin', 'saw', 'tri', 'sqr') }],
    knobs: [
      { label: 'rate', value: p.rate, onChange: p.onRateChange },
      { label: 'dep', value: p.depth, onChange: p.onDepthChange },
      { label: 'ofs', value: p.offset, onChange: p.onOffsetChange, bipolar: true },
    ],
  }),
  constant: (p) => ({
    outs: [{ port: 'value', label: 'out', signalRef: p.outputRef }],
    knobs: [{ label: 'value', value: p.value, onChange: p.onValueChange }],
  }),
  attenuator: (p) => ({
    ins: CHANNELS.map((ch) => ({ port: ch, active: p.inConns[ch], signalRef: p.inRefs[ch] })),
    outs: CHANNELS.map((ch) => ({ port: ch, signalRef: p.outRefs[ch] })),
    knobs: CHANNELS.map((ch, i) => ({ label: ch, value: p.levels[i], onChange: (v) => p.onLevelChange(i, v) })),
    flips: CHANNELS.map((ch, i) => ({ labelA: 'uni', labelB: '-/+', value: !p.modes[i], onChange: (v) => p.onModeChange(i, !v) })),
    columns: 4,
  }),
  vca: (p) => ({
    ins: [
      { port: 'in1', label: 'in', active: p.in1Conn, signalRef: p.in1Ref },
      { port: 'cv1', label: 'cv', active: p.cv1Conn, signalRef: p.cv1Ref },
      { port: 'in2', label: 'in', active: p.in2Conn, signalRef: p.in2Ref },
      { port: 'cv2', label: 'cv', active: p.cv2Conn, signalRef: p.cv2Ref },
    ],
    outs: [
      { port: 'out1', label: 'out', signalRef: p.out1Ref },
      { port: 'out2', label: 'out', signalRef: p.out2Ref },
    ],
  }),
  mixer: (p) => ({
    outs: [{ port: 'out', label: 'out', signalRef: p.outRef }],
    knobs: [
      { label: 'a', value: p.la, onChange: p.onLaChange, cv: { port: 'a', active: p.aConnected, signalRef: p.aRef } },
      { label: 'b', value: p.lb, onChange: p.onLbChange, cv: { port: 'b', active: p.bConnected, signalRef: p.bRef } },
      { label: 'c', value: p.lc, onChange: p.onLcChange, cv: { port: 'c', active: p.cConnected, signalRef: p.cRef } },
      { label: 'd', value: p.ld, onChange: p.onLdChange, cv: { port: 'd', active: p.dConnected, signalRef: p.dRef } },
    ],
    columns: 2,
  }),
  noise: (p) => ({
    ins: [
      { port: 'clk', label: 'clk', active: p.clkInConn, signalRef: p.clkInRef },
      { port: 'trigIn', label: 'trig', active: p.trigInConn, signalRef: p.trigInRef },
      { port: 'shIn', label: 'in', active: p.shInConn, signalRef: p.shInRef },
      { port: 'slewIn', label: 'in', active: p.slewInConn, signalRef: p.slewInRef },
    ],
    outs: [
      { port: 'pink', label: 'pink', signalRef: p.pinkRef },
      { port: 'pulse', label: 'pls', signalRef: p.pulseRef },
      { port: 'white', label: 'wht', signalRef: p.whiteRef },
      { port: 'hold', label: 'hold', signalRef: p.holdRef },
      { port: 'slew', label: 'slew', signalRef: p.slewRef },
    ],
    knobs: [
      { label: 'pulse rate', value: p.rate, onChange: p.onRateChange },
      { label: 'slew time', value: p.slewTime, onChange: p.onSlewTimeChange },
    ],
    flips: [
      { labelA: 'clk', labelB: 'rnd', value: p.randomMode, onChange: p.onRandomModeChange, led: { on: p.clockPulse, color: 'yellow' } },
      { labelA: 'smp', labelB: 'trk', value: p.trackMode, onChange: p.onTrackModeChange, led: { on: p.randomActive, color: 'white' } },
    ],
    columns: 2,
  }),
  waveform: (p) => ({
    ins: [{ port: 'clk', label: 'clk', active: p.clkConn, signalRef: p.clkInRef }],
    outs: [{ port: 'out', label: 'out', signalRef: p.outRef }],
    selects: [{ label: 'shape', value: p.shape, onChange: p.onShapeChange, options: opts('sin', 'saw', 'tri', 'sqr') }],
    knobs: [
      { label: 'frq', value: p.freq, onChange: p.onFreqChange, cv: { port: 'freq', active: p.freqConn, signalRef: p.freqInRef } },
      { label: 'amp', value: p.amp, onChange: p.onAmpChange, cv: { port: 'amp', active: p.ampConn, signalRef: p.ampInRef } },
      { label: 'spd', value: p.speed, onChange: p.onSpeedChange, cv: { port: 'spd', active: p.spdConn, signalRef: p.spdInRef } },
    ],
  }),
  rgb: (p) => ({
    ins: [{ port: 'clk', label: 'clk', active: p.clkConn, signalRef: p.clkRef }],
    outs: [
      { port: 'r', label: 'R', signalRef: p.rOutRef },
      { port: 'g', label: 'G', signalRef: p.gOutRef },
      { port: 'b', label: 'B', signalRef: p.bOutRef },
      { port: 'out', label: 'color', signalRef: p.outRef },
    ],
    knobs: [
      { label: 'R', value: p.rRate, onChange: p.onRRateChange, cv: { port: 'r', active: p.rConn, signalRef: p.rInRef } },
      { label: 'G', value: p.gRate, onChange: p.onGRateChange, cv: { port: 'g', active: p.gConn, signalRef: p.gInRef } },
      { label: 'B', value: p.bRate, onChange: p.onBRateChange, cv: { port: 'b', active: p.bConn, signalRef: p.bInRef } },
    ],
    // two rows of three, each under its channel's knob
    toggles: [
      { label: 'osc', value: p.rOsc, onChange: p.onROscChange },
      { label: 'osc', value: p.gOsc, onChange: p.onGOscChange },
      { label: 'osc', value: p.bOsc, onChange: p.onBOscChange },
      { label: 'scl', value: p.rScl, onChange: p.onRSclChange },
      { label: 'scl', value: p.gScl, onChange: p.onGSclChange },
      { label: 'scl', value: p.bScl, onChange: p.onBSclChange },
    ],
  }),
  scope: (p) => ({
    ...monitorPorts(p),
    flips: [
      { labelA: 'spl', labelB: 'ovr', value: p.overlay, onChange: p.onOverlayChange },
      { labelA: 'uni', labelB: '-/+', value: !p.bipolar, onChange: (v) => p.onBipolarChange(!v) },
    ],
    screen: { canvasRef: p.canvasRef, width: 200, height: 80 },
  }),
  monitor: (p) => ({
    ...monitorPorts(p),
    flips: [{ labelA: 'ovr', labelB: 'spl', value: p.overlay, onChange: p.onOverlayChange }],
    screen: { canvasRef: p.canvasRef, width: 224, height: 140, attrs: { 'data-monitor-canvas': true } },
  }),
  output: (p) => ({
    ins: [
      ...CHANNELS.map((ch) => ({ port: ch, active: p.connected[ch], signalRef: { get current() { return p.inputRefs.current[ch] } } })),
      { port: 'pen', active: p.penConnected, signalRef: p.penRef },
    ],
    knobs: [
      { label: 'bg', value: p.bg, onChange: p.onBgChange, cv: { port: 'bg', active: p.bgConnected, signalRef: p.bgInRef } },
      { label: 'trails', value: p.trails, onChange: p.onTrailsChange },
    ],
    screen: { canvasRef: p.canvasRef, width: 320, height: 187, attrs: { 'data-output-canvas': true } },
  }),
  // the raster modules (plan 23, 4.2): each describes its own parts (`src/raster/module.jsx`), the same ones its rack face draws
  ...Object.fromEntries(RASTER_TYPES.map((type) => [type, (p) => p])),
}

export const hasBody = (type) => !!BODIES[type]
