---
title: Module logistics
type: reference
status: active
updated: 2026-12-28
description: Every module in the registry, measured and read. Does it load, does every input, output and control do something, does its category fit, how fast is it, and what to do about what is wrong.
tags:
  - project/kol-monitor
  - domain/modules
related:
  - "[[../documentation/03-research/module-audit|Module audit (the earlier one)]]"
  - "[[api-and-checks|API and checks]]"
---

# Module logistics

Written by `scripts/audit-modules.mjs` on 2026-12-28 (plan 28). Run it again with a dev server up:

```
node scripts/audit-modules.mjs http://127.0.0.1:5189
node scripts/audit-modules.mjs http://127.0.0.1:5189 --fps
node scripts/audit-modules.mjs --table
```

## Modules

Ins, Outs and Controls read "how many do something, of how many". Frames a second is the module alone at 960 by 540, with the slowest twentieth in brackets.

| Module | Key | Group | Loads | Ins | Outs | Controls | Group fits | Frames a second | What is wrong | What to do |
|---|---|---|---|---|---|---|---|---|---|---|
| Clock | `clock` | control, both | yes | none | 8 of 8 | 2 of 2 | yes | 59.9 (59.5) | nothing |  |
| Clk Div | `clockDiv` | control, both | yes | 3 of 3 | 8 of 8 | none | yes | 59.9 (59.6) | nothing |  |
| LFO | `lfo` | control, both | yes | 1 of 1 | 1 of 1 | 4 of 4 | yes | 60 (59.5) | nothing | fixed 2026-12-28: its text |
| Envelope | `envelope` | control, both | yes | 2 of 2 | 1 of 1 | 5 of 5 | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: its text |
| Sequencer | `sequencer` | control, both | yes | 3 of 3 | 2 of 2 | 2 of 2 | yes | 59.8 (59.6) | nothing | fixed 2026-12-28: Length above 32 or at 0 broke the steps |
| Constant | `constant` | control, both | yes | none | 1 of 1 | 1 of 1 | yes | 59.7 (59.5) | nothing |  |
| Logic | `logic` | control, both | yes | 2 of 2 | 1 of 1 | 0 of 0 | yes | 59.9 (59.7) | nothing | fixed 2026-12-28: its text |
| Comparator | `comparator` | control, both | yes | 2 of 2 | 1 of 1 | 1 of 1 | yes | 59.8 (59.5) | nothing |  |
| S&H | `sampleHold` | control, both | yes | 2 of 2 | 1 of 1 | 1 of 1 | yes | 59.7 (59.5) | Noise also has a sample and hold and a slew built in, but as part of a bigger module; no change needed. | fixed 2026-12-28: Slew at 100 froze the output |
| Pen | `pen` | control, both | yes | 5 of 5 | 1 of 1 | 7 of 7 | yes | 59.9 (59.5) | nothing | fixed 2026-12-28: lofi was a knob read as on or off, now a toggle |
| Joystick | `joystick` | control, both | yes | none | 3 of 3 | 4 of 4 | yes | 60 (59.5) | nothing |  |
| Expr | `expression` | control, both | yes | 4 of 4 | 2 of 2 | 0 of 0 | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: its text |
| Mult | `mult` | math, math | yes | 2 of 2 | 8 of 8 | none | yes | 59.9 (59.6) | nothing | fixed 2026-12-28: its text; out of the module lists, still loads in a patch |
| Atten | `attenuator` | math, math | yes | 4 of 4 | 4 of 4 | none | yes | 60 (59.5) | nothing | fixed 2026-12-28: its text |
| VCA | `vca` | math, math | yes | 4 of 4 | 2 of 2 | 1 of 1 | yes | 59.9 (59.6) | Two channels of what QVCA does with four, but small and with no knobs; fine as the simple one. |  |
| QVCA | `quadVca` | math, math | yes | 8 of 8 | 4 of 4 | 17 of 17 | yes | 59.8 (59.6) | nothing | fixed 2026-12-28: its text |
| Switch | `switch` | math, both | yes | 6 of 6 | 2 of 2 | none | yes | 59.8 (59.5) | nothing |  |
| Quantizer | `quantizer` | math, math | yes | 1 of 1 | 1 of 1 | 1 of 1 | yes | 59.7 (59.7) | Waveshaper has a step mode that is close, but this is the simple one. |  |
| Relief | `ruttEtra` | math, math | yes | 2 of 2 | 1 of 1 | 3 of 3 | yes | 59.8 (59.6) | The text does not list the amt input as a jack of its own, only beside the knob. | fixed 2026-12-28: a number on in did nothing |
| Colorize | `colorize` | math, math | yes | 1 of 1 | 1 of 1 | 2 of 2 | yes | 59.8 (59.6) | Close in name to Color, but that one works on a picture and this one turns a number into a color. | fixed 2026-12-28: an input of 100 gave the first colour |
| Scale/Ofs | `scaleOfs` | math, math | yes | 1 of 1 | 1 of 1 | 3 of 3 | yes | 59.8 (59.5) | Overlaps Atten, but only this one has an offset and goes up to 200%. |  |
| Window | `window` | math, math | yes | 1 of 1 | 1 of 1 | 4 of 4 | yes | 59.8 (59.6) | nothing | start lo at 0 |
| Ring Mod | `ringMod` | math, math | yes | 3 of 3 | 1 of 1 | 2 of 2 | yes | 59.8 (59.5) | At full Depth it is the same sum as one half of VCA (a times b over 100); the dry blend is the only thing it adds. |  |
| Waveshaper | `waveshaper` | math, math | yes | 4 of 4 | 1 of 1 | 6 of 6 | yes | 59.9 (59.5) | nothing |  |
| Delay | `delay` | math, math | yes | 5 of 5 | 1 of 1 | 5 of 5 | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: copies on shapes never faded |
| Ghost | `reverb` | math, math | yes | 3 of 3 | 1 of 1 | 6 of 6 | yes | 59.7 (59.5) | nothing | fixed 2026-12-28: Mix and Decay did nothing on shapes; was Ghost; its text |
| Mixer | `mixer` | math, math | yes | 4 of 4 | 1 of 1 | 4 of 4 | yes | 59.9 (59.7) | Its name is nearly the same as Mix on the raster side, which mixes pictures; this one mixes numbers. Not a duplicate. |  |
| Maths | `maths` | math, math | yes | 14 of 14 | 11 of 11 | 12 of 12 | yes | 59.7 (59.6) | nothing | fixed 2026-12-28: a signal below zero gave not a number; its text |
| Filter | `filter` | math, math | yes | 3 of 3 | 1 of 1 | 3 of 3 | yes | 59.8 (59.5) | On shapes only the first 256 points are filtered; the rest pass untouched (FilterModule.jsx:151), and the description does not say so. | keep, note the limit |
| Xform | `transform` | math, math | yes | 7 of 7 | 1 of 1 | 7 of 7 | yes | 59.9 (59.5) | nothing | fixed 2026-12-28: dropped the copies a shape carried; was Xform |
| Magneto | `magneto` | math, math | yes | 17 of 17 | 13 of 13 | 26 of 26 | yes | 60 (59.7) | Tape on the raster side is the same idea for pictures; this one is for shapes, so it is not a duplicate. | fixed 2026-12-28: Restart could crash the rack, and wet was the same as out |
| Kaleido | `kaleidoscope` | math, math | yes | 7 of 7 | 1 of 1 | 12 of 12 | yes | 60 (59.5) | Its copies survive into Transform and anything that draws; other shape modules drop them. | fixed 2026-12-28: the pen input did nothing |
| S2V | `s2v` | math, math | yes | 4 of 4 | 1 of 1 | 1 of 1 | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: was S2V, now Shape from numbers |
| V2S | `v2s` | math, math | yes | 1 of 1 | 4 of 4 | none | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: was V2S, now Numbers from shape |
| RGB Osc | `rgb` | generators, math | yes | 4 of 4 | 4 of 4 | 9 of 9 | yes | 59.7 (59.5) | nothing | fixed 2026-12-28: its text |
| Waveform | `waveform` | generators, math | yes | 4 of 4 | 1 of 1 | 4 of 4 | yes | 59.9 (59.6) | nothing |  |
| Gen 3D | `wireframe` | generators, math | yes | 10 of 10 | 1 of 1 | 10 of 10 | yes | 59.8 (59.5) | nothing |  |
| Noise | `noise` | generators, math | yes | 4 of 4 | 5 of 5 | 4 of 4 | yes | 59.7 (59.6) | Its sample and hold, with the slew after it, does the same job as the S&H module; the noise and the pulse are its own. | fixed 2026-12-28: its two lights drew the whole face 20 times a second, now 8 at most |
| Ramp | `ramp` | generators, math | yes | 2 of 2 | 1 of 1 | 2 of 2 | yes | 59.8 (59.6) | Overlaps the LFO (saw and triangle); what it adds is a falling ramp, a 0 to 100 range, a rate input and a real reset. |  |
| Matrix | `smx3` | math, math | yes | 3 of 3 | 4 of 4 | 9 of 9 | yes | 60 (59.5) | nothing | fixed 2026-12-28: was SMX3 under Generators, now Matrix under Math |
| LineGen | `lineGen` | generators, math | yes | 3 of 3 | 1 of 1 | 4 of 4 | yes | 60 (59.7) | nothing | fixed 2026-12-28: a new Speed made the pattern jump |
| Radial | `radialGen` | generators, math | yes | 9 of 9 | 1 of 1 | 16 of 16 | yes | 60 (59.6) | nothing | fixed 2026-12-28: the shape buttons gave the wrong shapes; its text |
| Modulator | `modGen` | generators, math | yes | 11 of 11 | 1 of 1 | 12 of 12 | yes | 59.8 (59.7) | nothing | fixed 2026-12-28: was Modulator, now Rings |
| Gen Lofi | `generator` | generators, math | yes | 8 of 8 | 3 of 3 | 8 of 8 | yes | 59.7 (59.5) | Same three jobs as Gen Hifi, drawn as a coarse 16 by 16 grid; it differs in giving all three at once on their own outputs. | fixed 2026-12-28: the linear gradient filled up solid |
| Gen Hifi | `generator2` | generators, math | yes | 9 of 9 | 4 of 4 | 17 of 17 | yes | 59.9 (59.6) | nothing | fixed 2026-12-28: val was always 50, now the first knob; the clk text |
| Dither | `dither` | generators, math | yes | 12 of 12 | 3 of 3 | 15 of 15 | yes | 59.9 (59.6) | nothing |  |
| SVG | `svg` | generators, math | yes | 3 of 3 | 1 of 1 | 1 of 1 | yes | 59.8 (59.7) | nothing | fixed 2026-12-28: the pen input did nothing, and the scl light never came on |
| Life | `life` | generators, math | yes | 8 of 8 | 1 of 1 | 7 of 7 | yes | 59.9 (59.5) | nothing | fixed 2026-12-28: its text |
| Scope | `scope` | display, both | yes | 3 of 3 | 2 of 2 | 2 of 2 | yes | 59.7 (59.6) | Does the same job as Monitor in a smaller size. | fixed 2026-12-28: its switch's two words were the wrong way round |
| Scope+ | `oscilloscope` | display, both | yes | 3 of 3 | 1 of 1 | 4 of 4 | yes | 60 (59.5) | nothing | fixed 2026-12-28: was Scope+, now Expr Scope; the rst and Min/Max texts |
| Monitor | `monitor` | display, both | yes | 3 of 3 | 2 of 2 | 1 of 1 | yes | 60 (59.5) | Does the same job as Scope with a bigger screen. | keep both |
| Slit-Echo | `slitEcho` | raster, raster | yes | 8 of 8 | 1 of 1 | 14 of 14 | yes | 59.8 (59.7) | nothing | fixed 2026-12-28: its text |
| Output | `output` | display, both | yes | 6 of 6 | none | 2 of 2 | yes | 59.9 (59.6) | No output, which is right for a display. |  |
| Console | `console` | display, both | yes | 9 of 9 | 3 of 3 | 26 of 26 | yes | 59.8 (59.5) | nothing | fixed 2026-12-28: fourteen levels were lost on save; its text |
| Recorder | `recorder` | display, both | yes | 6 of 6 | none | 5 of 5 | yes | 59.9 (59.6) | No output, which is right: it writes a file. |  |
| Rasterize | `rasterize` | raster, raster | yes | 2 of 2 | 1 of 1 | none | yes | 59.8 (59.5) | nothing |  |
| FX | `fx` | raster, raster | yes | 5 of 5 | 1 of 1 | 6 of 6 | yes | 59.7 (59.5) | nothing | fixed 2026-12-28: its text |
| Mix | `mix` | raster, raster | yes | 8 of 8 | 1 of 1 | 8 of 8 | yes | 59.7 (59.6) | nothing | fixed 2026-12-28: channel a had a blend mode that did nothing, now hidden |
| Tape | `tape` | raster, raster | yes | 5 of 5 | 5 of 5 | 26 of 26 | yes | 60 (59.7) | nothing |  |
| Feedback | `feedback` | raster, raster | yes | 3 of 3 | 1 of 1 | 3 of 3 | yes | 59.7 (59.5) | nothing | fixed 2026-12-28: its text |
| Color | `color` | raster, raster | yes | 9 of 9 | 1 of 1 | 8 of 8 | yes | 60 (59.5) | nothing |  |
| Generator | `rastergen` | raster, raster | yes | 4 of 4 | 5 of 5 | 18 of 18 | yes | 60 (59.8) | nothing | fixed 2026-12-28: was Generator, now Gen Picture |
| Input | `input` | raster, raster | yes | none | 1 of 1 | 2 of 2 | yes | 59.8 (59.5) | nothing |  |
| Patch | `patch` | utility, both | NO | none | none | none | yes | 59.9 (59.5) | nothing | fixed 2026-12-28: its text |
| Power | `power` | utility, both | NO | none | none | none | yes | 59.7 (59.5) | No jacks, which is right for a tool. |  |
| Perf | `perf` | utility, both | NO | none | none | none | yes | 59.7 (59.6) | No jacks, which is right for a tool. |  |

## Presets

| Preset | Frames a second | Slowest twentieth |
|---|---|---|
| ref | 52.7 | 29.9 |
| empty | 59.9 | 59.5 |
| init | 52.5 | 29.9 |
| morph | 60 | 59.6 |
| trail-spin | 59.7 | 59.8 |
| morph-wave | 59.8 | 59.5 |
| melody | 59.7 | 59.8 |
| breathing | 59.7 | 59.5 |
| pendulum | 59.7 | 59.6 |
| kraftwerk | 60 | 59.5 |
| seq-geo | 59.8 | 59.6 |
| color-cycle | 59.9 | 59.6 |
| color-steps | 59.9 | 59.5 |
| sh-color | 60 | 59.5 |
| matrix | 59.9 | 59.5 |
| rhythm | 59.9 | 59.7 |
| vca-pulse | 59.9 | 59.5 |
| metallic | 59.7 | 59.6 |
| echo-trail | 59.7 | 59.7 |
| wash | 59.9 | 59.6 |
| solarize | 59.9 | 59.6 |
| staircase | 59.8 | 59.5 |
| wire-color | 59.8 | 59.5 |
| system | 59.9 | 59.5 |
| 70s | 59.8 | 59.5 |
| radial | 60 | 59.6 |
| modulator | 59.7 | 59.6 |
| magneto | 59.8 | 59.5 |
| genLofi | 59.9 | 59.6 |
| genHifi | 59.7 | 59.7 |
| consoleMixer | 59.9 | 59.5 |
| rutt-etra | 59.7 | 59.7 |
| slit-echo | 59.8 | 59.5 |
| raster | 59.8 | 59.5 |
| wireframe | 59.7 | 59.5 |
| dither | 59.7 | 59.5 |
| filter | 59.7 | 59.5 |
| life | 59.8 | 59.5 |
| lineGen | 59.9 | 59.5 |
| smx3 | 59.9 | 59.5 |
| filmstrip | 60 | 59.5 |
| kaleidoscope | 59.9 | 59.5 |
| qvcaSynth | 59.8 | 59.7 |
| fx-chain | 60 | 59.5 |
| tape-loop | 59.8 | 59.5 |
| pixel-sort | 59.7 | 59.5 |
| relief | 60.2 | 59.5 |
| camera-mix | 60 | 59.5 |

## How each line is measured

Each module is loaded alone beside five sources (an LFO, a line generator, a pen, an RGB oscillator and a raster Generator), with the loop stopped and stepped by hand for five seconds, so two runs of one patch are the same run. A print is taken of everything the module puts out and of its screen.

- **Loads**: no error on load.
- **Outs**: with every input fed, the output carried a signal at least once.
- **Ins**: taking that one input's cable away changed the print.
- **Controls**: changing that one saved control changed the print. A choice whose options the registry does not list is not tried.
- **Group fits**: a module that puts out a picture is in the raster group, and a module in the raster group takes or gives a picture.
- A module whose two identical runs differ (it rolls dice) cannot be told apart from noise, and says so.
- What the script cannot see is in `scripts/audit-modules.notes.json`, each line with its reason, and counts as working.

"What is wrong" also holds what was read and not measured: a name that does not say what it does, two modules doing one job, a dead end that is not a display.
