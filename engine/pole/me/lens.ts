import * as THREE from 'three'
import { solid, slab, print, Spring, clamp, mix, smooth, type Num } from '../kit'
import { FONT, whenLettered } from '../signs'
import { diamond, onto, pane, picture, PORTRAIT } from './diamond'
import type { Part, State } from '../part'

const HOLE = 0.39, OUT = 0.48, HIGH = 0.032, DEEP = -0.05, REST = 0.66

function ring() {
  const s = new THREE.Shape(), h = new THREE.Path(); s.absarc(0, 0, OUT, 0, Math.PI * 2, false); h.absarc(0, 0, HOLE, 0, Math.PI * 2, true); s.holes.push(h)
  return slab(s, HIGH, 48)
}

export function lens(focus: Num): Part {
  const hole = new THREE.Path(); hole.absarc(0, 0, HOLE + 0.004, 0, Math.PI * 2, true)
  const { root } = diamond(focus, { holes: [hole], bolts: 'ends' }), photo = picture(PORTRAIT.url), turn = new THREE.Group()
  root.add(solid(ring(), { focus, casts: true }))

  const w = OUT * 200, scale = print(w, w, c => {
    c.translate(w / 2, w / 2); c.fillStyle = '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 4.5px ${FONT}`
    ;['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'].forEach((n, i) => { c.save(); c.rotate(-0.92 + i * 0.262); c.fillText(n, 0, -((HOLE + OUT) / 2) * 100 - 0.6); c.restore() })
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; if (a > 1.12 && a < Math.PI * 2 - 1.12) { c.save(); c.rotate(a); c.fillRect(-0.18, -(OUT - 0.022) * 100, 0.36, i % 4 ? 1.8 : 3.4); c.restore() } }
  }, 12)
  const flat = new THREE.RingGeometry(HOLE + 0.02, OUT - 0.01, 96), at = flat.attributes.position, uv = flat.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, 0.5 + at.getX(i) / (OUT * 2), 0.5 + at.getY(i) / (OUT * 2))
  turn.add(onto(pane(flat, 'uniform sampler2D uScale; vec4 paint() { return vec4(mix(vec3(0.44), vec3(0.72, 0.72, 0.76), uNight), texture2D(uScale, vUv).a); }', { uScale: { value: scale.map } }, focus)))
  turn.position.z = HIGH + 0.001; root.add(turn)
  whenLettered(600, scale)
  root.add(solid(new THREE.CircleGeometry(0.011, 24).translate(0, OUT + 0.035, 0.003), { color: '#7c7c83', flat: true, bare: true, focus }))

  const u = { uPhoto: { value: photo }, uOpen: { value: 0.1 }, uLean: { value: new THREE.Vector2() }, uFlash: { value: 0 }, uSize: { value: new THREE.Vector2(PORTRAIT.w, PORTRAIT.h) }, uFace: { value: new THREE.Vector2(...PORTRAIT.face) } }
  const glass = pane(new THREE.CircleGeometry(HOLE + 0.006, 96), `uniform sampler2D uPhoto; uniform float uOpen, uFlash; uniform vec2 uLean, uSize, uFace;
    const float HOLE = ${HOLE.toFixed(3)}, N = 7.0, TAU = 6.2831853;
    vec4 paint() {
      float e = 0.7 * (length(dFdx(vP)) + length(dFdy(vP)));
      vec2 q = (vP - uLean * 0.018) / 0.00268 * (1.0 + 0.06 * uOpen); vec2 px = uFace + vec2(q.x, -q.y - 6.0);
      vec2 uv = vec2(px.x / uSize.x, 1.0 - px.y / uSize.y); vec4 t = texture2D(uPhoto, uv);
      float in1 = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      vec3 back = mix(vec3(0.80, 0.81, 0.83), vec3(0.925, 0.93, 0.94), smoothstep(-0.35, 0.3, vP.y));
      vec3 c = mix(back, t.rgb, t.a * in1);
      c *= mix(0.42, 1.0, smoothstep(0.05, 0.55, uOpen));
      float a = mix(0.0, HOLE + 0.05, uOpen), spin = uOpen * 1.15 + 0.2, round = 0.95, shade = 1.0, hit = 0.0, line = 0.0; vec3 metal = vec3(0.0); float past[8]; 
      for (int i = 0; i < 8; i++) { float k = float(i) / N * TAU + spin; vec2 n = vec2(cos(k), sin(k)); past[i] = length(vP + n * (round - a)) - round; }
      float gap = -10.0; 
      for (int i = 0; i < 7; i++) {
        gap = max(gap, past[i]);
        if (past[i] > 0.0 && past[i + 1] <= 0.0) {
          float k = float(i) / N * TAU + spin; vec2 n = vec2(cos(k), sin(k));
          float lit = dot(n, normalize(vec2(-0.45, 0.9)));
          metal = vec3(0.80 + 0.05 * lit) * vec3(1.0, 1.0, 1.008);
          metal *= 1.0 - 0.16 * smoothstep(-0.05, 0.0, past[i + 1]);
          line = max(1.0 - smoothstep(0.7, 1.7, past[i] / e), 1.0 - smoothstep(0.7, 1.7, -past[i + 1] / e));
          hit = 1.0;
        }
      }
      metal = mix(metal, vec3(0.56, 0.56, 0.58), line * 0.75);
      c *= 1.0 - 0.45 * smoothstep(-0.05, 0.0, gap);
      c = mix(c, vec3(0.56, 0.56, 0.58), (1.0 - smoothstep(0.0, 1.0, -gap / e)) * 0.75);
      c = mix(c, metal, hit);
      c *= 1.0 - 0.30 * smoothstep(HOLE - 0.055, HOLE, length(vP + vec2(-0.012, 0.03)));
      float s = dot(vP - uLean * 0.03, normalize(vec2(0.8, -0.6))), b = smoothstep(-e, e, s + 0.235) * (1.0 - smoothstep(-e, e, s + 0.13)) + smoothstep(-e, e, s + 0.105) * (1.0 - smoothstep(-e, e, s + 0.075));
      c = mix(c, vec3(1.0), b * 0.13 * smoothstep(0.1, 0.9, uOpen));
      return vec4(mix(c, vec3(1.0), uFlash), 1.0);
    }`, u, focus, false)
  glass.position.z = DEEP; root.add(glass)

  const open = new Spring(REST, 95, 13), lx = new Spring(0, 60, 14), ly = new Spring(0, 60, 14)
  let since = Infinity, was = false
  return { root, step(dt: number, s: State) {
    const hot = s.hover > 0.3; if (hot && !was) since = 0; was = hot; since += dt
    const go = Math.min(since, s.pressed), snap = s.calm ? 0 : smooth(go / 0.1) * (1 - smooth((go - 0.14) / 0.24))
    open.to = mix(REST, 1, clamp(s.hover * 1.15)); if (s.calm) open.set(open.to); else open.step(dt)
    lx.to = s.pointer && !s.calm ? clamp(s.pointer.x / 0.6, -1, 1) : 0; ly.to = s.pointer && !s.calm ? clamp(s.pointer.y / 0.6, -1, 1) : 0
    u.uLean.value.set(lx.step(dt), ly.step(dt))
    const breathe = s.calm ? 0 : Math.sin(s.t * 0.9) * 0.012 * (1 - s.hover)
    u.uOpen.value = clamp((open.x + breathe) * (1 - snap), 0, 1.03); turn.rotation.z = (open.x - REST) * -0.9
  } }
}
