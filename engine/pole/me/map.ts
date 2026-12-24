import * as THREE from 'three'
import { solid, slab, Spring, clamp, smooth, type Num } from '../kit'
import { diamond, faceSheet, onto, pane, TONE } from './diamond'
import type { Part, State } from '../part'

const PIN: [number, number] = [0.1, 0.17]

function drop() {
  const r = 0.092, y = 0.158, s = new THREE.Shape(), a = Math.asin(r / y)
  s.moveTo(0, 0); s.lineTo(Math.cos(a) * r, y - Math.sin(a) * r); s.absarc(0, y, r, -a, Math.PI + a, false); s.lineTo(0, 0)
  const h = new THREE.Path(); h.absarc(0, y, 0.036, 0, Math.PI * 2, true); s.holes.push(h)
  return s
}

export function map(focus: Num): Part {
  const { root } = diamond(focus)
  const u = { uAt: { value: new THREE.Vector2(0, -3) }, uOn: { value: 0 }, uPin: { value: new THREE.Vector2(...PIN) } }
  const lines = onto(pane(faceSheet(0.004), `uniform vec2 uAt, uPin; uniform float uOn;
    float hill(vec2 p, vec2 at, float r) { vec2 d = p - at; return exp(-dot(d, d) / r); }
    float high(vec2 p) {
      vec2 q = p + 0.035 * vec2(sin(p.y * 9.0 + 1.0) + 0.6 * sin(p.x * 13.0 + p.y * 5.0), sin(p.x * 8.0 + 2.0) + 0.6 * sin(p.y * 14.0 - p.x * 6.0));
      return 1.0 * hill(q, uPin, 0.085) + 0.62 * hill(q, vec2(-0.34, -0.08), 0.05) + 0.5 * hill(q, vec2(0.12, -0.42), 0.045) + 0.34 * hill(q, vec2(-0.08, 0.55), 0.03) + 0.4 * hill(q, vec2(0.52, -0.06), 0.03) + 0.5 * uOn * hill(p, uAt, 0.018);
    }
    float line(float h, float w) { float f = abs(fract(h - 0.5) - 0.5), k = fwidth(h); return clamp((w - f / max(k, 1e-5)) + 0.5, 0.0, 1.0); }
    vec4 paint() {
      float h = high(vP) * 15.0, one = line(h, 0.42), five = line(h / 5.0, 0.95);
      vec3 c = mix(vec3(0.66, 0.66, 0.68), vec3(0.45, 0.45, 0.48), five);
      return vec4(c, max(one * 0.9, five));
    }`, u, focus))
  lines.position.z = 0.003; root.add(lines)

  const path = new THREE.CatmullRomCurve3([[-0.33, -0.4], [-0.2, -0.27], [-0.2, -0.1], [-0.05, -0.03], [0.02, -0.14], [0.17, -0.1], [0.2, 0.03], [0.1, 0.08], PIN].map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 160, pts = path.getSpacedPoints(n), long = path.getLength()
  const at: number[] = [], uv: number[] = [], idx: number[] = []
  pts.forEach((p, i) => { const d = path.getTangentAt(i / n), k = 0.0085; at.push(p.x - d.y * k, p.y + d.x * k, 0, p.x + d.y * k, p.y - d.x * k, 0); uv.push((i / n) * long, 0, (i / n) * long, 1); if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j, j - 1, j + 1) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  const w = { uGo: { value: 2 } }
  const walk = onto(pane(g, `uniform float uGo; vec4 paint() { float s = fract(vUv.x / 0.05), e = fwidth(vUv.x / 0.05); return vec4(vec3(0.17, 0.17, 0.19), smoothstep(0.0, e, s) * (1.0 - smoothstep(0.6, 0.6 + e, s)) * step(vUv.x, uGo)); }`, w, focus), 2)
  ;(walk.material as THREE.ShaderMaterial).side = THREE.DoubleSide; walk.position.z = 0.004; root.add(walk)

  const pin = new THREE.Group(); pin.add(solid(slab(drop(), 0.05, 24), { color: TONE.ink, focus, casts: true })); pin.position.set(...PIN, 0.006); root.add(pin)
  const on = new Spring(0, 120, 14); let since = Infinity, was = false
  return { root, step(dt: number, s: State) {
    const hot = s.hover > 0.3; if (hot && !was) since = 0; was = hot; since += dt
    on.to = s.pointer ? clamp(s.hover) : 0; u.uOn.value = s.calm ? 0 : clamp(on.step(dt), 0, 1.3)
    if (s.pointer) u.uAt.value.set(s.pointer.x, s.pointer.y)
    const go = s.calm ? 1 : clamp(since / 1.1), land = s.calm ? 1 : clamp((since - 0.85) / 0.35)
    w.uGo.value = go * go * (3 - 2 * go) * long * 1.02
    pin.position.y = PIN[1] + (since < 2 ? (1 - smooth(land)) * 0.09 * smooth(since / 0.2) : 0)
  } }
}
