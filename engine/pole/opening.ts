import type { Id } from './pole'

export type Rect = { x: number; y: number; w: number; h: number }
export type Framed = 'signal' | 'me' | 'contact'
export type Who = Framed | 'extra'
export type Frame = Rect & { id: Who; on: number }
export type Kind = 'arrow' | 'cross' | 'grab' | 'text'
export type Hand = { id: Who; name: string; x: number; y: number; vx: number; vy: number; size: number; kind: Kind; on: number }

export type Shot = {
  t: number
  lines: number
  turn: number
  tilt: number
  home: number
  scale: number
  frames: Frame[]
  gates: [Rect[], Rect[], Rect[]]
  hands: Hand[]
  full: Record<Id | 'rest', number>
  pop: Record<Id, number>
  flash: Record<Id, number>
  pull: number
  page: number
  done: boolean
}

export type Layout = { w: number; h: number; narrow: boolean; pole: number; boxes: Record<Id, Rect> }

export const BEATS = {
  lines: [0, 0.4],
  turn: [0, 3.7], from: -3.42,
  signal: { in: 0.08, press: 0.92, drag: 1.1, drop: 1.84, away: 1.94, gone: 2.7 },
  lamp: [1.98, 2.88], behind: -0.62,
  me: { in: 0.38, press: 1.22, drag: 1.4, drop: 2.14, away: 2.24, gone: 3.0 },
  contact: { in: 0.56, press: 1.4, drag: 1.58, drop: 2.32, grab: 2.54, pull: [2.58, 3.04], away: 3.12, gone: 3.84 },
  full: { signal: 3.2, work: 3.08, resend: 3.12, contact: 3.14, ask: 3.16, me: 3.2, rest: 3.24 },
  hit: { work: 3.08, resend: 3.12, contact: 3.14, ask: 3.16, me: 3.2, signal: 3.22 }, press: 0.17,
  frames: [3.28, 3.44],
  swing: [3.7, 5.1], page: [4.14, 5.04], end: 5.15,
} as const

const NAMES: Record<Framed, string> = { signal: 'TypeScript', me: 'Rust', contact: 'plastic' }
const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
const out = (x: number) => 1 - Math.pow(1 - x, 3)
export const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const slow = (x: number) => 1 - Math.pow(1 - x, 2.4)
export const thrown = (x: number) => 1 - Math.pow(1 - x, 3.4), shot = (x: number) => x * x * x
const swung = (x: number) => { const e = x * x * (3 - 2 * x); return 1 - Math.pow(1 - e, 1.9) }
const LARGE = 5, OPEN = 1e5
const grown = (t: number) => mix(0.55, 1, (1 - Math.exp(-0.5 * Math.min(t, BEATS.swing[0]))) / (1 - Math.exp(-0.5 * BEATS.swing[0])))
const popped = (t: number, at: number) => { const x = t - at; return x < 0 ? 1 - 0.15 * shot(clamp(1 + x / BEATS.press)) : 1 - 0.15 * Math.cos((x / 0.33) * Math.PI * 2) * Math.exp(-2 * x - 12 * x * x) }
const swept = (t: number) => { const x = t - BEATS.contact.pull[0]; return x <= 0 ? 0 : 1 - Math.exp(-4.24 * x) * Math.cos(4 * x) }

const furthest = (t: number) => swept(Math.min(t, BEATS.contact.pull[0] + 0.582))

export type Point = [number, number]

export function plan(l: Layout): Record<Framed, { rect: Rect; from: Point; to: Point; enter: Point; leave: Point; sweep: number }> {
  const grow = (r: Rect, x: number, top: number, bottom: number): Rect => ({ x: r.x - x, y: r.y - top, w: r.w + x * 2, h: r.h + top + bottom })
  const k = l.narrow ? 0.6 : 1, B = BEATS, at = (id: Id, t: number): Rect => { const r = l.boxes[id], g = grown(t); return { x: l.pole + (r.x - l.pole) * g, y: l.h / 2 + (r.y - l.h / 2) * g, w: r.w * g, h: r.h * g } }
  const g = at('signal', B.lamp[1]), m = grow(at('me', B.me.drop), 34 * k, 40 * k, 6 * k), c = at('contact', B.contact.drop), r = at('resend', B.contact.drop), end = at('contact', B.contact.pull[1])
  const s: Rect = { x: g.x - g.w * 0.155, y: g.y - 36 * k, w: g.w * 0.84, h: g.h + 70 * k }
  const o: Rect = { x: c.x - c.w * 0.17, y: c.y - 34 * k, w: c.w * 0.66, h: r.y + r.h + 12 * k - c.y + 34 * k }
  return {
    signal: { rect: s, from: [s.x, s.y], to: [s.x + s.w, s.y + s.h], enter: [l.w * 1.3, l.h * 0.93], leave: [l.w * 1.12, l.h * 0.42], sweep: 0 },
    me: { rect: m, from: [m.x, m.y], to: [m.x + m.w, m.y + m.h], enter: [l.w * 0.85, -l.h * 0.25], leave: [l.w * 1.02, -l.h * 0.16], sweep: 0 },
    contact: { rect: o, from: [o.x + o.w, o.y], to: [o.x, o.y + o.h], enter: [-l.w * 0.26, -l.h * 0.18], leave: [l.w * 0.12, -l.h * 0.16], sweep: end.x + end.w - 3 - (o.x + o.w) },
  }
}

export const way = (a: Point, b: Point, e: number, bow: number): Point => { const s = Math.sin(e * Math.PI) * bow; return [mix(a[0], b[0], e) - (b[1] - a[1]) * s, mix(a[1], b[1], e) + (b[0] - a[0]) * s] }

function hand(id: Framed, t: number, l: Layout, p: ReturnType<typeof plan>): { at: Point; kind: Kind; on: number; size: number } {
  const b = BEATS[id], q = p[id]
  if (t < b.press) { const k = thrown(part(t, b.in, b.press)); return { at: way(q.enter, q.from, k, id === 'me' ? -0.2 : 0.2), kind: 'arrow', on: part(t, b.in, b.in + 0.06), size: mix(LARGE, 1, k) } }
  if (t < b.drop + 0.06) { const k = inOut(part(t, b.drag, b.drop)); return { at: [mix(q.from[0], q.to[0], k), mix(q.from[1], q.to[1], k)], kind: 'cross', on: 1, size: 1 } }
  if (id === 'contact') {
    const c = BEATS.contact, hold: Point = [q.rect.x + q.rect.w / 2, q.rect.y + q.rect.h / 2]
    if (t < c.grab) return { at: way(q.to, hold, inOut(part(t, c.drop + 0.06, c.grab)), 0.1), kind: 'arrow', on: 1, size: 1 }
    if (t < c.away) return { at: [hold[0] + swept(t) * q.sweep, hold[1]], kind: 'grab', on: 1, size: 1 }
    const k = shot(part(t, c.away, c.gone)); return { at: way([hold[0] + swept(c.away) * q.sweep, hold[1]], q.leave, k, -0.2), kind: 'arrow', on: 1, size: mix(1, LARGE, k) }
  }
  const k = shot(part(t, b.away, b.gone)); return { at: way(q.to, q.leave, k, id === 'me' ? 0.2 : -0.2), kind: 'arrow', on: 1, size: mix(1, LARGE, k) }
}

function pull(t: number, l: Layout) { const c = BEATS.contact; return Math.min(14, l.boxes.contact.w * 0.06) * (t < c.pull[1] ? out(part(t, ...c.pull)) : 1 - out(part(t, c.pull[1], c.pull[1] + 0.34))) }

export type Pose = { turn: number; home: number; scale: number; lamp: number }
export function pose(t: number, p: Pose): Pose {
  p.home = inOut(part(t, ...BEATS.swing)); p.scale = grown(t); p.turn = BEATS.from * (1 - slow(part(t, ...BEATS.turn))) + Math.PI * 2 * p.home; p.lamp = BEATS.behind * (1 - swung(part(t, ...BEATS.lamp)))
  return p
}

export function opening(t: number, l: Layout): Shot {
  const B = BEATS, p = plan(l), ids: Framed[] = ['signal', 'me', 'contact']
  const { turn, home, scale } = pose(t, { turn: 0, home: 0, scale: 1, lamp: 0 }), leaving = 1 - part(t, ...B.frames)
  const frames = ids.flatMap((id): Frame[] => {
    const b = B[id]; if (t < b.press || leaving <= 0) return []
    const k = inOut(part(t, b.drag, b.drop)), { from, to } = p[id], x = mix(from[0], to[0], k), y = mix(from[1], to[1], k)
    return [{ id, on: leaving, x: Math.min(from[0], x) + (id === 'contact' ? swept(t) * p.contact.sweep : 0), y: Math.min(from[1], y), w: Math.abs(x - from[0]), h: Math.abs(y - from[1]) }]
  })
  const rects = Object.fromEntries(frames.map(f => [f.id, f])) as Partial<Record<Framed, Frame>>, { signal: a, me: b, contact: c } = rects
  const past = c && t >= B.contact.drop ? { ...c, x: -OPEN, w: OPEN + p.contact.rect.x + p.contact.rect.w + furthest(t) * p.contact.sweep } : c, out_ = a && t >= B.signal.drop ? { ...a, w: OPEN } : a
  const some = (...l: (Rect | undefined)[]) => l.filter(r => !!r), gates: Shot['gates'] = [some(a, b, c), some(out_, b, c), some(past, a, b)]
  const hands = ids.flatMap((id): Hand[] => {
    const b = B[id]; if (t < b.in || t >= b.gone) return []
    const a = hand(id, t, l, p), was = hand(id, Math.max(b.in, t - 1 / 60), l, p)
    return [{ id, name: NAMES[id], x: a.at[0], y: a.at[1], vx: (a.at[0] - was.at[0]) * 60, vy: (a.at[1] - was.at[1]) * 60, size: a.size, kind: a.kind, on: a.on }]
  })
  const full = Object.fromEntries(Object.entries(B.full).map(([id, at]) => [id, part(t, at, at + (id === 'rest' ? 0.15 : 0.09))])) as Shot['full']
  const pop = Object.fromEntries(Object.entries(B.hit).map(([id, at]) => [id, popped(t, at)])) as Shot['pop']
  const flash = Object.fromEntries(Object.entries(B.hit).map(([id, at]) => [id, t < at ? 0 : 1 - out(part(t, at, at + 0.24))])) as Shot['flash']
  return {
    t, frames, gates, hands, full, pop, flash, scale, lines: out(part(t, ...B.lines)) * leaving,
    turn, tilt: home, home, pull: pull(t, l), page: out(part(t, ...B.page)), done: t >= B.end,
  }
}
