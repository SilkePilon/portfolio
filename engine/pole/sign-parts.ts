import * as THREE from 'three'
import { solid, slab, sheet, rect, drum, type Num, type Ctx } from './kit'

export function bolt(r: number, turn: number, focus: Num) {
  const g = new THREE.Group()
  g.add(solid(new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.5), { focus, takes: 0, line: 0.7 }))
  g.add(solid(sheet(rect(r * 1.3, r * 0.32, 0.001)).rotateZ(turn).translate(0, 0, r * 0.52), { color: '#b9b9c0', flat: true, bare: true, focus, takes: 0 }))
  return g
}

export function sleeve(r: number, long: number, focus: Num) {
  const g = new THREE.Group()
  g.add(solid(drum(r, long, 0.01).rotateZ(Math.PI / 2), { focus, casts: true }))
  for (const s of [-1, 1]) g.add(solid(drum(r + 0.009, 0.026, 0.008).rotateZ(Math.PI / 2).translate((long / 2 - 0.006) * s, 0, 0), { focus }))
  return g
}

export function hanger(top: number, z: number, deep: number, focus: Num) {
  const g = new THREE.Group()
  g.add(sleeve(0.047, 0.115, focus))
  g.add(solid(new THREE.CylinderGeometry(0.0215, 0.0215, -top - 0.02, 24).translate(0, (top - 0.02) / 2, 0), { focus, casts: true }))
  g.add(solid(drum(0.032, 0.034, 0.008).translate(0, -0.058, 0), { focus }))
  g.add(solid(drum(0.032, 0.026, 0.008).translate(0, top + 0.026, 0), { focus }))
  g.add(solid(slab(rect(0.15, 0.056, 0.012), deep + 0.034, 6, 0.006).translate(0, top - 0.012, z - deep / 2 - 0.017), { focus, casts: true }))
  const b = bolt(0.0135, 0.5, focus); b.position.set(0, top - 0.012, z + deep / 2 + 0.017); g.add(b)
  return g
}

export function loop(w: number, h: number, r: number, focus: Num) {
  const x = w / 2 - r, y = h / 2 - x - r, at: THREE.Vector3[] = []
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; at.push(new THREE.Vector3(Math.cos(a) * x, y + Math.sin(a) * x, 0)) }
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; at.push(new THREE.Vector3(Math.cos(a) * x, -y + Math.sin(a) * x, 0)) }
  return solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at, true, 'centripetal'), 72, r, 12, true), { focus, casts: true, takes: 0 })
}

export type Letters = { font: string; size: number; weight: number; track: number; fill: string; shade: string; space?: number }
export const CAP = 0.71

export function word(c: Ctx, text: string, x: number, y: number, o: Letters, centred = false) {
  const big = 8, size = o.size * big
  c.save()
  c.font = `${o.weight} ${size}px ${o.font}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  ;(c as unknown as { letterSpacing: string }).letterSpacing = `${o.track * size}px`; c.fontKerning = 'normal'
  let ink = 0
  const parts = text.split(' ').map(t => { const m = c.measureText(t), l = -m.actualBoundingBoxLeft, at = ink - l; ink += m.actualBoundingBoxRight - l + (o.space ?? 0.3) * size; return { t, at } })
  ink -= (o.space ?? 0.3) * size
  ink /= big
  c.translate(centred ? x - ink / 2 : x, y + (CAP * o.size) / 2); c.scale(1 / big, 1 / big)
  const dx = (0.3 + o.size * 0.007) * big, dy = (0.4 + o.size * 0.011) * big
  c.fillStyle = o.shade; for (const p of parts) c.fillText(p.t, p.at + dx, dy)
  c.fillStyle = o.fill; for (const p of parts) c.fillText(p.t, p.at, 0)
  c.restore()
  return ink
}

export function lip(c: Ctx, face: Path2D, shade: string) {
  const k = c.getTransform().a, out = new Path2D(), far = 4000
  out.rect(-2000, -2000, 4000, 4000); out.addPath(face)
  c.save(); c.clip(face); c.globalAlpha = 0.55
  c.shadowColor = shade; c.shadowBlur = 1.8 * k; c.shadowOffsetX = (far + 0.4) * k; c.shadowOffsetY = 1.1 * k
  c.translate(-far, 0); c.fill(out, 'evenodd'); c.restore()
}
