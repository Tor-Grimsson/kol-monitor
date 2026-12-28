// ScaleOffsetModule — multiply and offset a signal
// 4HP

import { useState, useRef } from 'react'
import { useModuleEnabled } from '../../hooks/useModuleEnabled.js'
import { useModuleBypass } from '../../hooks/useModuleBypass.js'
import { useModule } from '../../hooks/useModuleRegistry.jsx'
import { scalar, readScalar } from '../../hooks/signals'
import Module from '../utility/Module'
import { useConnectedPorts } from '../../hooks/usePatchRouting.jsx'
import { ModuleQuantizer } from '@kolkrabbi/kol-hardware'
import { KIT } from './kit'

function ScaleOffsetPanel({ enabled, onToggle, bypass, onBypass, scale, onScaleChange, offset, onOffsetChange, ...face }) {
  return (
    <Module label="S+O" enabled={enabled} onToggle={onToggle} u={1} bypass={bypass} onBypass={onBypass}>
      <ModuleQuantizer {...face} {...KIT} knobs={[
        { value: scale, onChange: onScaleChange, min: 0, max: 200, label: 'scl', variant: 'row-right' },
        { value: offset, onChange: onOffsetChange, label: 'ofs', variant: 'row-right', bipolar: true },
      ]} />
    </Module>
  )
}

/* the preview and the live module are two components, so no hook follows a return */
export default function ScaleOffsetModule(props) {
  return props.preview ? <ScaleOffsetModulePreview {...props} /> : <ScaleOffsetModuleLive {...props} />
}

function ScaleOffsetModulePreview({ id = 'sco1' }) {
  return <ScaleOffsetPanel scale={100} offset={0} enabled={false} onToggle={() => {}} onScaleChange={() => {}} onOffsetChange={() => {}} id={id} inConnected={false} inRef={{ current: null }} outputRef={{ current: null }} />
}

function ScaleOffsetModuleLive({ id = 'sco1', init }) {

  const [scale, setScale] = useState(init?.scale ?? 100)
  const [offset, setOffset] = useState(init?.offset ?? 0)
  const [enabled, setEnabled] = useModuleEnabled()
  const [bypass, setBypass] = useModuleBypass(init?.bypass ?? false)
  const cp = useConnectedPorts(id)

  const scaleRef = useRef(100)
  const offsetRef = useRef(0)
  const enabledRef = useRef(true)
  const outputRef = useRef(null)
  const inRef = useRef(null)

  scaleRef.current = scale
  offsetRef.current = offset
  enabledRef.current = enabled

  const inConnected = cp.has('in')

  const saveStateRef = useRef({})
  saveStateRef.current = { scale, offset, bypass }

  useModule({
    id,
    stateRef: saveStateRef,
    inputs: { in: { type: 'scalar' } },
    outputs: { out: { type: 'scalar' } },
    bypass: { in: 'in', out: 'out' },
    process: (inputs) => {
      if (!enabledRef.current) { outputRef.current = null; return { out: null } }
      inRef.current = inputs.in

      const val = readScalar(inputs.in)
      const out = scalar(val * (scaleRef.current / 100) + offsetRef.current)
      outputRef.current = out
      return { out }
    },
  })

  return <ScaleOffsetPanel scale={scale} offset={offset} enabled={enabled} onToggle={() => setEnabled(!enabled)} bypass={bypass} onBypass={() => setBypass(!bypass)} onScaleChange={setScale} onOffsetChange={setOffset} id={id} inConnected={inConnected} inRef={inRef} outputRef={outputRef} />
}
