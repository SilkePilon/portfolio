import * as THREE from 'three'
import { box2, canvasMap, newId, paint } from '@/engine/toon'
import { strap } from '@/engine/strap'
import type { Kit } from './kit'

type C = CanvasRenderingContext2D
type P3 = [number, number, number]
type Look = Parameters<typeof paint>[1]
const TAU = Math.PI * 2, quarter = Math.PI / 2

export const WATCHES = {
  iris: { band: '#a7b0f5', metal: '#e6e8ee' },
  lemongrass: { band: '#d9ee8e', metal: '#eedfc0' },
  obsidian: { band: '#34353d', metal: '#4a4b55' },
}
export type WatchKind = keyof typeof WATCHES

export const GLASS = '#0a0a0e'
const FRONT = 500, LIT = 400, R = 22.5

export function front(draw: (c: C) => void, scale = 3, lean = 0) {
  const paintAll = (d: (c: C) => void) => (c: C) => {
    c.fillStyle = GLASS; c.fillRect(0, 0, FRONT, FRONT)
    c.save(); c.translate(FRONT / 2, FRONT / 2); c.rotate(lean); shine(c, 2.42, 1.02, 227, 36, '#30313a'); shine(c, -0.72, 0.5, 227, 9, '#22232a'); c.restore()
    c.save(); c.beginPath(); c.arc(FRONT / 2, FRONT / 2, LIT / 2 + 2, 0, TAU); c.clip(); c.translate((FRONT - LIT) / 2, (FRONT - LIT) / 2); d(c); c.restore()
  }
  const m = canvasMap(FRONT, FRONT, paintAll(draw), scale)
  return { map: m.map, redraw: (d: (c: C) => void = draw, turn = lean) => { lean = turn; m.redraw(paintAll(d)) } }
}
function shine(c: C, at: number, wide: number, r: number, fat: number, color: string) {
  c.save(); c.rotate(-at); c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, -wide, wide)
  const ex = Math.cos(wide) * r, ey = Math.sin(wide) * r, k = (r - fat - ex * 0.25) / 0.75
  c.bezierCurveTo(k * 0.985, ey * 0.62, k * 0.985, -ey * 0.62, ex, -ey); c.closePath(); c.fill(); c.restore()
}

export function pixelWatch(k: Kit, to: THREE.Object3D, map: THREE.Texture, kind: WatchKind, o: { flat?: boolean } = {}) {
  const { band, metal } = WATCHES[kind], add = (geo: THREE.BufferGeometry, look: Look, at?: P3, turn?: P3, p: THREE.Object3D = to) => k.add(geo, look, at, turn, p)
  const lathe = (p: [number, number][]) => { const l = new THREE.LatheGeometry([...p].sort((a, b) => a[1] - b[1]).map(([r, z]) => new THREE.Vector2(r, z)), 120); l.rotateX(quarter); return l }
  const M: Look = { color: metal, paper: 1, shade: 0.24, side: THREE.DoubleSide, back: metal }

  const half = (y: number) => 10.9 + 4.1 * Math.pow(Math.max(0, Math.min(1, (33 - y) / 16.5)), 2.1), thick = (y: number) => 2.5 + 1.5 * Math.max(0, Math.min(1, (30 - y) / 13)), id = newId()
  for (const s of [1, -1]) {
    const pts: [number, number][] = o.flat ? [[13, -2.3], [24, -3.1], [46, -4.2], [90, -4.2], [210, -4.2]] : [[13, -2.3], [22, -2.9], [33, -6.2], [52, -14.5], [92, -36]]
    add(strap(pts.map(([y, z]) => [y * s, z]), half, thick), { color: band, shade: 0.2, id })
  }

  add(lathe([[22.4, 0.1], [22.78, -0.1], [22.85, -0.7], [22.7, -1.9], [22.1, -3.2], [21.2, -4.1], [20.3, -4.4]]), M)
  add(lathe([[20.4, -4.4], [18.6, -5.4], [14, -6.4], [7, -6.9], [0, -7]]), { color: '#15151a', shade: 0, side: THREE.DoubleSide, back: '#15151a' })
  const dome: [number, number][] = []
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * quarter, r = R * Math.pow(Math.sin(a), 0.62); dome.push([r, 5.3 * Math.pow(Math.max(0, 1 - Math.pow(r / R, 2.8)), 0.46)]) }
  const glass = lathe(dome), p = glass.attributes.position, uv = glass.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5)
  add(glass, { map, glow: 1, shade: 0, side: THREE.DoubleSide })

  const crown = new THREE.Group(); crown.position.set(0, 0, -1.5); to.add(crown)
  add(new THREE.CylinderGeometry(2.1, 2.1, 2, 28), { color: metal, paper: 1, shade: 0.4 }, [22.9, 0, 0], [0, 0, quarter], crown)
  const barrel = new THREE.LatheGeometry(([[0, 0], [2.5, 0], [3.1, 0.25], [3.4, 0.85], [3.4, 1.55], [3.1, 2.15], [2.55, 2.4], [0, 2.5]] as const).map(([r, x]) => new THREE.Vector2(r, x)), 56); barrel.rotateZ(-quarter)
  add(barrel, { color: metal, paper: 1, shade: 0.24 }, [23.1, 0, 0], [0, 0, 0], crown)
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; add(new THREE.BoxGeometry(1.7, 0.2, 0.2), { color: kind === 'obsidian' ? '#1c1c21' : '#8f919c', shade: 0, noInk: true }, [24.3, Math.sin(a) * 3.36, Math.cos(a) * 3.36], [-a, 0, 0], crown) }

  const bar = new THREE.ExtrudeGeometry(box2(8.8, 2.3, 1.1), { depth: 0.9, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelOffset: -0.16, bevelSegments: 3, curveSegments: 10 }), b = bar.attributes.position
  for (let i = 0; i < b.count; i++) { const a = 0.52 + b.getX(i) / 22.8, r = 22.05 + b.getZ(i), z = b.getY(i) - 1.75; b.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, z) }
  bar.computeVertexNormals(); add(bar, { ...M })
}
