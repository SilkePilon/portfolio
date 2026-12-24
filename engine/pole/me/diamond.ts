import * as THREE from 'three'
import { U, solid, slab, sheet, rounded, inset, rect, drum, print, focusChunk, gateChunk, type Num, type Ctx } from '../kit'
import { plate } from '../signs'

export const HALF = 0.86, RIM = 0.026, RES = 8
export const TONE = { plate: '#e1e1e3', light: '#f3f3f5', soft: '#bebec2', mid: '#9b9ba0', deep: '#828288', ink: '#2b2b30' }
const CORNERS: [number, number][] = [[0, -HALF], [HALF, 0], [0, HALF], [-HALF, 0]]

export const P = (d: string) => new Path2D(d)

type Tile = { c: Ctx; x: number; y: number; w: number; h: number }
export function tile(x: number, y: number, w: number, h: number): Tile {
  const el = document.createElement('canvas'), c = el.getContext('2d', { willReadFrequently: true })!
  el.width = Math.round(w * RES); el.height = Math.round(h * RES); c.setTransform(RES, 0, 0, RES, -x * RES, -y * RES)
  return { c, x, y, w, h }
}
export const lay = (c: Ctx, t: Tile) => c.drawImage(t.c.canvas, t.x, t.y, t.w, t.h)

export function sink(t: Tile, o: { by?: number; dy?: number; blur?: number } = {}) {
  const s = tile(t.x, t.y, t.w, t.h), c = s.c, el = t.c.canvas, far = el.width * 2
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'copy'; c.fillStyle = '#000'; c.fillRect(0, 0, el.width, el.height)
  c.globalCompositeOperation = 'destination-out'; c.shadowColor = '#000'; c.shadowBlur = (o.blur ?? 2.6) * RES; c.shadowOffsetX = far; c.shadowOffsetY = (o.dy ?? 2) * RES
  c.drawImage(el, -far, 0); c.restore()
  t.c.save(); t.c.globalCompositeOperation = 'source-atop'; t.c.globalAlpha = o.by ?? 0.15; lay(t.c, s); t.c.restore()
}

function ground() {
  const t = tile(-83, -83, 166, 166), c = t.c, k = (HALF - RIM * Math.SQRT2) * 100 - 13.4 * Math.SQRT2, p = P(`M0 ${-k} L${k} 0 L0 ${k} L${-k} 0 Z`)
  c.lineJoin = 'round'; c.lineWidth = 26.8; c.strokeStyle = c.fillStyle = TONE.plate; c.stroke(p); c.fill(p); sink(t, { by: 0.17, dy: 1.3, blur: 1.5 })
  return t
}

function sleeve(focus: Num) {
  const g = new THREE.Group(), turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))
  const bar = (long: number, lip: number, out: number, up: number) => slab(rounded([[-lip, -0.138], [out, -0.138], [out, up], [-lip, up]], [0.004, 0.012, 0.012, 0.004]), long, 5).translate(0, 0, -long / 2).applyMatrix4(turn)
  g.add(solid(bar(0.25, 0.05, 0.013, 0.02), { focus, casts: true }), solid(bar(0.2575, 0.049, 0.012, 0.019), { color: '#bebec1', paper: 1, flat: true, bare: true, focus }))
  return g
}

export function bolt(focus: Num, turn: number) {
  const g = new THREE.Group()
  g.add(solid(drum(0.042, 0.014, 0.005).rotateX(Math.PI / 2).translate(0, 0, 0.007), { focus }), solid(drum(0.027, 0.03, 0.01).rotateX(Math.PI / 2).translate(0, 0, 0.022), { focus }))
  const slot = solid(sheet(rect(0.036, 0.0075, 0.002)).translate(0, 0, 0.0385), { color: '#b4b4b9', flat: true, bare: true, focus, takes: 0 })
  slot.rotation.z = turn; g.add(slot)
  return g
}

export function diamond(focus: Num, o: { art?: (c: Ctx) => void; holes?: THREE.Path[]; bolts?: 'sides' | 'ends' } = {}) {
  const root = new THREE.Group(), bare = ground()
  const p = plate(CORNERS, { r: 0.16, rim: RIM, depth: 0.12, focus, px: RES, holes: o.holes, art: c => { c.fillStyle = TONE.plate; c.fillRect(-100, -100, 200, 200); lay(c, bare); o.art?.(c) } })
  p.face.renderOrder = -0.6; root.add(p.root)
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const c = sleeve(focus); c.position.set((x * HALF) / 2, (y * HALF) / 2, 0); c.rotation.z = Math.atan2(y, x) - Math.PI / 2; root.add(c) }
  for (const [at, turn] of [[-0.7, 0.5], [0.7, -0.9]]) { const b = bolt(focus, turn); if (o.bolts === 'ends') b.position.y = at; else b.position.x = at; root.add(b) }
  return { root, art: p.art, face: p.face }
}

export const faceSheet = (d = 0) => sheet(rounded(inset(CORNERS, RIM + d), Math.max(0.01, 0.16 - RIM - d)))

export function onto(m: THREE.Mesh, layer = 1) {
  const mat = m.material as THREE.ShaderMaterial; mat.polygonOffset = true; mat.polygonOffsetFactor = -layer; mat.polygonOffsetUnits = -4 * layer
  m.renderOrder = -0.6 + layer * 0.05; return m
}

export function patch(focus: Num, x: number, y: number, w: number, h: number, draw: (c: Ctx) => void) {
  const art = print(w, h, c => { c.translate(-x, -y); draw(c) }, RES)
  const m = onto(solid(new THREE.PlaneGeometry(w / 100, h / 100).translate((x + w / 2) / 100, -(y + h / 2) / 100, 0.002), { map: art.map, flat: true, bare: true, focus }))
  return { mesh: m, redraw: () => art.redraw() }
}

export function pane(geo: THREE.BufferGeometry, paint: string, uniforms: Record<string, { value: unknown }>, focus: Num, clear = true) {
  return new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...U, uFocus: focus, ...uniforms }, transparent: clear, premultipliedAlpha: true,
    vertexShader: 'varying vec2 vUv, vP; void main() { vUv = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv, vP; ${focusChunk} ${gateChunk} ${paint}
      void main() { vec4 c = paint(); gl_FragColor = vec4(focused(c.rgb * mix(1.0, 0.86, uNight)) * c.a, c.a); gate(); }`,
  }))
}

export function picture(url: string, done?: () => void) {
  const map = new THREE.TextureLoader().load(url, done); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 16; map.premultiplyAlpha = false
  return map
}
export const PORTRAIT = { url: '/me/cut.webp', w: 400, h: 380, face: [175, 150] as const }
export const ENGRAVING = '/me/engraving.webp'
