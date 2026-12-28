// PenFace — the Pen module's face. KOL's `ModulePen` (kol-hardware) with one difference: lofi is a toggle, because the
// displays only read it as on or off (plan 28).
import { LedToggle, LabeledJack } from '@kolkrabbi/kol-hardware'
import { ModuleKnob, ModuleIconSelect } from '@kolkrabbi/kol-hardware/modules/ModuleGeneratorsParts.jsx'

export default function PenFace({ jack, id, thickness, dash, gap, opacity, cap, lofi, fill, onThicknessChange, onDashChange, onGapChange, onOpacityChange, onCapChange, onLofiChange, onFillChange, thkConn, thkInRef, dshConn, dshInRef, gapConn, gapInRef, opConn, opInRef, colorConn, colorInRef, outRef }) {
  const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, width: '100%', padding: '0 2px' }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'space-between', height: '100%', padding: '4px 0',
    }}>

      <ModuleIconSelect value={cap} onChange={onCapChange} columns={3} items={[
        { value: 'round', icon: 'cap-round' }, { value: 'square', icon: 'cap-square' }, { value: 'butt', icon: 'cap-butt' },
      ]} />

      <div style={rowStyle}>
        <LabeledJack jackComponent={jack} type="in" port="tk" moduleId={id} active={thkConn} signalRef={thkInRef} label="in" size="sm" />
        <ModuleKnob value={thickness} onChange={onThicknessChange} label="thk" />
      </div>
      <div style={rowStyle}>
        <LabeledJack jackComponent={jack} type="in" port="ds" moduleId={id} active={dshConn} signalRef={dshInRef} label="in" size="sm" />
        <ModuleKnob value={dash} onChange={onDashChange} label="dsh" />
      </div>
      <div style={rowStyle}>
        <LabeledJack jackComponent={jack} type="in" port="gp" moduleId={id} active={gapConn} signalRef={gapInRef} label="in" size="sm" />
        <ModuleKnob value={gap} onChange={onGapChange} label="gap" />
      </div>
      <div style={rowStyle}>
        <LabeledJack jackComponent={jack} type="in" port="op" moduleId={id} active={opConn} signalRef={opInRef} label="in" size="sm" />
        <ModuleKnob value={opacity} onChange={onOpacityChange} label="op" />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%' }}>
        <LedToggle value={lofi} onChange={onLofiChange} label="LOFI" size="sm" />
        <LedToggle value={fill} onChange={onFillChange} label="FILL" size="sm" />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <LabeledJack jackComponent={jack} type="in" port="clr" moduleId={id} active={colorConn} signalRef={colorInRef} label="color" />
        <LabeledJack jackComponent={jack} type="out" port="out" moduleId={id} signalRef={outRef} label="out" />
      </div>
    </div>
  )
}
