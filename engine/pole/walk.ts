type V = [number, number]
const THIGH = 20.5, SHIN = 21.5, BACK = 28, UPPER = 14.5, FORE = 13, LEG = 9, ARM = 7.6, CHEST = 14
const STAND = 0.6, FRONT = -16.5, REAR = 16.5
const TAU = Math.PI * 2

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k]
const unit = (a: V, b: V): V => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l] }
const down = (a: number): V => [-Math.sin(a), Math.cos(a)]
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const wrap = (t: number) => t - Math.floor(t)

function bar(pts: V[], w: number[], level = 0): V[] {
  const n = pts.length, L: V[] = [], R: V[] = []
  pts.forEach((p, i) => {
    const a = i ? unit(pts[i - 1], p) : unit(p, pts[1]), b = i < n - 1 ? unit(p, pts[i + 1]) : a
    const na: V = [-a[1], a[0]], nb: V = [-b[1], b[0]], k = w[i] / 2 / (1 + na[0] * nb[0] + na[1] * nb[1]), m: V = [(na[0] + nb[0]) * k, (na[1] + nb[1]) * k]
    let l = add(p, m), r = add(p, m, -1)
    if (level && i === n - 1) { l = add(l, a, ((p[1] - l[1]) / a[1]) * level); r = add(r, a, ((p[1] - r[1]) / a[1]) * level) }
    L.push(l); R.push(r)
  })
  return [...L, ...R.reverse()]
}

function knee(a: V, b: V): V {
  const d = Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), (THIGH + SHIN) * 0.9995), u = unit(a, b)
  const x = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = Math.sqrt(Math.max(0, THIGH * THIGH - x * x))
  return [a[0] + u[0] * x - u[1] * h, a[1] + u[1] * x + u[0] * h]
}

function foot(t: number): [V, number] {
  if (t < STAND) { const u = t / STAND, heel = ramp(0.66, 1, u); return [[FRONT + (REAR - FRONT) * u, -4.2 * heel], 1 - heel] }
  const u = (t - STAND) / (1 - STAND), run = ((REAR - FRONT) / STAND) * (1 - STAND), u2 = u * u, u3 = u2 * u
  const x = (2 * u3 - 3 * u2 + 1) * REAR + (u3 - 2 * u2 + u) * run + (3 * u2 - 2 * u3) * FRONT + (u3 - u2) * run
  return [[x, -4.2 * (1 - ramp(0, 1, u)) - 5 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.3)], ramp(0.7, 1, u)]
}

export function pose(t: number) {
  const two = Math.cos(TAU * 2 * (t - 0.065)), one = Math.cos(TAU * t)
  const hip: V = [0.4 * one, -40 + 1.5 * two], lean = 0.13 + 0.02 * two
  const up: V = [-Math.sin(lean), -Math.cos(lean)], side: V = [up[1], -up[0]], chest = add(hip, up, BACK)
  const [f1, l1] = foot(wrap(t)), [f2, l2] = foot(wrap(t + 0.5))
  const arm = (p: number, s: number): V[] => {
    const a = -0.05 - 0.58 * Math.cos(TAU * p), e = a + 0.38 - 0.28 * Math.cos(TAU * (p - 0.06))
    const from = add(add(chest, side, s), up, -3.4), mid = add(from, down(a), UPPER); return [from, mid, add(mid, down(e), FORE)]
  }
  return {
    farArm: bar(arm(t + 0.5, 0.8 + 2.6 * one), [ARM, ARM, ARM]), farLeg: bar([hip, knee(hip, f2), f2], [LEG, LEG, LEG], l2),
    body: bar([chest, hip, knee(hip, f1), f1], [CHEST, 10.4, LEG, LEG], l1), nearArm: bar(arm(t, -0.8 - 2.6 * one), [ARM, ARM, ARM]),
    shoulder: [add(chest, side, 7), add(chest, side, -7), add(add(chest, side, -6.8), up, -4.2), add(add(chest, side, 6.7), up, -4.2)] as V[],
    head: add(add(chest, up, 11.6), side, 1.4 + 0.5 * two),
  }
}

const n = (v: number) => String(Math.round(v))
export function strip(count: number, step: number, floor: number) {
  return Array.from({ length: count }, (_, i) => {
    const p = pose(i / count), ox = (i + 0.5) * step, at = (v: V): V => [Math.round((v[0] + ox) * 10), Math.round((v[1] + floor) * 10)]
    const shape = (vs: V[]) => { const q = vs.map(at); return `M${q[0]}l${q.slice(1).map((v, j) => `${n(v[0] - q[j][0])} ${n(v[1] - q[j][1])}`).join(' ')}z` }
    return { shapes: [shape(p.farArm), shape(p.farLeg), shape(p.body), shape(p.nearArm)], shoulder: shape(p.shoulder), head: at(p.head) }
  })
}
