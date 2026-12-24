import * as THREE from 'three'
import { U, Spring, solid, slab, rect, rounded, sheet, drum, focusChunk, gateChunk, setLook, clamp, easeOut, type Num } from './kit'
import { screw, type Tint } from './signal'
import { colour, flatBoard } from './signal-led'
import { join } from './signal-join'
import { Dots, strip } from './dots'
import type { Part } from './part'

const LEDS = 36, RING = 0.1275
const TRAVEL = 0.02, LIFT = 0.007

const ringVertex = `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const ringFragment = `
  varying vec2 vP; uniform float uL[${LEDS}]; uniform vec3 uGlass, uGlow;
  ${focusChunk}
  ${gateChunk}
  void main() {
    const float N = ${LEDS}.0, TAU = 6.2831853;
    float a = atan(vP.x, vP.y) / TAU * N + N, r = length(vP), k = floor(a + 0.5), k0 = floor(a);
    vec2 q = abs(vec2(sin((a - k) / N * TAU) * r, r - ${RING})) - vec2(0.0074, 0.0088) + 0.0035;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.0035, e = fwidth(d) * 0.75;
    float on = uL[int(mod(k, N))], soft = mix(uL[int(mod(k0, N))], uL[int(mod(k0 + 1.0, N))], a - k0), far = (r - ${RING}) / 0.0125;
    vec3 c = uGlass + uGlow * soft * 0.95 * exp(-far * far);
    c = mix(c, mix(uGlass + 0.11, vec3(1.0, 0.99, 1.0), on), 1.0 - smoothstep(-e, e, d));
    gl_FragColor = vec4(focused(min(c, 1.0)), 1.0);
    gate();
  }`

const spillFragment = `
  varying vec2 vP; uniform float uFocus, uAmount;
  ${gateChunk}
  void main() { float r = clamp((length(vP) - 0.155) / 0.055, 0.0, 1.0), a = pow(1.0 - r, 2.0) * uAmount * uFocus; gl_FragColor = vec4(vec3(a), a); gate(); }`

export function ask(tint: Tint, focus: Num, pole: number): Part & { mode: (m: 'rest' | 'wait' | 'answer') => void } {
  const root = new THREE.Group(), box = new THREE.Group(), white = { focus }, W = 0.46, H = 0.7, back = pole - 0.035, front = back + 0.205
  box.position.y = -0.04; root.add(box)

  const low = -H / 2 - 0.024
  root.add(solid(join([H / 2 - 0.06, low].map(y => drum(pole + 0.02, 0.042, 0.006, 64).translate(0, box.position.y + y, 0))), white))
  const foot = new THREE.Group(); foot.position.set(0, box.position.y + low, pole + 0.016); root.add(foot)
  foot.add(solid(slab(rect(0.08, 0.058, 0.012), 0.02, 8, 0.004), white)); { const s = screw(0.016, focus, 0.25); s.position.z = 0.02; foot.add(s) }

  box.add(solid(slab(rect(W, H, 0.105), 0.125, 16, 0.014).translate(0, 0, back), { focus, casts: true }))
  box.add(solid(slab(rect(W - 0.028, H - 0.028, 0.094), 0.034, 16, 0.004).translate(0, 0, back + 0.124), { color: tint.plate, focus, shade: 0 }))
  box.add(solid(slab(rect(W - 0.046, H - 0.046, 0.084), 0.046 - LIFT, 16, 0.009).translate(0, 0, front - 0.046 + LIFT), { focus, casts: true }))
  box.add(solid(sheet(rect(W - 0.07, H - 0.07, 0.073)).translate(0, 0, front + 0.0012), { color: tint.plate, flat: true, bare: true, focus }))
  const face = new THREE.Group(); face.position.z = front + 0.001; box.add(face)

  const DW = 21, DH = 9, pad: [number, number] = [1.6, 1.1], dot = 0.0128, w = (DW + pad[0] * 2) * dot, h = (DH + pad[1] * 2) * dot
  const show = flatBoard(sheet(rect(w, h, 0.026)).translate(0, 0, 0.0165), DW, DH, pad, tint, focus), window = new THREE.Group()
  window.position.y = 0.207; face.add(window)
  window.add(solid(slab(rect(w + 0.024, h + 0.024, 0.038), 0.016 - LIFT, 12, 0.003).translate(0, 0, LIFT), white), show.mesh)

  const push = new THREE.Group(), cap = new THREE.Group(); push.position.y = -0.066; face.add(push)
  const spill = new THREE.Mesh(new THREE.RingGeometry(0.145, 0.215, 64).translate(0, 0, 0.002), new THREE.ShaderMaterial({ uniforms: { ...U, uFocus: focus, uAmount: { value: 0 } }, vertexShader: ringVertex, fragmentShader: spillFragment, transparent: true, premultipliedAlpha: true, depthWrite: false }))
  push.add(spill, solid(drum(0.162, 0.025 - LIFT, 0.006, 80).rotateX(Math.PI / 2).translate(0, 0, (0.025 + LIFT) / 2), white))
  const level = new Float32Array(LEDS).fill(0.4)
  push.add(new THREE.Mesh(new THREE.RingGeometry(0.086, 0.149, 96).translate(0, 0, 0.0256), new THREE.ShaderMaterial({ uniforms: { ...U, uFocus: focus, uL: { value: level }, uGlass: { value: colour(tint.glass) }, uGlow: { value: colour(tint.plate).lerp(new THREE.Vector3(1, 1, 1), 0.45) } }, vertexShader: ringVertex, fragmentShader: ringFragment })))
  const HIGH = 0.066
  cap.add(solid(drum(0.106, 0.12, 0.016, 80).rotateX(Math.PI / 2).translate(0, 0, HIGH - 0.06), { focus, casts: true, shade: 0.8 }))
  const dish = solid(new THREE.RingGeometry(0.0775, 0.0797, 80).translate(0, 0, HIGH + 0.0008), { color: '#d2d2d6', paper: 1, flat: true, bare: true, focus, takes: 0 })
  const arrow = rounded([[0, 0.052], [0.049, 0.001], [0.031, -0.017], [0.0135, 0.0005], [0.0135, -0.052], [-0.0135, -0.052], [-0.0135, 0.0005], [-0.031, -0.017], [-0.049, 0.001]], [0.006, 0.006, 0.006, 0.003, 0.006, 0.006, 0.003, 0.006, 0.006])
  const sign = solid(slab(arrow, 0.008, 8, 0.002).translate(0, 0.001, HIGH + 0.001), { color: tint.plate, focus, takes: 0, shade: 0, line: 0.8 })
  cap.add(dish, sign); push.add(cap)

  face.add(solid(join([0, 1, 2, 3, 4, 5].map(i => sheet(rect(0.046, 0.0095, 0.00475)).translate(-0.127 + (i % 2) * 0.055, -0.254 - (i >> 1) * 0.019, 0.001))), { color: tint.deep, flat: true, bare: true, focus, takes: 0 }))
  const lock = new THREE.Group(); lock.position.set(0.131, -0.272, 0); face.add(lock)
  lock.add(solid(join([drum(0.028, 0.0065, 0.003, 40).rotateX(Math.PI / 2).translate(0, 0, 0.00875), new THREE.CylinderGeometry(0.0185, 0.0185, 0.004, 32).rotateX(Math.PI / 2).translate(0, 0, 0.0125)]), white))
  lock.add(solid(sheet(rect(0.006, 0.021, 0.003)).translate(0, 0, 0.0152), { color: '#55555c', flat: true, bare: true, focus, takes: 0 }))

  const word = strip('Ask'), pic = new Dots(DW, DH), sink = new Spring(0, 900, 26), warm = new Spring(0, 150, 22)
  let mode: 'rest' | 'wait' | 'answer' = 'rest', since = 0, due = 1, flash = 0, was = Infinity
  return {
    root,
    mode(m) { if (m !== mode) { mode = m; since = 0 } },
    step(dt, s) {
      since += dt
      if (mode === 'answer' && since > 3.4) { mode = 'rest'; since = 0 }
      if (s.pressed < was) flash = 1
      was = s.pressed; flash = Math.max(0, flash - dt * 2.2)
      sink.to = s.pressed < 0.13 ? 1 : 0
      const down = s.calm ? sink.to : sink.step(dt)
      cap.position.z = -TRAVEL * clamp(down, -0.25, 1.1)
      warm.to = Math.max(s.hover, sink.to)
      const on = s.calm ? warm.to : clamp(warm.step(dt), 0, 1.1)
      setLook(cap, 'uLit', clamp(on)); setLook(sign, 'uLit', 1); spill.material.uniforms.uAmount.value = on * 0.5
      sign.position.y = 0.006 * on; show.power.value = 0.94 + 0.22 * on

      for (let k = 0; k < LEDS; k++) {
        let want: number
        if (mode === 'wait') { const back = (((since * 0.85 - k / LEDS) % 1) + 1) % 1; want = s.calm ? 0.55 : 0.07 + 0.93 * Math.pow(1 - back, 3.2) }
        else if (mode === 'answer') want = s.calm || Math.min(k, LEDS - k) / (LEDS / 2) <= easeOut(since / 0.5) ? 1 : 0.12
        else want = Math.max(s.calm ? 0.7 : 0.72 + 0.25 * Math.sin(s.t * 1.5), on)
        want = Math.max(want, flash)
        level[k] = s.calm ? want : level[k] + (want - level[k]) * (1 - Math.exp(-dt * (want > level[k] ? 26 : 9)))
      }

      if ((due += dt) < 1 / 24) return
      due %= 1 / 24
      pic.clear()
      if (mode === 'wait') for (let i = 0; i < 3; i++) { const up = s.calm ? 0 : Math.max(0, Math.sin(since * 5.2 - i * 0.85)); pic.box(4 + i * 5, 5 - Math.round(up * 3), 3, 2, Math.round(150 + 105 * up)) }
      else if (mode === 'answer') {
        const n = s.calm ? 99 : (since - 0.12) * 34
        for (let i = 0; i < 9; i++) { const x = 6 + i, y = i < 3 ? 4 + i : 8 - i; if (i < n) pic.box(x, y, 1, 2) }
      } else {
        pic.strip(word, on > 0.3 ? 1 : 3, 1)
        if (on > 0.3 && (s.calm || (s.t * 1.6) % 1 < 0.55)) pic.box(18, 1, 2, 7)
      }
      show.show(pic)
    },
  }
}

export function cable(tint: Tint, focus: Num, from: THREE.Vector3, to: THREE.Vector3): Part {
  const root = new THREE.Group(), white = { focus }, up = new THREE.Vector3(0, 1, 0), R = 0.0175
  const pieces: THREE.BufferGeometry[] = [], turned = (r: number, h: number, soft: number, at: THREE.Vector3, axis: THREE.Vector3) => { pieces.push(drum(r, h, soft, 40).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis)).translate(at.x, at.y, at.z)) }
  const along = new THREE.Vector3(from.x, 0, from.z).normalize(), pipe = from.clone().setY(from.y + 0.05)
  turned(0.052, 0.078, 0.008, pipe, along); turned(0.034, 0.05, 0.006, pipe.clone().setY(pipe.y - 0.062), up); turned(0.0255, 0.03, 0.005, pipe.clone().setY(pipe.y - 0.094), up)
  const out = new THREE.Vector3(to.x, 0, to.z).normalize()
  turned(0.043, 0.05, 0.007, to.clone().addScaledVector(out, -0.02), out); out.y = -0.28; out.normalize()
  turned(0.0265, 0.05, 0.005, to.clone().addScaledVector(out, 0.022), out)

  root.add(solid(join(pieces), white))

  const a = pipe.clone().setY(pipe.y - 0.1), d = to.clone().addScaledVector(out, 0.035)
  const curve = new THREE.CubicBezierCurve3(a, a.clone().add(new THREE.Vector3(0.012, -0.44, 0.01)), d.clone().addScaledVector(out, 0.26).add(new THREE.Vector3(0, -0.06, 0.03)), d)
  const swing = new THREE.Group(), axis = d.clone().sub(a).normalize(), rope = solid(new THREE.TubeGeometry(curve, 72, R, 14, false).translate(-a.x, -a.y, -a.z), { color: tint.plate, focus, shade: 4, takes: 0.6 })
  swing.position.copy(a); swing.add(rope); root.add(swing)
  const sway = new Spring(0, 26, 2.6)
  return { root, step(dt, s) { sway.to = s.calm ? 0 : s.wind * 0.1; swing.quaternion.setFromAxisAngle(axis, s.calm ? 0 : sway.step(dt)) } }
}
