import type { Ctx } from './kit'

type V = [number, number]
export const INK = '#2b2b30'
const GROUND = 42.5, LEG = 9, ARM = 7.8, CHEST = 14, GAP = 2.1
const THIGH = 20.5, SHIN = 21.5, BACK = 29, UPPER = 14.5, FORE = 12.5

export type Pose = { hip: V; lean: number; near: [number, number, number]; far: [number, number, number]; nearArm: V; farArm: V; nod: number; swing: number }

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k]
const unit = (a: V, b: V): V => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
const down = (a: number): V => [-Math.sin(a), Math.cos(a)]

export function bar(pts: V[], w: number | number[], level = 0) {
  const n = pts.length, L: V[] = [], R: V[] = []
  const wide = (i: number) => (Array.isArray(w) ? w[i] : w) / 2
  pts.forEach((p, i) => {
    const a = i ? unit(pts[i - 1], p) : unit(p, pts[1]), b = i < n - 1 ? unit(p, pts[i + 1]) : a
    const na: V = [-a[1], a[0]], nb: V = [-b[1], b[0]], k = wide(i) / (1 + na[0] * nb[0] + na[1] * nb[1]), m: V = [(na[0] + nb[0]) * k, (na[1] + nb[1]) * k]
    let l = add(p, m), r = add(p, m, -1)
    const turn = a[0] * b[1] - a[1] * b[0], flat = na[0] * nb[0] + na[1] * nb[1] < 0.1
    if (flat) { const f = (v: V, sg: number) => add(p, v, wide(i) * sg); if (turn < 0) { L.push(f(na, 1), f(nb, 1)); R.push(r) } else { L.push(l); R.push(f(na, -1), f(nb, -1)) } return }
    if (level && i === n - 1) { l = add(l, a, ((p[1] - l[1]) / a[1]) * level); r = add(r, a, ((p[1] - r[1]) / a[1]) * level) }
    L.push(l); R.push(r)
  })
  const q = new Path2D()
  ;[...L, ...R.reverse()].forEach((p, i) => (i ? q.lineTo(...p) : q.moveTo(...p)))
  q.closePath()
  return q
}

function bend(a: V, b: V, la: number, lb: number, side: number): V {
  const d = Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), (la + lb) * 0.9995), u = unit(a, b)
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)) * side
  return [a[0] + u[0] * x - u[1] * h, a[1] + u[1] * x + u[0] * h]
}

export const CASE = { w: 25, h: 18, r: 3.2, drop: 6.4 }
export function casePaths() {
  const { w, h, r, drop } = CASE, body = new Path2D(), handle = new Path2D(), cutout = new Path2D()
  body.roundRect(-w / 2, drop, w, h, r)
  handle.roundRect(-6.6, -1.7, 13.2, drop + 4, 2.6)
  cutout.roundRect(-3.4, 1.5, 6.8, drop - 1.5 + 0.1, [0.6, 0.6, 0, 0])
  return { body, handle, cutout }
}

export function drawCase(c: Ctx, ink: string, paint: string) {
  const { w, drop } = CASE, p = casePaths()
  c.fillStyle = ink; c.fill(p.handle); c.fill(p.body)
  c.fillStyle = paint; c.fill(p.cutout)
  c.fillRect(-w / 2 - 1, drop + 6.4, w + 2, 1.5)
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 7.4 - 2, drop + 4.6, 4, 5.4, 0.7); c.fill() }
}

export type Paint = { ink: string; paint: string; deep: string }

export function walker(c: Ctx, p: Pose, k: Paint, o: { gap: number; empty?: boolean }) {
  const lean: V = [-Math.sin(p.lean), -Math.cos(p.lean)]
  const side: V = [lean[1], -lean[0]]
  const foot1: V = [p.near[0], p.near[1]], foot2: V = [p.far[0], p.far[1]]
  const chest = add(p.hip, lean, BACK), knee1 = bend(p.hip, foot1, THIGH, SHIN, 1), knee2 = bend(p.hip, foot2, THIGH, SHIN, 1)
  const reach = (from: V, a: V): V[] => { const e = add(from, down(a[0]), UPPER); return [from, e, add(e, down(a[1]), FORE)] }
  const shoulder = (a: V, s: number, low = 0): V => { const d = down(a[0]); return add(add(add(chest, side, (CHEST / 2 - low) * s), lean, -low), [d[1] * s, -d[0] * s], ARM / 2) }
  const a1 = reach(shoulder(p.nearArm, -1), p.nearArm), a2 = reach(shoulder(p.farArm, 1, 1.4), p.farArm), hand = a1[2]
  const head = add(add(chest, lean, GAP + 9.6), side, 1.2 + p.nod)

  const skull = new Path2D(); skull.arc(head[0], head[1], 8.4, 0, 7)
  const body = bar([chest, p.hip, knee1, foot1], [CHEST, 10.4, LEG, LEG], p.near[2]), farLeg = bar([p.hip, knee2, foot2], LEG, p.far[2])
  const farArm = bar(a2, ARM), nearArm = bar(a1, ARM)
  const caseAt = new DOMMatrix().translate(hand[0], hand[1]).rotate((p.swing * 180) / Math.PI), parts = casePaths()
  const held = new Path2D(); if (!o.empty) { held.addPath(parts.body, caseAt); held.addPath(parts.handle, caseAt) }

  c.lineJoin = 'miter'; c.miterLimit = 2.1
  c.strokeStyle = c.fillStyle = k.paint; c.lineWidth = o.gap * 2
  const below = bar([add(chest, lean, -4), p.hip, knee1, foot1], [CHEST, 10.4, LEG, LEG], p.near[2])
  const late = (a: V[]) => bar([add(a[0], unit(a[0], a[1]), o.gap + 0.4), a[1], a[2]], ARM)
  for (const q of [skull, below, farLeg, late(a2), late(a1), held]) { c.stroke(q); c.fill(q) }
  c.lineJoin = 'round'; c.stroke(nearArm); c.stroke(farArm); c.stroke(body); c.lineJoin = 'miter'
  const part = (a: V, b: V): V => [a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4]
  for (const vs of [[...a1, p.hip], [p.hip, knee1, part(knee1, foot1), part(knee2, foot2), knee2]]) { c.beginPath(); for (const v of vs) c.lineTo(...v); c.fill() }
  for (const s of [-1, 1]) {
    const k = add(chest, side, (CHEST / 2) * s), d = unit(head, k), n: V = [d[1] * s, -d[0] * s], out = n[0] * side[0] * s + n[1] * side[1] * s > 0 ? 1 : -1
    c.beginPath(); c.moveTo(...head); c.lineTo(...add(head, n, (8.4 + o.gap) * out)); c.lineTo(...add(k, n, o.gap * out)); c.lineTo(...k); c.fill()
  }
  for (const f of [foot1, foot2]) { const w = 15 * (1 - ramp(0, 8, f[0] - FRONT)); if (w > 0.1) { c.fillRect(f[0] - w - 3, f[1] - 15, w, 27); c.fillRect(f[0] - 6, f[1] + 3, w * 1.25, 9) } }

  const lay = (qs: Path2D[], gap = GAP) => {
    c.strokeStyle = k.paint; c.lineWidth = gap * 2; const open = gap > 0.6 ? 1 : 0; if (open) for (const q of qs) c.stroke(q)
    c.save(); c.translate(0.75 * open, open); c.fillStyle = k.deep; for (const q of qs) c.fill(q); c.restore()
    c.fillStyle = k.ink; for (const q of qs) c.fill(q)
  }
  lay([farArm]); lay([farLeg]); lay([body, nearArm], GAP * ramp(5, 20, Math.abs(foot1[0] - foot2[0]))); lay([skull])
  if (!o.empty) {
    lay([held])
    c.save(); c.translate(hand[0], hand[1]); c.rotate(p.swing); drawCase(c, k.ink, k.paint); c.restore()
  }
  return hand
}

export const PITCH = 18
const FRONT = -17.2, REAR = 16, HEEL = 41.4
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const between = (a: number, b: number, t: number) => a + (b - a) * t

function foot(t: number): [number, number, number] {
  if (t < 0.5) { const u = t * 2, off = ramp(0.72, 1, u); return [between(FRONT, REAR, u), between(GROUND, HEEL, off), 1 - off] }
  const u = t * 2 - 1, x = ramp(0, 1, u) * 0.6 + u * 0.4
  return [between(REAR, FRONT, x), between(HEEL, GROUND, u) - 8 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.25), ramp(0.78, 1, u)]
}

export function stride(t: number): Pose {
  t -= Math.floor(t)
  const w = Math.cos(Math.PI * 2 * t), fore = (1 + w) / 2, up = (1 - Math.cos(Math.PI * 4 * t)) / 2
  return {
    hip: [-4, 9 - 3 * up], lean: 0.24 - 0.05 * up, near: foot(t), far: foot((t + 0.5) % 1),
    nearArm: [between(-0.72, -1.2, fore), between(-0.3, -0.55, fore)], farArm: [between(0.05, 0.6, fore), between(1.5, 2, fore)], nod: 0.5 * up, swing: -0.2 * w,
  }
}
