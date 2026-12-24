import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { solid, hull, rounded, rect, sheet, print, CASTS, type Ctx } from './kit'
import { MINI, miniFront } from './mini-front'

type V = [number, number, number]
type P2 = [number, number]
type Paint = keyof typeof PAINTS
type Unit = 'screen' | 'pis' | 'mesh' | 'switch' | 'blank' | 'patch' | 'hex' | 'slots' | 'mini' | 'silver' | 'foot'

const PAINTS = {
  leg: '#2d2d37', joint: '#41414e', panel: '#33333e', hollow: '#15151a', acrylic: '#1f1f26', tray: '#26262f', steel: '#e2e3e9', socket: '#4a4b57', grey: '#9fa1ad',
  white: '#ffffff', cable: '#5a5b69', plug: '#454653', yellow: '#ffcf0a', port: '#101014', blue: '#2b7bff', green: '#3ddc84', amber: '#ffb52e',
}
const NAMES = Object.keys(PAINTS) as Paint[]
const TONES = [[0, 0], [0.13, 0.03], [0.07, 0.015], [-0.34, -0.15], [-0.5, -0.24]]

let palette: THREE.Texture | null = null
const colours = () => palette ??= print(NAMES.length, TONES.length, c => NAMES.forEach((n, x) => {
  const base = new THREE.Color(PAINTS[n]), dark = base.r * 0.3 + base.g * 0.56 + base.b * 0.14 < 0.5
  TONES.forEach(([a, b], y) => { const k = dark ? a : b, to = new THREE.Color(k > 0 ? '#ffffff' : '#000000'); c.fillStyle = '#' + base.clone().lerp(to, Math.abs(k)).getHexString(); c.fillRect(x, y, 1, 1) })
}), 8).map

export const FULL: Unit[] = ['screen', 'pis', 'mesh', 'switch', 'blank', 'patch', 'hex', 'blank', 'slots', 'mini', 'mini', 'silver', 'foot']
const TALL: Partial<Record<Unit, number>> = { pis: 2, mesh: 2 }
const U1 = 44.45, W = 144, D = 130, FLOOR = 28, IN = 127

type Dial = (c: Ctx, t: number) => void
export type RackOptions = {
  units?: Unit[]
  frame?: number[]
  fine?: boolean
  line?: number
  shadow?: boolean
  dials?: Dial[]
  res?: number
}

const simple = (hue: string, part: number, text: string): Dial => c => {
  c.fillStyle = '#0a0a0d'; c.fillRect(0, 0, 240, 240); c.lineWidth = 22; c.lineCap = 'round'
  for (const [a, col] of [[1, '#2f2f39'], [part, hue]] as const) { c.strokeStyle = col; c.beginPath(); c.arc(120, 120, 100, -Math.PI / 2, -Math.PI / 2 + a * Math.PI * 2 - 0.001); c.stroke() }
  c.fillStyle = '#f4f4f6'; c.font = '700 92px "Outfit Variable", sans-serif'; c.textAlign = 'center'; c.fillText(text, 120, 153)
}
const DIALS = [simple('#5dd68c', 1, '7/7'), simple('#6ea8ff', 0.39, '39'), simple('#a78bfa', 0.7, '57'), simple('#f5b84a', 0.55, '16')]

export function rack(o: RackOptions = {}) {
  const { units = FULL, frame = [6, 6, 3], fine = true, line = 1, shadow = false, dials = DIALS, res = 1.4 } = o
  const root = new THREE.Group(), lined: THREE.BufferGeometry[] = [], cords: THREE.BufferGeometry[] = [], sheets: THREE.BufferGeometry[] = [], bare: THREE.BufferGeometry[] = [], glow: [THREE.BufferGeometry[], THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], [], []]
  const takes = shadow ? 1 : 0, n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3()

  const part = (geo: THREE.BufferGeometry, paint: Paint, at: V = [0, 0, 0], to = lined) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.translate(...at)
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), x = (NAMES.indexOf(paint) + 0.5) / NAMES.length
    for (let i = 0; i < p.count; i += 3) {
      n.fromBufferAttribute(p, i); a.fromBufferAttribute(p, i + 1).sub(n); b.fromBufferAttribute(p, i + 2).sub(n); n.copy(a.cross(b)).normalize()
      const tone = n.y > 0.8 ? 1 : n.y > 0.25 ? 2 : n.y < -0.6 ? 4 : Math.abs(n.x) > 0.75 || n.z < 0 ? 3 : 0
      for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = x; uv[(i + k) * 2 + 1] = 1 - (tone + 0.5) / TONES.length }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    const ink = to === lined || to === cords || to === sheets
    if (ink) hull(g)
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(ink ? ['off'] : [])].includes(k)) g.deleteAttribute(k)
    to.push(g)
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint, to = lined) => part(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), paint, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], to)
  const plate = (x: number, y: number, w: number, h: number, z0: number, z1: number, r: number, paint: Paint, to = lined) => part(new THREE.ExtrudeGeometry(rect(w, h, r), { depth: z1 - z0, bevelEnabled: false, curveSegments: fine ? 6 : 3 }), paint, [x, y, z0], to)
  const front = (s: THREE.Shape, z0: number, z1: number, paint: Paint) => part(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }), paint, [0, 0, z0])
  const side = (s: THREE.Shape, x: number, thick: number, paint: Paint, chamfer = 0) => part(new THREE.ExtrudeGeometry(s, { depth: thick - chamfer * 2, bevelEnabled: chamfer > 0, bevelSize: chamfer, bevelThickness: chamfer, bevelOffset: -chamfer, bevelSegments: 1, curveSegments: 7 }).translate(0, 0, -thick / 2 + chamfer).rotateY(-Math.PI / 2), paint, [x, 0, 0])
  const screw = (x: number, y: number, z: number, r = 4.9) => {
    const k = fine ? 20 : 10
    part(new THREE.CylinderGeometry(r, r, 4.4, k).rotateX(Math.PI / 2), 'steel', [x, y, z + 2.2], fine ? lined : bare); part(new THREE.CircleGeometry(r * 0.5, 6), 'socket', [x, y, z + 4.7], bare)
  }
  const sideScrew = (s: number, y: number, z: number) => { for (const [r, x, paint] of [[5.2, 0.3, 'hollow'], [3.5, 0.6, 'steel']] as const) part(new THREE.CircleGeometry(r, 16).rotateY((s * Math.PI) / 2), paint, [s * (W + x), y, z], bare) }
  const lamp = (x: number, y: number, z: number, r: number, paint: Paint, group = 0) => part(new THREE.CircleGeometry(r, 14), paint, [x, y, z], glow[group])
  const skin = (x: number, y: number, z: number, w: number, h: number, r: number, draw: (c: Ctx, w: number, h: number) => void, k = 5, lit = 0) => {
    const art = print(w, h, draw, k * (fine ? 1 : 0.6)), m = solid(sheet(rect(w, h, r)), { map: art.map, flat: true, bare: true, takes: lit ? 0 : takes, lit }); m.position.set(x, y, z); root.add(m); return art
  }
  const ribbon = (points: V[], w: number, thick: number, paint: Paint) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal'), N = fine ? 30 : 14, ring: THREE.Vector3[][] = [], up = new THREE.Vector3(1, 0, 0), pos: number[] = []
    for (let i = 0; i <= N; i++) {
      const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N), out = new THREE.Vector3().crossVectors(up, t).normalize(), across = new THREE.Vector3().crossVectors(t, out).normalize()
      if (out.z < 0) { out.negate(); across.negate() }
      if (across.x < 0) across.negate()
      ring.push(([[-1, 1], [1, 1], [1, -1], [-1, -1]] as P2[]).map(([x, z]) => p.clone().addScaledVector(across, (x * w) / 2).addScaledVector(out, (z * thick) / 2)))
    }
    const quad = (A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, D: THREE.Vector3) => { for (const v of [A, B, C, A, C, D]) pos.push(v.x, v.y, v.z) }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; quad(ring[i][k], ring[i + 1][k], ring[i + 1][j], ring[i][j]) }
    const [s, e] = [ring[0], ring[N]]; quad(s[0], s[1], s[2], s[3]); quad(e[3], e[2], e[1], e[0])
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); part(g, paint, [0, 0, 0], cords)
  }

  const count = units.reduce((s, u) => s + (TALL[u] ?? 1), 0), TOP = FLOOR + count * U1, y = (up: number) => TOP + up
  const joints = frame.slice(0, -1).map((_, i) => TOP - frame.slice(0, i + 1).reduce((s, v) => s + v, 0) * U1)
  box(-IN + 2, IN - 2, FLOOR, TOP + 2, -D + 6, 122, 'hollow', bare)
  for (const s of [-1, 1]) {
    const x = (from: number, to: number): P2 => (s > 0 ? [from, to] : [-to, -from])
    for (const z of [-1, 1]) box(...x(IN, W - 0.8), FLOOR - 6, TOP + 4, ...((z > 0 ? [96, D - 1] : [1 - D, -96]) as P2), 'leg')
    box(...x(W - 7, W - 4), FLOOR - 4, TOP + 2, -97, 97, 'acrylic', sheets)
    const grip = rounded([[-D, y(0)], [D, y(0)], [D, y(15)], [64, y(69)], [-64, y(69)], [-D, y(15)]], [1, 1, 5, 9, 9, 5])
    grip.holes.push(new THREE.Path(rounded([[-97, y(17)], [97, y(17)], [97, y(24)], [55, y(54)], [-55, y(54)], [-97, y(24)]], [6, 6, 9, 11, 11, 9]).getPoints(8)))
    side(grip, s * (W - 15), 30, 'joint', 3.4)
    side(rounded([[-121, y(3)], [-121, y(-54)], [-99, y(-54)], [-99, y(-8)], [99, y(-8)], [99, y(-54)], [121, y(-54)], [121, y(3)]], [1, 3, 3, 15, 15, 3, 3, 1]), s * (W - 2.6), 5, 'joint')
    side(rounded([[-D, 5], [114, 5], [121, 24], [121, 74], [99, 74], [99, 25], [-99, 25], [-99, 74], [-D, 74]], [10, 1, 1, 3, 3, 15, 15, 3, 3]), s * (W - 2.6), 5, 'joint')
    for (const z of [-110, 110]) for (const k of [0, 1, 2]) { sideScrew(s, y(-13 - k * 15), z); sideScrew(s, 32 + k * 15, z) }
    for (const j of joints) for (const z of [-110, 110]) { side(rounded([[z - 9.5, j - 47], [z + 9.5, j - 47], [z + 9.5, j + 47], [z - 9.5, j + 47]], 3), s * (W - 2.6), 5, 'joint'); for (const k of [-37, -22, -7, 7, 22, 37]) sideScrew(s, j + k, z) }
    for (const j of joints) { plate(s * (IN + W) / 2, j, W - IN - 0.6, 80, 122, D + 1.4, 3.4, 'joint'); for (const k of [-31, -15, 15, 31]) screw(s * 135.6, j + k, D + 1.4) }
    for (const k of [-10, -28]) screw(s * 135.6, y(k), D + 1.4)
    for (const k of [34, 52]) screw(s * 135.6, k, D + 1.4)
  }
  front(rounded([[-W, y(15)], [-W, y(-39)], [-IN, y(-39)], [-IN, y(1)], [IN, y(1)], [IN, y(-39)], [W, y(-39)], [W, y(15)]], [1, 3.4, 3.4, 1.5, 1.5, 3.4, 3.4, 1]), 121, D + 1.4, 'joint')
  const foot = rounded([[-W, 0], [W, 0], [W, 63], [IN, 63], [IN, FLOOR - 1.4], [-IN, FLOOR - 1.4], [-IN, 63], [-W, 63]], [25, 25, 3.4, 3.4, 1.5, 1.5, 3.4, 3.4])
  foot.holes.push(new THREE.Path(rounded([[-113, 8], [113, 8], [113, 16], [-113, 16]], 3.9).getPoints(6)))
  front(foot, 114, D + 1.4, 'joint'); box(-122, 122, 5, 22, 104, 113, 'hollow', bare); box(-IN, IN, 6, 22, -D, -D + 12, 'joint')
  box(-114, 114, y(4), y(8), -D + 3, 121, 'acrylic', sheets)

  const Z = D, arts: ReturnType<typeof print>[] = [], pis: V[] = [], spots: { sw: number; patch: number } = { sw: 0, patch: 0 }
  const gap = fine ? 2 : 3.4
  let up = TOP
  units.forEach((u, index) => {
    const h = (TALL[u] ?? 1) * U1, m = up - h / 2; up -= h
    plate(0, m, 251.4, h - gap, 121, Z, 1.6, 'panel')
    for (const s of [-1, 1]) for (const k of [-1, 1]) if (fine || u !== 'mini') screw(s * 118.2, m + k * (h / 2 - 6.4), Z, fine ? 4.7 : 5.2)
    if (u === 'screen') for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 49; if (fine) part(new THREE.CylinderGeometry(17.6, 17.6, 1.6, 48).rotateX(Math.PI / 2), 'hollow', [x, m, Z + 0.4]); arts.push(skin(x, m, Z + 1.5, 33.6, 33.6, 16.7, (c, w) => { c.save(); c.scale(w / 240, w / 240); dials[i](c, 0); c.restore() }, res * 7, 1)) }
    if (u === 'pis') {
      plate(0, m, 204, 84, Z - 1, Z + 1, 2, 'hollow')
      const slot = (x: number, w: number) => { plate(x, m, w - (fine ? 2.4 : 3), 80, Z, Z + 4, 1, 'tray'); for (const s of [-1, 1]) plate(x, m + s * 37.4, w - (fine ? 2.4 : 3), 8, Z + 2, Z + 9, 1.4, 'grey') }
      const steelBox = (x: number, y0: number, w: number, hh: number) => plate(x, y0, w, hh, Z + 3, Z + 8, 1, 'steel')
      for (const [i, x] of [-87.5, -62.5, -37.5, -12.5, 37.5].entries()) {
        slot(x, 25); steelBox(x, m + 21, 15.6, 14.6); plate(x, m + 19.8, 11.6, 9.6, Z + 7.6, Z + 8.4, 0.6, 'port', bare)
        lamp(x - 5, m + 26, Z + 8.8, 1.7, 'green', i % 2 ? 1 : 2); lamp(x + 5, m + 26, Z + 8.8, 1.7, 'amber', i % 3 ? 2 : 1)
        if (fine) for (const q of [0, 1]) { const yy = m + 2.4 - q * 18.6; steelBox(x, yy, 15.6, 15.4); for (const e of [-1, 1]) { plate(x + e * 3.6, yy, 5.4, 12.4, Z + 7.6, Z + 8.4, 0.6, 'port', bare); plate(x + e * 3.6 - 0.8, yy, 1.9, 10.4, Z + 8.4, Z + 8.8, 0.3, q || i === 4 ? 'steel' : 'blue', bare) } }
        else for (const q of [0, 1]) plate(x, m + 2.4 - q * 18.6, 14.6, 14, Z + 4, Z + 8, 1, q ? 'grey' : 'blue', bare)
        pis.push([x, m + 19.4, Z + 8])
      }
      slot(12.5, 25); slot(75, 50)
      for (const [x, w, c1, c2] of [[12.5, 18, '#ea2a1f', '#ff9a3c'], [75, 42, '#00a862', '#59e0b0']] as const) skin(x, m, Z + 4.4, w, 62, 2.4, (c, w, h) => {
        c.fillStyle = '#101014'; c.fillRect(0, 0, w, h); c.lineWidth = fine ? 4 : 5; const step = fine ? 7.6 : 10
        for (let i = -4; i < w / step + 1; i++) { c.strokeStyle = (i + 40) % 3 ? c1 : c2; c.beginPath(); c.moveTo(i * step, h + 2); c.lineTo(i * step + 20, -2); c.stroke() }
        c.fillStyle = '#26262f'; for (const q of [19.6, 40]) c.fillRect(0, q, w, 3)
      })
    }
    if (u === 'mesh') {
      plate(0, m, 196, 74, Z - 0.6, Z + 0.6, 6, 'hollow')
      skin(0, m, Z + 0.9, 192, 70, 5, (c, w, h) => {
        c.fillStyle = '#191920'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round'
        for (const [col, lw] of [['#3d3e4a', 8], ['#2a2a34', 5]] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-6, 20); c.bezierCurveTo(30, 2, 96, 8, 150, 30); c.bezierCurveTo(186, 46, 150, 66, 96, 54); c.bezierCurveTo(50, 46, 20, 72, 8, 50); c.bezierCurveTo(0, 26, 66, 20, 200, 58); c.stroke() }
        c.strokeStyle = '#0f0f13'; c.lineWidth = 1.1; for (let i = -h; i < w + h; i += 4.6) for (const s of [0, 1]) { c.beginPath(); c.moveTo(i, s ? 0 : h); c.lineTo(i + h, s ? h : 0); c.stroke() }
      }, 6)
    }
    if (u === 'switch') {
      spots.sw = m; plate(0, m, 162, 36, Z - 2, Z + 14, 5, 'white'); plate(14, m - 1.6, 122, 19, Z + 13, Z + 14.8, 1.6, 'hollow', bare); lamp(-70, m, Z + 14.6, 2.6, 'blue')
      for (let i = 0; i < 8; i++) { const x = -39.5 + i * 15.3; if (fine) { plate(x, m - 2.6, 12, 11.4, Z + 14, Z + 15.4, 0.8, 'port', bare); lamp(x - 3.6, m + 5.4, Z + 15.3, 1.5, 'green', i % 2 ? 1 : 0); lamp(x + 3.6, m + 5.4, Z + 15.3, 1.5, i % 3 ? 'green' : 'amber', i % 3 ? 2 : 1) } else lamp(x, m + 5.8, Z + 15.4, 2, 'green', i % 3) }
    }
    if (u === 'patch') { spots.patch = m; for (let i = 0; i < 8; i++) { const x = -56 + i * 19; plate(x, m + 1, 15.6, 19, Z - 0.5, Z + 3, 1, 'joint'); plate(x, m, 11, 10, Z + 2, Z + 3.6, 0.6, 'port', bare) } }
    if (u === 'hex') {
      plate(0, m, 118, 30, Z - 0.6, Z + 0.6, 2, 'hollow')
      skin(0, m, Z + 0.9, 114, 26, 1.4, (c, w, h) => {
        const s = fine ? 7.4 : 10; c.fillStyle = '#e9eaef'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d1d24'; c.lineWidth = s * 0.32
        for (let j = -1; j * s * 0.866 < h + s; j++) for (let i = -1; i * s < w + s; i++) { const x = (i + (j & 1) / 2) * s, y = j * s * 0.866; c.beginPath(); for (let k = 0; k < 6; k++) { const q = Math.PI / 2 + (k * Math.PI) / 3; c.lineTo(x + Math.cos(q) * s * 0.577, y + Math.sin(q) * s * 0.577) } c.closePath(); c.stroke() }
      }, 8)
      plate(0, m, 25, 14, Z, Z + 3, 6.8, 'steel'); skin(0, m, Z + 3.4, 20, 9.4, 4.6, (c, w, h) => { c.fillStyle = '#2b7bff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(4, 2.6, 7, 1.5); c.fillRect(4, 5.4, 12, 1.5) }, 10, 1)
      for (const x of [-88, 90]) { plate(x, m - 1, 16, 19, Z - 0.5, Z + 2.4, 1, 'grey'); plate(x, m - 3, 13.4, 13.4, Z + 2, Z + 3, 0.6, 'port', bare) }
    }
    if (u === 'slots') for (const x of [-50.5, 50.5]) { plate(x, m, 96, 27, Z - 0.4, Z + 0.5, 1, 'port'); box(x - 46, x + 46, m - 13, m - 7, Z + 0.4, Z + 0.7, 'tray', bare) }
    if (u === 'mini' || u === 'silver') { plate(0, m, 181, 37, Z - 0.8, Z + 1.6, 4.4, 'hollow'); skin(0, m, Z + 2, MINI.w, MINI.h, MINI.r, c => miniFront(c, u === 'silver' ? 'g5' : 'g6'), 7) }
    if (u === 'foot') for (const x of [-101, 101]) plate(x, m - 11, 15, 6, Z - 0.4, Z + 0.4, 2.9, 'port')
    void index
  })

  const width = fine ? 6 : 8, port = (i: number) => -39.5 + i * 15.3, plugAt = (x: number, y0: number, z: number, paint: Paint) => plate(x, y0, 10.6, 10.4, z, z + 11, 1.2, paint)
  const order = [0, 1, 2, 3, 7], fall = pis.length && spots.sw ? pis[0][1] - spots.sw : 0
  pis.forEach(([x, py, z], i) => {
    const sx = port(order[i]), s = spots.sw, out = z + 20 + i * 1.5; plugAt(x, py, z, 'plug')
    ribbon([[x, py + 1, z + 8], [x, py - 5, out - 2], [x + (sx - x) * 0.12, py - 22, out], [x + (sx - x) * 0.62, py - fall * 0.6, out + 1], [sx, s + 22, Z + 34], [sx, s + 5, Z + 28], [sx, s - 1, Z + 24]], width, 2.2, 'cable'); plugAt(sx, s - 2.4, Z + 15, 'plug')
  })
  if (spots.sw && spots.patch) for (let i = 0; i < 8; i++) {
    const sx = port(i), px = -56 + i * 19, s = spots.sw, p = spots.patch; if (!order.includes(i)) plugAt(sx, s - 2.4, Z + 15, i === 4 ? 'yellow' : 'plug')
    if (!fine && i % 2) continue
    ribbon([[sx, s - 5, Z + 24], [sx, s - 13, Z + 33], [sx + (px - sx) * 0.2, s - 26, Z + 35], [sx + (px - sx) * 0.8, p + 17, Z + 26], [px, p + 4, Z + 17], [px, p, Z + 11]], width, 2.2, 'cable'); plugAt(px, p, Z + 2, 'plug')
  }

  const whole = (list: THREE.BufferGeometry[], lit = 0, ink = 0, dark = takes) => {
    if (!list.length) return null
    const m = solid(mergeGeometries(list), { map: colours(), flat: true, bare: !ink, takes: lit ? 0 : dark, lit, line: line * ink }); (m.material as THREE.ShaderMaterial).transparent = false
    if (shadow && !lit) m.layers.enable(CASTS)
    root.add(m); return m
  }
  whole(lined, 0, 1); whole(cords, 0, 0.62); whole(sheets, 0, 1, 0); whole(bare)
  const lamps = glow.map(g => whole(g, 1))
  return {
    root,
    blink: (t: number) => { if (lamps[1]) lamps[1].visible = Math.sin(t * 9.1) + Math.sin(t * 5.3) > -1.1; if (lamps[2]) lamps[2].visible = Math.sin(t * 7.7 + 2) + Math.sin(t * 12.1) > -1.2 },
    show: (t: number) => arts.forEach((art, i) => art.redraw((c, w) => { c.save(); c.scale(w / 240, w / 240); dials[i](c, t); c.restore() })),
  }
}
