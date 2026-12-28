// Reading a ring in a shader (plan 23, 2.3): `past(ring, uv, age)` is the picture `age` seconds ago, blended between
// the two ticks it falls between. The four uniforms come from `ringUniforms`.
import { RING_RATE } from '../engine/kit.js'

export const RING_GLSL = `
uniform float uRingHead;
uniform float uRingFilled;
uniform float uRingLayers;
uniform float uRingPhase;
vec4 past(sampler2DArray ring, vec2 uv, float age) {
  float k = clamp(age * ${RING_RATE}.0 - uRingPhase, 0.0, max(0.0, uRingFilled - 1.0));
  float i = floor(k);
  float a = mod(uRingHead - i + uRingLayers * 4.0, uRingLayers);
  float b = mod(uRingHead - min(i + 1.0, max(0.0, uRingFilled - 1.0)) + uRingLayers * 4.0, uRingLayers);
  return mix(texture(ring, vec3(uv, a)), texture(ring, vec3(uv, b)), k - i);
}
`
export function ringUniforms(ring, t, into = {}) {
  into.uRingHead = Math.max(0, ring.head)
  into.uRingFilled = ring.filled
  into.uRingLayers = ring.layers
  into.uRingPhase = Math.max(0, (t - ring.wrote) * RING_RATE)
  return into
}
