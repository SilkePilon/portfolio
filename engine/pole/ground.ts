import * as THREE from 'three'
import { U, CASTS, Spring, solid, slab, sheet, rect, rounded, drum, print, shadowChunk, gateChunk, type Num } from './kit'
import { join } from './signal-join'
import { bolt, word } from './sign-parts'
import { FONT } from './signs'
import type { Part } from './part'

export const BOX = { half: 0.875, door: 0.316, low: 0.2, high: 1.71 }

const floorVertex = 'varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'
const floorFragment = `
  varying vec3 vW; varying vec2 vUv; uniform float uNight, uFocus;
  ${shadowChunk}
  ${gateChunk}
  void main() {
    float s = shadowAt(vW); if (s < 0.004) discard;
    s *= smoothstep(1.0, 0.5, vUv.y) * smoothstep(1.0, 0.8, vUv.x);
    gl_FragColor = vec4(0.0, 0.0, 0.0, s * mix(0.235, 0.46, uNight) * mix(0.7, 1.0, uFocus));
    gate();
  }`

export function floor(focus: Num) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5).rotateX(-Math.PI / 2).translate(0, 0.0006, -1.4), new THREE.ShaderMaterial({
    uniforms: { ...U, uReach: { value: 9 }, uFocus: focus }, vertexShader: floorVertex, fragmentShader: floorFragment, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false,
  }))
  m.raycast = () => {}; m.renderOrder = -0.8
  return m
}

function shade(geo: THREE.BufferGeometry) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.layers.set(CASTS); m.raycast = () => {}; return m }

const hexagon = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 6, 1)

function foot(focus: Num): Part {
  const root = new THREE.Group(), white = { focus, casts: true }
  root.add(floor(focus), shade(new THREE.CylinderGeometry(0.18, 0.18, 5, 32).translate(0, 2.5, 0)))

  root.add(solid(drum(0.43, 0.035, 0.012, 72).translate(0, 0.0175, 0), { focus, color: '#dfdfe2', paper: 1, casts: true }))
  root.add(solid(drum(0.39, 0.05, 0.014, 72).translate(0, 0.06, 0), white))
  root.add(solid(drum(0.238, 0.13, 0.02, 64).translate(0, 0.15, 0), white), solid(drum(0.216, 0.05, 0.014, 64).translate(0, 0.235, 0), white))
  const rib = slab(rounded([[0.2, 0], [0.362, 0], [0.362, 0.03], [0.226, 0.2], [0.2, 0.2]], [0.001, 0.006, 0.006, 0.012, 0.001]), 0.03, 6, 0.005).translate(0, 0.085, -0.015)
  root.add(solid(join([0.35, 1.92, 3.49, 5.06].map(a => rib.clone().rotateY(a))), white))
  const ring = [0, 1, 2, 3].flatMap(i => [-0.36, 0.36].map(k => i * (Math.PI / 2) + 1.135 + k)), at = (g: THREE.BufferGeometry, a: number, y: number) => g.translate(Math.cos(a) * 0.318, y, Math.sin(a) * 0.318)
  root.add(solid(join(ring.map(a => at(drum(0.041, 0.012, 0.004, 28), a, 0.09))), { focus }))
  root.add(solid(join(ring.map((a, i) => at(hexagon(0.03, 0.034).rotateY(i * 0.7), a, 0.112))), white))
  root.add(solid(join(ring.map(a => at(drum(0.014, 0.034, 0.004, 18), a, 0.142))), { focus }))

  const stone = (w: number, d: number) => slab(rect(w, d, 0.016), 0.024, 8, 0.006).rotateX(-Math.PI / 2)
  const lay = (w: number, d: number, x: number, z: number) => { const m = solid(stone(w, d), { focus, casts: true, shade: 0.6 }); m.position.set(x, 0.001, z); root.add(m); return m }
  lay(0.52, 0.46, 0.74, 0.32); lay(0.52, 0.46, 1.285, 0.32); lay(0.52, 0.46, 1.285, -0.165)
  const up = lay(0.52, 0.46, 0.74, -0.165); up.position.y = 0.034; up.rotation.set(0.13, 0.03, 0.02)

  const plant = tulip(focus); plant.root.position.set(0.6, 0.01, 0.077); root.add(plant.root)
  const tuft = grass(focus, 3); tuft.root.position.set(1.013, 0.01, 0.09); root.add(tuft.root)
  return { root, step(dt, s) { plant.sway(dt, s.calm ? 0 : s.wind, s.t); tuft.sway(dt, s.calm ? 0 : s.wind, s.t + 0.6) } }
}

type P2 = [number, number]
function leaf(pts: P2[], wide: number, thick = 0.006) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0))), n = 16, l: P2[] = [], r: P2[] = []
  for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t), w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.8); l.push([p.x - d.y * w, p.y + d.x * w]); r.unshift([p.x + d.y * w, p.y - d.x * w]) }
  const s = new THREE.Shape(); [...l, ...r].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -thick / 2)
}
const GREEN = '#1aa562', DEEP = '#12814b'

function tulip(focus: Num) {
  const root = new THREE.Group(), stem = new THREE.Group(), cup = new THREE.Group(), lean = new Spring(0, 60, 5)
  root.add(stem)
  stem.add(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.012, 0.13, 0], [-0.004, 0.27, 0], [0.012, 0.39, 0]].map(p => new THREE.Vector3(...(p as [number, number, number])))), 24, 0.0105, 10), { color: GREEN, focus, casts: true, shade: 0 }))
  stem.add(solid(leaf([[0, 0], [-0.05, 0.09], [-0.085, 0.19], [-0.15, 0.27]], 0.026), { color: DEEP, focus, casts: true, shade: 0 }).translateZ(-0.012))
  stem.add(solid(leaf([[0, 0], [0.045, 0.1], [0.075, 0.18], [0.09, 0.3]], 0.025), { color: GREEN, focus, casts: true, shade: 0 }).translateZ(0.012))
  cup.position.set(0.013, 0.385, 0); cup.rotation.z = -0.1; stem.add(cup)
  const petal = (d: string, z: number, color: string) => {
    const n = d.split(' ').map(Number), s = new THREE.Shape(); s.moveTo(n[0], n[1]); for (let i = 2; i < n.length; i += 6) s.bezierCurveTo(n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5])
    cup.add(solid(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelOffset: -0.003, bevelSegments: 2, curveSegments: 18 }).translate(0, 0, z), { color, focus, casts: true, shade: 0 }))
  }
  petal('0 0 -0.062 -0.004 -0.084 0.05 -0.068 0.112 -0.066 0.13 -0.062 0.142 -0.058 0.154 -0.024 0.134 -0.004 0.1 0.006 0.06 0.006 0.03 0.004 0.01 0 0', -0.012, '#e0194f')
  petal('0 0 0.062 -0.004 0.084 0.05 0.068 0.112 0.066 0.13 0.062 0.142 0.058 0.154 0.024 0.134 0.004 0.1 -0.006 0.06 -0.006 0.03 -0.004 0.01 0 0', -0.01, '#e0194f')
  petal('0 0 -0.03 0.006 -0.046 0.036 -0.042 0.078 -0.038 0.116 -0.018 0.146 0 0.166 0.018 0.146 0.038 0.116 0.042 0.078 0.046 0.036 0.03 0.006 0 0', 0.008, '#ff4672')
  return { root, sway(dt: number, wind: number, t: number) { lean.to = -wind * 0.09 - (wind ? Math.sin(t * 2.3) * 0.018 : 0); if (!wind) lean.set(0); else lean.step(dt); stem.rotation.z = lean.x; cup.rotation.z = -0.1 + lean.x * 1.3 } }
}

function grass(focus: Num, n: number, big = 1) {
  const root = new THREE.Group(), blades: THREE.Mesh[] = [], lean = new Spring(0, 90, 6)
  const kinds: P2[][] = [[[0, 0], [-0.02, 0.05], [-0.055, 0.105]], [[0, 0], [0.004, 0.07], [0.018, 0.145]], [[0, 0], [0.026, 0.045], [0.068, 0.082]], [[0, 0], [-0.006, 0.05], [-0.018, 0.1]]]
  for (let i = 0; i < n; i++) { const b = solid(leaf(kinds[i % 4].map(([x, y]) => [x * big, y * big] as P2), 0.0085 * big, 0.004), { color: i % 2 ? GREEN : DEEP, focus, shade: 0, line: 0.8 }); b.position.set((i - n / 2) * 0.012, 0, i % 2 ? 0.006 : -0.004); blades.push(b); root.add(b) }
  return { root, sway(dt: number, wind: number, t: number) { lean.to = -wind * 0.14 - (wind ? Math.sin(t * 3.1) * 0.03 : 0); if (!wind) lean.set(0); else lean.step(dt); blades.forEach((b, i) => { b.rotation.z = lean.x * (0.7 + (i % 3) * 0.3) }) } }
}

function cabinet(focus: Num): Part {
  const root = new THREE.Group(), white = { focus, casts: true }, W = BOX.half * 2, D = 0.58, F = D / 2, { low, high } = BOX
  const gap = { color: '#c3c3c9', paper: 1, flat: true, bare: true, focus, takes: 0 }
  root.add(solid(slab(rect(W - 0.1, 0.13, 0.012), D - 0.09, 6, 0.008).translate(0, 0.065, -(D - 0.09) / 2), { focus, color: '#dfdfe2', paper: 1, casts: true }))
  const tall = 1.72
  root.add(solid(slab(rect(W, tall, 0.03), D, 10, 0.012).translate(0, 0.11 + tall / 2, -F), white))
  const crown = new THREE.Shape(), r = F + 0.075
  crown.moveTo(-r, 0); crown.lineTo(r, 0); crown.lineTo(r, 0.052); crown.bezierCurveTo(r, 0.082, r - 0.02, 0.09, r - 0.05, 0.096); crown.bezierCurveTo(r * 0.45, 0.128, -r * 0.45, 0.128, -r + 0.05, 0.096); crown.bezierCurveTo(-r + 0.02, 0.09, -r, 0.082, -r, 0.052); crown.closePath()
  const roof = new THREE.ExtrudeGeometry(crown, { depth: W + 0.12, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelOffset: -0.012, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -(W + 0.12) / 2).rotateY(Math.PI / 2)
  root.add(solid(roof.translate(0, 1.838, 0), white), solid(slab(rect(W + 0.05, D + 0.05, 0.02), 0.022, 6, 0.005).rotateX(-Math.PI / 2).translate(0, 1.82, 0), { focus }))

  const dw = W / 2 - 0.034, dh = high - low, thick = BOX.door - F
  for (const s of [-1, 1]) {
    root.add(solid(slab(rect(dw, dh, 0.022), thick + 0.004, 8, 0.005).translate((dw / 2 + 0.006) * s, (low + high) / 2, F - 0.004), { focus }))
    root.add(solid(join([0.2, 0.78, 1.3].map(y => drum(0.0135, 0.1, 0.004, 16).translate((dw + 0.018) * s, low + y, F + 0.012))), { focus }))
  }
  const slots = [-1, 1].flatMap(s => [0, 1, 2, 3].map(i => [s * (dw / 2 + 0.006), low + 0.075 + i * 0.034] as const))
  root.add(solid(join(slots.map(([x, y]) => sheet(rect(0.34, 0.013, 0.0064), 6).translate(x, y, BOX.door + 0.0012))), gap))
  root.add(solid(join(slots.map(([x, y]) => slab(rect(0.354, 0.007, 0.0033), 0.008, 4, 0.002).translate(x, y + 0.0095, BOX.door - 0.002))), { focus, takes: 0, line: 0.6 }))

  const lock = new THREE.Group(); lock.position.set(0.075, 1.02, BOX.door); root.add(lock)
  lock.add(solid(slab(rect(0.074, 0.3, 0.022), 0.016, 10, 0.005), white), solid(slab(rect(0.04, 0.17, 0.016), 0.026, 10, 0.008).translate(0, 0.045, 0.01), white))
  lock.add(solid(sheet(rect(0.05, 0.008, 0.004)).translate(0, -0.062, 0.0168), gap))
  lock.add(solid(drum(0.02, 0.016, 0.005, 28).rotateX(Math.PI / 2).translate(0, -0.1, 0.02), { focus, takes: 0 }), solid(sheet(rect(0.007, 0.021, 0.003)).translate(0, -0.1, 0.0288), { ...gap, color: '#77777f' }))

  const pw = 0.27, ph = 0.088, plate = new THREE.Group(); plate.position.set(0.655, high - 0.105, BOX.door); root.add(plate)
  const art = print(pw * 100, ph * 100, (c, w, h) => { c.fillStyle = '#ececef'; c.fillRect(0, 0, w, h); word(c, 'No. 80', w / 2, h / 2, { font: FONT, size: 4.9, weight: 600, track: 0.01, fill: '#6f6f77', shade: '#ffffff' }, true) }, 10)
  if (!document.fonts.check(`600 40px ${FONT}`)) document.fonts.load(`600 40px ${FONT}`).then(() => art.redraw(), () => {})
  plate.add(solid(slab(rect(pw, ph, 0.014), 0.007, 8, 0.002), { focus, takes: 0.6 }), solid(sheet(rect(pw - 0.014, ph - 0.014, 0.008)).translate(0, 0, 0.0078), { map: art.map, paper: 0.72, flat: true, bare: true, focus, takes: 0.6 }))
  for (const s of [-1, 1]) { const b = bolt(0.0075, 0.4 * s, focus); b.position.set(s * (pw / 2 - 0.024), 0, 0.007); plate.add(b) }

  const side = new THREE.Group(); side.position.set(-BOX.half, 0, 0); side.rotation.y = -Math.PI / 2; root.add(side)
  side.add(solid(slab(rect(D - 0.13, dh - 0.06, 0.03), 0.012, 8, 0.005).translate(0, (low + high) / 2, 0), { focus }))
  side.add(solid(join([0, 1, 2, 3, 4].map(i => sheet(rect(0.27, 0.015, 0.0074), 6).translate(0, high - 0.13 - i * 0.042, 0.0132))), gap))

  const a = grass(focus, 4, 1.15), b = grass(focus, 3); a.root.position.set(-0.73, 0, F + 0.03); b.root.position.set(0.6, 0, F + 0.03); root.add(a.root, b.root)
  return { root, step(dt, s) { const w = s.calm ? 0 : s.wind; a.sway(dt, w, s.t); b.sway(dt, w, s.t + 1.1) } }
}

export const ground = (focusPole: Num, focusBox: Num): { foot: Part; box: Part } => ({ foot: foot(focusPole), box: cabinet(focusBox) })
