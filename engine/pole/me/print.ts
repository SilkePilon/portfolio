import * as THREE from 'three'
import { Spring, clamp, type Num } from '../kit'
import { diamond, faceSheet, onto, pane, picture, ENGRAVING, PORTRAIT } from './diamond'
import type { Part, State } from '../part'

export function engraving(focus: Num): Part {
  const { root } = diamond(focus, { bolts: 'sides' }), photo = picture(ENGRAVING)
  photo.generateMipmaps = true
  const u = { uPhoto: { value: photo }, uSize: { value: new THREE.Vector2(PORTRAIT.w, PORTRAIT.h) }, uFace: { value: new THREE.Vector2(...PORTRAIT.face) }, uAt: { value: new THREE.Vector2(0, -2) }, uOn: { value: 0 }, uTime: { value: 0 } }
  const lines = onto(pane(faceSheet(0.012), `uniform sampler2D uPhoto; uniform vec2 uSize, uFace, uAt; uniform float uOn, uTime;
    vec4 seen(vec2 p) { vec2 px = uFace + vec2(p.x, -(p.y - 0.10)) / 0.0037, uv = vec2(px.x / uSize.x, 1.0 - px.y / uSize.y); vec4 t = texture2D(uPhoto, uv, 0.6); return t * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }
    vec4 paint() {
      vec4 t = seen(vP); float l = t.r, body = smoothstep(0.35, 0.65, t.a);
      float dark = 1.0 - smoothstep(0.10, 0.86, l);
      vec2 d = vP - uAt; float near = exp(-dot(d, d) / 0.045) * uOn;
      float lift = (l - 0.45) * 0.022 * body + near * 0.035;
      vec2 dir = normalize(vec2(0.42, 1.0)); float g = (dot(vP, dir) + lift) / 0.0172, f = abs(fract(g) - 0.5), w = max(fwidth(g), 0.0001);
      float half1 = mix(0.045, mix(0.05, 0.43, dark), body);
      float edge = min(82.3 - (abs(vP.x) + abs(vP.y)) * 100.0, 4.0) / 4.0;
      float c = clamp((half1 - f) / w + 0.5, 0.0, 1.0);
      return vec4(mix(vec3(0.72), vec3(0.19, 0.19, 0.21), body), c * clamp(edge, 0.0, 1.0));
    }`, u, focus))
  lines.position.z = 0.003; root.add(lines)
  const on = new Spring(0, 90, 14)
  return { root, step(dt: number, s: State) {
    on.to = s.pointer && !s.calm ? clamp(s.hover) : 0; u.uOn.value = clamp(on.step(dt), 0, 1.2)
    if (s.pointer) u.uAt.value.set(s.pointer.x, s.pointer.y)
  } }
}
