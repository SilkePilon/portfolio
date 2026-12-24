'use client'
import { Scene, H, type Kit, type Piece } from './kit'
import { pi5 } from './devices'
import { box2, canvasMap, extrude, paint, pipe, rounded } from '@/engine/toon'
import type { Object3D } from 'three'

type Vec = [number, number, number]
type T = Kit['THREE']
const TAU = Math.PI * 2, flat = Math.PI / 2
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const mix = (a: number, b: number, x: number) => a + (b - a) * x

const ORANGE = '#ff6a1f', DARK = '#34343e', TAN = '#dcc79f', BROWN = '#7b5440', STEEL = '#d9dbe2', BRASS = '#e8b84c'

function parts({ THREE, add }: Kit, root: Object3D, o: { cut?: boolean } = {}) {
  const group = (y = 0) => { const g = new THREE.Group(); g.position.y = y; root.add(g); return g }
  const up = (shape: import('three').Shape, y0: number, h: number, look: Parameters<typeof paint>[1], to: Object3D, bevel = 0, curve = 12) => { const g = extrude(shape, h - bevel * 2, curve, bevel); g.rotateX(-flat); return add(g, look, [0, y0 + bevel, 0], [0, 0, 0], to) }
  const hollow = (w: number, r: number, wall: number) => { const s = box2(w, w, r); s.holes.push(new THREE.Path(box2(w - wall * 2, w - wall * 2, Math.max(1, r - wall)).getPoints(12).reverse())); return s }
  const box = (w: number, h: number, d: number, at: Vec, color: string, to: Object3D, r = 0.8, shade = 0.18) => { const g = extrude(box2(w, d, r), h, 6); g.rotateX(-flat); return add(g, { color, shade }, at, [0, 0, 0], to) }
  const rod = (r: number, h: number, at: Vec, color: string, to: Object3D, seg = 28, shade = 0.18) => add(new THREE.CylinderGeometry(r, r, h, seg), { color, shade }, [at[0], at[1] + h / 2, at[2]], [0, 0, 0], to)
  const X = (v: number) => v - 51, Z = (v: number) => 51 - v
  const window_ = (side: number, u: number, y: number, w: number, h: number, r: number, color: string, to: Object3D, out = 51.2) => { const g = new THREE.Group(); g.rotation.y = side * flat; to.add(g); add(new THREE.ShapeGeometry(box2(w, h, r), 10), { color, shade: 0 }, [u - 51, y, out], [0, 0, 0], g) }

  const base = group()
  const skirt = new THREE.Group(); base.add(skirt)
  up(hollow(90, 11, 3), 0, 4, { color: '#26262e', shade: 0.3 }, skirt)
  for (let i = 0; i < 6; i++) up(hollow(90 + i * 2 + 1, 11 + i, 2.6), 4 + i, 1, { color: '#2b2b34', shade: 0.3, id: 77 }, skirt)
  for (let s = 0; s < 4; s++) for (const u of [25.7, 38.35, 51, 63.65, 76.3]) { const g = new THREE.Group(); g.rotation.y = s * flat; skirt.add(g); add(new THREE.ShapeGeometry(box2(9.2, 7, 2.6), 10), { color: '#0e0e13', shade: 0 }, [u - 51, 6.6, 48.6], [flat / 2, 0, 0], g) }
  up(box2(88, 88, 10), 1, 1.4, { color: '#26262e', shade: 0.3 }, base)
  up(hollow(102, 16, 2.4), 10, 40, { color: DARK, shade: 0.3 }, base); up(hollow(96, 13, 2), 50, 5, { color: '#454552', shade: 0.3 }, base)
  const eye = new THREE.Group(); base.add(eye); add(new THREE.CircleGeometry(6.4, 30), { color: '#0e0e13', shade: 0 }, [-25, 32, 51.25], [0, 0, 0], eye); add(new THREE.CircleGeometry(2.4, 20), { color: BRASS, shade: 0 }, [-25, 32, 51.4], [0, 0, 0], eye)
  window_(0, 47, 21.5, 11.5, 8.4, 1.4, '#0e0e13', base); window_(0, 61, 21.5, 11.5, 8.4, 1.4, '#0e0e13', base)
  window_(3, 41, 17, 15, 4.6, 1.4, '#0e0e13', base); window_(3, 60, 20, 8, 9, 1.8, '#4a4a57', base)
  for (const x of [-37.4, 37.4]) for (const z of [-30, 30]) rod(5, 6, [x, -5.6, z], '#1b1b21', base, 24, 0.3)

  const board = group(), px = X(8.5) + 42.5, pz = Z(6.4) - 28
  const pi = new THREE.Group(); pi.position.set(px, 16.2, pz); board.add(pi); pi5({ THREE, add } as Kit, pi)
  box(85, 1.8, 56, [px, 35.6, pz], '#1fa35c', board, 3, 0.22)
  for (const x of [3.5, 61.5]) for (const z of [-24.5, 24.5]) { rod(2.9, 17.8, [px - 42.5 + x, 17.8, pz + z], BRASS, board, 6); rod(2.9, 5, [px - 42.5 + x, 11, pz + z], BRASS, board, 6); rod(1.6, 3, [px - 42.5 + x, 37.4, pz + z], BRASS, board, 12) }
  box(9, 9, 12, [px - 29, 24, pz + 22], '#24242c', board, 1, 0.3)
  box(9, 11, 21, [px + 45, 37.4, pz + 14], '#f4f4f6', board, 0.8)
  const rows = [9.4, 20.4, 31.9, 43.3].map(v => Z(62.4 - v)); for (const z of rows) box(44, 6, 6.6, [px - 12, 37.4, z], '#24242c', board, 0.8, 0.3)

  const drives = group(), label = canvasMap(70, 100, c => {
    c.fillStyle = '#26262f'; c.fillRect(0, 0, 70, 100); c.fillStyle = '#f2f2f4'; c.beginPath(); c.roundRect(7, 8, 56, 56, 4); c.fill(); c.fillStyle = '#7cc8ff'; c.beginPath(); c.roundRect(7, 8, 56, 14, [4, 4, 0, 0]); c.fill()
    c.fillStyle = '#17171a'; c.font = '800 25px "Overpass Variable"'; c.textAlign = 'center'; c.fillText('SSD', 35, 52)
  }, 10).map
  rows.forEach((z, i) => { box(69.85, 100.4, 7, [px - 7, 43, z], i % 2 ? '#30303b' : '#26262f', drives, 1, 0.3); add(new THREE.PlaneGeometry(68, 98.6), { map: label, shade: 0, id: 60 + i }, [px - 7, 93.2, z + 3.6], [0, 0, 0], drives) })

  const sleeve = group()
  if (o.cut) {
    const s = new THREE.Shape(), q = (p: import('three').Path, h: number, r: number) => { p.moveTo(-h, -26); p.lineTo(-h, h - r); p.absarc(-h + r, h - r, r, Math.PI, flat, true); p.lineTo(h - r, h); p.absarc(h - r, h - r, r, flat, 0, true); p.lineTo(h, -26) }
    q(s, 51, 16); const w = 48.6, r = 13.6; s.lineTo(w, -26); s.lineTo(w, w - r); s.absarc(w - r, w - r, r, 0, flat, false); s.lineTo(-w + r, w); s.absarc(-w + r, w - r, r, flat, Math.PI, false); s.lineTo(-w, -26); s.closePath()
    up(s, 50, 126, { color: ORANGE, shade: 0.17 }, sleeve)
  } else {
    up(hollow(102, 16, 2.4), 50, 126, { color: ORANGE, shade: 0.17 }, sleeve); up(hollow(97, 13.4, 0.5), 50.4, 125.2, { color: '#d94f0f', shade: 0.16 }, sleeve)
    for (const a of [0, 1, 2, 3]) { const x = Math.SQRT2 * 42 * Math.cos(a * flat + flat / 2), z = Math.SQRT2 * 42 * Math.sin(a * flat + flat / 2); rod(5, 24, [x, 151.95, z], ORANGE, sleeve, 24, 0.17); add(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 20), { color: BRASS, shade: 0 }, [x, 176.3, z], [0, 0, 0], sleeve) }
  }

  const fan = group(), rotor = new THREE.Group(); rotor.position.y = 166; fan.add(rotor)
  const frame = box2(80, 80, 3); const hole = new THREE.Path(); hole.absarc(0, 0, 38, 0, TAU, true); frame.holes.push(hole)
  up(frame, 154, 25, { color: TAN, shade: 0.18 }, fan, 0, 26)
  for (const a of [0, 1, 2, 3]) { const g = new THREE.Group(); g.rotation.y = a * flat; fan.add(g); const pad = rounded([[24, 40.6], [40.6, 40.6], [40.6, 24], [35, 24], [35, 29], [29, 35], [24, 35]], 1.4); up(pad, 176, 3.6, { color: BROWN, shade: 0.22 }, g); up(pad, 153.4, 3.6, { color: BROWN, shade: 0.22 }, g) }
  for (let i = 0; i < 7; i++) { const s = new THREE.Shape(); s.moveTo(9, -7); s.quadraticCurveTo(24, -18, 36, -12); s.quadraticCurveTo(38.4, 2, 34, 13); s.quadraticCurveTo(20, 6, 9, 9); s.closePath(); const g = extrude(s, 1.6, 10); g.rotateX(-flat); g.rotateX(0.3); g.rotateY(i * TAU / 7); add(g, { color: BROWN, shade: 0.2 }, [0, 0, 0], [0, 0, 0], rotor) }
  add(new THREE.CylinderGeometry(13, 13, 15, 40), { color: BROWN, shade: 0.2 }, [0, 0, 0], [0, 0, 0], rotor)
  rod(12, 3, [0, 176, 0], TAN, fan, 40)
  for (let i = 0; i < 4; i++) { const pts: Vec[] = []; for (let k = 0; k <= 8; k++) { const r = 10 + k * 3.6, a = i * flat + 0.3 + k * 0.1; pts.push([Math.cos(a) * r, 177.4, Math.sin(a) * r]) } add(pipe(pts, 1.5, 3, 8), { color: TAN, shade: 0.12 }, [0, 0, 0], [0, 0, 0], fan) }

  const cap = group(), rim = box2(102, 102, 16), eyelet = new THREE.Path(); eyelet.absarc(0, 0, 38.5, 0, TAU, true); rim.holes.push(eyelet)
  up(rim, 176, 10, { color: DARK, shade: 0.3 }, cap, 2.6, 30)
  const mesh = new THREE.Shape(); mesh.absarc(0, 0, 39, 0, TAU, false)
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1) / 2) * 9.6, y = j * 9.6 * 0.866; if (Math.hypot(x, y) > 33.6) continue; const h = new THREE.Path(); for (let k = 0; k <= 6; k++) { const a = flat - k * TAU / 6, X = x + Math.cos(a) * 4.62, Y = y + Math.sin(a) * 4.62; if (k) h.lineTo(X, Y); else h.moveTo(X, Y) } mesh.holes.push(h) }
  up(mesh, 183.6, 1.2, { color: '#43434f', shade: 0.3 }, cap, 0, 30)
  const corners: Vec[] = [[-42, 0, -42], [42, 0, -42], [42, 0, 42], [-42, 0, 42]]
  for (const [x, , z] of corners) { const g = new THREE.CircleGeometry(3.9, 6); g.rotateX(-flat); add(g, { color: '#0e0e13', shade: 0 }, [x, 186.2, z], [0, 0, 0], cap) }

  const screws = group(); for (const [x, , z] of corners) { rod(2.9, 3.4, [x, 183, z], STEEL, screws, 24); rod(1.6, 10, [x, 173, z], '#bfc2cc', screws, 16); const g = new THREE.CircleGeometry(1.6, 6); g.rotateX(-flat); add(g, { color: '#5a5a66', shade: 0 }, [x, 186.6, z], [0, 0, 0], screws) }
  return { base, board, drives, sleeve, fan, rotor, cap, screws }
}

export const pieces: Piece[] = [
  {
    id: 'apart', w: 1180, loop: 6, poster: 2.6, alt: 'Chimney 80 coming apart: base, Raspberry Pi 5 with its SATA board, four SSDs, orange sleeve, fan, cap and the only four screws',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#ffd9c2' }}>
      <Scene w={1180} t={t} build={kit => {
        const { scene, THREE } = kit, lean = new THREE.Group(), nod = new THREE.Group(), spin = new THREE.Group(); scene.add(lean); lean.add(nod); nod.add(spin)
        const m = parts(kit, spin)
        return t => {
          const o = ease((t - 0.3) / 1.6) - ease((t - 4) / 1.6), w = t / 6 * TAU
          m.board.position.y = o * 44; m.drives.position.y = o * 76; m.sleeve.position.y = o * 158; m.fan.position.y = o * 196; m.cap.position.y = o * 222; m.screws.position.y = o * 244; m.rotor.rotation.y = -w * 2
          lean.rotation.z = mix(-0.42, -1.2, o); nod.rotation.x = mix(0.42, 0.5, o); lean.position.set(-34 * o, 6 - 44 * o, 0); spin.rotation.y = -0.62 + Math.sin(w) * 0.18
          const s = mix(2.6, 2.4, o); spin.scale.setScalar(s); spin.position.y = -(93 + o * 122) * s
        }
      }} />
    </div>,
  },
  {
    id: 'air', w: 560, loop: 5, poster: 1.5, alt: 'The case cut open: cool air goes in under the case, rises past the drives and the fan blows it out of the top like smoke from a chimney',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#17171a' }}>
      <Scene w={560} t={t} build={kit => {
        const { scene, THREE, add } = kit, g = new THREE.Group(); scene.add(g); const m = parts(kit, g, { cut: true })
        g.scale.setScalar(1.92); g.rotation.set(0.2, -0.36, 0); g.position.set(-14, -262, 0)
        const ball = new THREE.SphereGeometry(1, 56, 40), rnd = (n: number) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s) }
        const curve = (p: Vec[]) => new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(...v)), false, 'catmullrom', 0.5)
        const LANES: [number, number][] = [[-39, 43], [-7, 43], [25, 43], [37, 30], [41, 8]]
        const cool = Array.from({ length: 30 }, (_, k) => { const i = k % 5, [x, z] = LANES[i], s = x < 0 ? -1 : 1, near = i === 1 || i === 2
          const before: Vec[] = near ? [[x + s * 80, 4, 210], [x + s * 26, 2, 104], [x, 6, 58]] : [[s * 210, 5, 60 - i * 14], [s * 104, 3, 34 - i * 5], [s * 56, 6, 22 - i * 3]]
          return { shift: (Math.floor(k / 5) + (i * 0.37) % 1) / 6, size: 4.4 + (i * 5 % 3) * 0.5, m: add(ball, { color: '#7cc8ff', shade: 0.14 }, [0, 0, 0], [0, 0, 0], g), path: curve([...before, [x, 20, z - 8], [x, 60, z], [x, 104, z], [x * 0.94, 140, z - 2], [x * 0.7, 162, 22]]) } })
        const M = 22, smoke = Array.from({ length: M }, (_, k) => { const a = rnd(k + 40) * TAU, q = 10 + rnd(k + 60) * 20; return { shift: k / M, big: 22 + rnd(k + 80) * 17, m: add(ball, { color: '#ffffff', shade: 0.11 }, [0, 0, 0], [0, 0, 0], g), path: curve([[Math.cos(a) * q, 178, Math.sin(a) * q], [Math.cos(a) * q * 1.1, 204, Math.sin(a) * q], [Math.cos(a) * q * 1.7 + 8, 250, Math.sin(a) * q], [Math.cos(a) * q * 2.3 + 34, 310, Math.sin(a) * q], [Math.cos(a) * q * 2.6 + 74, 400, 0]]) } })
        return t => {
          for (const p of cool) { const f = (t / 5 + p.shift) % 1; p.m.position.copy(p.path.getPointAt(f)); p.m.scale.setScalar(Math.max(0.01, p.size * ease(f / 0.06) * (1 - ease((f - 0.95) / 0.05)))) }
          for (const p of smoke) { const f = (t / 5 + p.shift) % 1; p.m.position.copy(p.path.getPointAt(f)); p.m.scale.setScalar(Math.max(0.01, mix(4, p.big, 1 - (1 - clamp(f / 0.5)) ** 2))) }
          m.rotor.rotation.y = -t / 5 * TAU * 4 / 7 * 7
        }
      }} />
    </div>,
  },
  {
    id: 'print', w: 900, alt: 'The orange sleeve on the print bed, half done: the nozzle lays the next layer',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#f1f1f4' }}>
      <Scene w={900} build={({ scene, THREE, add }) => {
        const g = new THREE.Group(); scene.add(g); g.rotation.set(0.46, -0.66, 0); g.scale.setScalar(4.3); g.position.set(-60, -318, 0)
        const up = (s: import('three').Shape, y: number, h: number, color: string, bevel = 0, shade = 0.17, glow = 0) => { const e = extrude(s, h - bevel * 2, 12, bevel); e.rotateX(-flat); return add(e, { color, shade, glow }, [0, y + bevel, 0], [0, 0, 0], g) }
        const ring = (w: number, r: number, wall: number) => { const s = box2(w, w, r); s.holes.push(new THREE.Path(box2(w - wall * 2, w - wall * 2, r - wall).getPoints(12).reverse())); return s }
        up(box2(256, 256, 8), -6, 6, '#2b2b34', 0, 0.3)
        for (let i = -4; i <= 4; i++) for (const q of [0, 1]) { const b = new THREE.PlaneGeometry(q ? 0.7 : 250, q ? 250 : 0.7); b.rotateX(-flat); add(b, { color: '#4b4b58', shade: 0, noInk: true }, [q ? i * 28 : 0, 0.15, q ? 0 : i * 28], [0, 0, 0], g) }
        const N = 21, h = 4.4; for (let i = 0; i < N; i++) up(ring(102, 16, 3.4), i * h, h, ORANGE, 1.3)
        const top = N * h, k = 49.3, r = 14.4, pts: Vec[] = [[-k, top + 1.6, -k + r], [-k, top + 1.6, k], [30, top + 1.6, k]]
        add(pipe(pts, 2, r, 14), { color: '#ffb52e', shade: 0.1 }, [0, 0, 0], [0, 0, 0], g)
        const n = new THREE.Group(); n.position.set(30, top + 2.6, k); n.scale.setScalar(1.25); g.add(n)
        add(new THREE.CylinderGeometry(8.4, 1.9, 11, 40), { color: BRASS, shade: 0.22 }, [0, 5.5, 0], [0, 0, 0], n); add(new THREE.CylinderGeometry(9.6, 9.6, 6, 6), { color: BRASS, shade: 0.22 }, [0, 14, 0], [0, 0.3, 0], n)
        const slab = (w: number, h: number, d: number, y: number, color: string, r = 2, shade = 0.18) => { const e = extrude(box2(w, d, r), h, 10); e.rotateX(-flat); return add(e, { color, shade }, [0, y, 0], [0, 0, 0], n) }
        slab(24, 11, 20, 17, STEEL); slab(5, 5, 5, 28, '#bfc2cc', 1); slab(34, 60, 30, 33, '#ffffff', 6)
        const o = new THREE.CylinderGeometry(11.5, 11.5, 2, 40); o.rotateX(flat); add(o, { color: '#34343e', shade: 0.2 }, [0, 49, 15.2], [0, 0, 0], n); for (let i = 0; i < 5; i++) add(new THREE.ShapeGeometry(rounded([[-1.8, 2.5], [2.6, 2.5], [4.4, 9.6], [-3, 9.6]], 1)), { color: '#ffffff', shade: 0 }, [0, 49, 16.5], [0, 0, i * TAU / 5], n)
      }} />
    </div>,
  },
  { id: 'drawing', w: 940, alt: 'Drawing of Chimney 80, half cut open, with its real measurements: 102 by 102 by 186 millimetres', View: Drawing },
]

function Drawing() {
  const K = 2.92, x0 = 176, y0 = 586, ink = '#17171a', soft = '#ffd9c2', X = (v: number) => x0 + v * K, Y = (v: number) => y0 - v * K
  const R = ({ x, y, w, h, r = 0, f = '#fff', s = 4 }: { x: number; y: number; w: number; h: number; r?: number; f?: string; s?: number }) => <rect x={X(x)} y={Y(y + h)} width={w * K} height={h * K} rx={r * K} fill={f} stroke={ink} strokeWidth={s} />
  const honey: string[] = [], cx = 690, cy = 248
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1) / 2) * 9.6, y = j * 9.6 * 0.866; if (Math.hypot(x, y) > 41) continue; honey.push('M' + Array.from({ length: 6 }, (_, q) => { const a = flat + q * TAU / 6; return `${(cx + (x + Math.cos(a) * 4.1) * K).toFixed(1)} ${(cy + (y + Math.sin(a) * 4.1) * K).toFixed(1)}` }).join('L') + 'Z') }
  const half = 51 * K, line = { stroke: ink, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' }
  const cutWall = `M${X(96)} ${Y(0)}V${Y(4)}L${X(102)} ${Y(10)}V${Y(181)}Q${X(102)} ${Y(186)} ${X(97)} ${Y(186)}H${X(90)}V${Y(182)}H${X(98.6)}V${Y(12)}L${X(92)} ${Y(5)}V${Y(0)}Z`
  return <div style={{ position: 'absolute', inset: 0, background: '#ff7a1a' }}>
    <svg width={940} height={H} style={{ position: 'absolute' }}>
      <defs>
        <clipPath id="ch-l"><rect x={0} y={0} width={X(51)} height={H} /></clipPath><clipPath id="ch-r"><rect x={X(51)} y={0} width={400} height={H} /></clipPath>
        <clipPath id="ch-g"><circle cx={cx} cy={cy} r={37 * K} /></clipPath>
        <pattern id="ch-h" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" fill="#fff" /><rect width="5" height="11" fill={ink} /></pattern>
      </defs>
      {[14, 88].map(x => <rect key={x} x={X(x) - 5 * K} y={Y(0.8)} width={10 * K} height={6 * K} rx={4} fill={ink} />)}
      <g clipPath="url(#ch-l)">
        <R x={0} y={48} w={110} h={130} />
        <path d={`M${X(6)} ${Y(0)}V${Y(4)}L${X(0)} ${Y(10)}V${Y(50)}H${X(110)}V${Y(0)}Z`} fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M${X(0)} ${Y(176)}V${Y(181)}Q${X(0)} ${Y(186)} ${X(5)} ${Y(186)}H${X(110)}V${Y(176)}Z`} fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        <circle cx={X(26)} cy={Y(32)} r={6 * K} fill="#fff" /><circle cx={X(26)} cy={Y(32)} r={2.2 * K} fill={ink} />
        {[25.7, 38.35].map(u => <rect key={u} x={X(u) - 4.6 * K} y={Y(8.6)} width={9.2 * K} height={6 * K} rx={8} fill="#fff" />)}
      </g>
      <g clipPath="url(#ch-r)">
        <path d={`M${X(40)} ${Y(1)}H${X(94)}V${Y(5)}L${X(100)} ${Y(12)}V${Y(184)}H${X(40)}Z`} fill={soft} />
        <R x={8.5} y={16} w={85} h={2.4} f="#00a862" s={3} /><R x={8.5} y={35.6} w={85} h={2.4} f="#00a862" s={3} />
        <R x={70} y={18.6} w={4} h={17} f="#ffcf0a" s={3} /><R x={77} y={18.6} w={17.5} h={13.6} f="#fff" s={3} /><R x={30} y={18.6} w={32} h={9} f="#d9dbe2" s={3} />
        <R x={9.2} y={43} w={69.85} h={100.4} r={1.4} f={ink} /><rect x={X(30)} y={Y(137)} width={43 * K} height={57 * K} fill="#fff" /><text transform={`translate(${X(66)} ${Y(108.5)}) rotate(-90)`} textAnchor="middle" fill={ink} style={{ font: '800 50px "Overpass Variable"' }}>SSD</text>
        <R x={11} y={154} w={80} h={25} f="#e9d7b2" /><path d={`M${X(51)} ${Y(172)}H${X(63)}V${Y(160)}H${X(51)}`} fill="#7b5440" stroke={ink} strokeWidth={4} /><path d={`M${X(63)} ${Y(170)}L${X(86)} ${Y(163)}V${Y(160)}L${X(63)} ${Y(163)}Z`} fill="#7b5440" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        {[55.8, 65.4, 75, 84.6].map(x => <rect key={x} x={X(x) - 2.6 * K} y={Y(186)} width={5.2 * K} height={3.6 * K} fill={ink} />)}
        <path d={cutWall} fill="url(#ch-h)" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M${X(51)} ${Y(186)}H${X(97)}`} stroke={ink} strokeWidth={4} /><path d={`M${X(98.6)} ${Y(50)}H${X(102)}M${X(98.6)} ${Y(176)}H${X(102)}`} stroke={ink} strokeWidth={6} />
      </g>
      <path d={`M${X(51)} 24V${H - 8}`} stroke={ink} strokeWidth={4} strokeDasharray="26 9 5 9" />

      <rect x={cx - half} y={cy - half} width={half * 2} height={half * 2} rx={16 * K} fill="#fff" stroke={ink} strokeWidth={4} />
      <circle cx={cx} cy={cy} r={38.5 * K} fill="#fff" stroke={ink} strokeWidth={4} /><path d={honey.join('')} fill={ink} clipPath="url(#ch-g)" />
      {[-42, 42].flatMap(x => [-42, 42].map(y => <g key={x + '.' + y}><circle cx={cx + x * K} cy={cy + y * K} r={11} fill="#ff7a1a" stroke={ink} strokeWidth={4} /><circle cx={cx + x * K} cy={cy + y * K} r={3.6} fill={ink} /></g>))}

      <path d={`M116 ${Y(0)}V${Y(186)}M100 ${Y(0)}H132M100 ${Y(186)}H132`} {...line} strokeWidth={5} />
      <path d={`M${cx - half} 452H${cx + half}M${cx - half} 436V468M${cx + half} 436V468`} {...line} strokeWidth={5} />
      <g fill={ink} style={{ font: '800 64px "Overpass Variable"', letterSpacing: -1 }}><text transform={`translate(84 ${(Y(0) + Y(186)) / 2}) rotate(-90)`} textAnchor="middle">186 mm</text><text x={cx} y={526} textAnchor="middle">102 mm</text></g>
    </svg>
  </div>
}
