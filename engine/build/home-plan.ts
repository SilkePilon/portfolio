import { inOut, part, shot, thrown, way, type Frame, type Hand, type Point, type Rect, type Who } from '../pole/opening'
import { about, corner, drawn, fade, hand, LARGE, middle, settle, soft, type Leg } from './walk'

type Named = 'me' | 'signal' | 'contact'
export type Logo = { x: number; y: number; size: number; lean: number; on: boolean; held: boolean; down: boolean }
export type HomeLay = { w: number; h: number; type: { x: number; y: number; h: number }[]; end: Point; words: Partial<Record<'me' | 'signal' | 'contact', Rect>>; about: Rect | null; stack: Rect | null; ask: Rect | null; feet: Rect | null; logos: { who: Who; rect: Rect }[] }
export type HomeScene = { hands: Hand[]; frames: Frame[]; head: number; about: number; stack: number; aboutText: number; stackText: number; ask: number; feet: number; lit: Record<'me' | 'signal' | 'contact', boolean>; caret: { x: number; y: number; h: number } | null; logos: Logo[]; landed: number; end: number; done: boolean }

export const HOME = {
  head: { in: 0.05, at: 0.42, type: [0.46, 1.36], out: 1.42 },
  about: { in: 0.2, press: 0.62, drag: [0.64, 1.18] },
  stack: { in: 0.52, press: 0.98, drag: [1.0, 1.44] },
  words: { signal: [1.46, 1.66], me: [1.26, 1.62], contact: [1.52, 1.86] },
  away: { signal: [1.86, 2.4], me: [1.82, 2.36], contact: [2.06, 2.6] },
  ask: { in: 0.84, press: 1.28, drag: [1.3, 1.68], away: [1.74, 1.98] },
  feet: { up: [2.0, 2.4], away: [2.52, 3.04] },
  logos: {
    me: { leave: [1.24, 1.52], off: [-0.05, 0.42], back: 1.52, drop: 2.08 }, signal: { leave: [1.42, 1.72], off: [0.44, -0.09], back: 1.74, drop: 2.34 },
    contact: { leave: [1.5, 1.78], off: [0.36, 1.09], back: 1.8, drop: 2.4 }, extra: { leave: [1.76, 2.04], off: [0.02, 1.09], back: 2.06, drop: 2.66 },
  },
  end: 3.08,
} as const

export const LOGO = { big: 1.25, step: 0.46, rest: 0.07, lag: 0.008, pile: [5.5, 5, 0.04, 5], inset: 5, settle: 0.55 } as const
const arrive = (x: number) => 1 - Math.pow(1 - x, 1.8), land = (x: number) => Math.exp(-8.5 * x) * Math.cos(8.5 * x)
const ALL = ['me', 'signal', 'contact', 'extra'] as const

type Trip = { spots: { i: number; r: Rect; t: number }[]; last: number; at: (t: number) => Point }
const hold = (r: Rect): Point => [r.w / 2 + (r.w / 2) * LOGO.big - LOGO.inset, r.h / 2 + (r.h / 2) * LOGO.big - LOGO.inset]
function trip(l: HomeLay, id: Who): Trip | null {
  const { back, drop, off } = HOME.logos[id], spots = l.logos.flatMap((g, i) => (g.who === id ? [{ i, r: g.rect }] : [])).map((g, n) => ({ ...g, t: drop + n * LOGO.step })); if (!spots.length) return null
  const from: Point = [l.w * off[0], l.h * off[1]], stop = (r: Rect): Point => { const [x, y] = hold(r); return [r.x + x, r.y + y] }
  return { spots, last: spots[spots.length - 1].t, at: t => { let p = from; for (const [n, s] of spots.entries()) { const a = n ? spots[n - 1].t + LOGO.rest : back, to = stop(s.r); if (t < a) return p; if (t < s.t) return way(p, to, (n ? soft : arrive)(part(t, a, s.t)), n ? 0.08 : 0.14); p = to } return p } }
}

export function home(t: number, l: HomeLay): HomeScene {
  const H = HOME, frames: Frame[] = [], letters = l.type.length, n = Math.round(part(t, ...H.head.type) * letters), at = (n: number): Point => { const c = n ? l.type[n - 1] : l.type[0]; return [n ? c.x : l.end[0], c.y + c.h / 2] }
  const trips = Object.fromEntries(ALL.map(id => [id, trip(l, id)])) as Record<Who, Trip | null>
  const put = (id: Who, r: Rect | null, drag: readonly [number, number], press: number, off: number) => { if (r && t >= press) { const on = fade(t, off); if (on > 0) frames.push({ id, on, ...drawn(r, inOut(part(t, ...drag))) }) } }
  put('me', l.about, H.about.drag, H.about.press, H.about.drag[1] + 0.02); put('contact', l.stack, H.stack.drag, H.stack.press, H.stack.drag[1] + 0.02); put('extra', l.ask, H.ask.drag, H.ask.press, H.ask.drag[1] + 0.02)

  const when = Object.fromEntries((['me', 'signal', 'contact'] as const).map(id => { const g = trips[id], a = g ? g.last + 0.1 : 0; return [id, g ? { word: [a, a + 0.42], away: [a + 0.6, a + 1.14] } : { word: H.words[id], away: H.away[id] }] })) as unknown as Record<Named, { word: readonly [number, number]; away: readonly [number, number] }>
  const lit = Object.fromEntries((['me', 'signal', 'contact'] as const).map(id => [id, t >= when[id].word[1]])) as HomeScene['lit']
  for (const id of ['me', 'signal', 'contact'] as const) { const r = l.words[id], a = when[id].word[1]; if (r && t >= a - 0.05) { const on = Math.min(part(t, a - 0.05, a), fade(t, when[id].away[0], 0.18)); if (on > 0) frames.push({ id, on, ...about(r, 3) }) } }

  const logos = l.logos.map((): Logo => ({ x: 0, y: 0, size: 1, lean: 0, on: false, held: false, down: false })); let landed = 0
  for (const id of ALL) {
    const g = trips[id]; if (!g) continue
    const front = g.spots.findIndex(s => t < s.t), was = front > 0 ? g.spots[front - 1].t : 0, done = front < 0 ? g.spots.length : front ? front - 1 + soft(part(t, was + LOGO.rest, was + LOGO.rest + 0.26)) : 0
    landed += front < 0 ? g.spots.length - 1 : front
    for (const [k, { i, r, t: drop }] of g.spots.entries()) {
      if (t >= drop) { logos[i] = { x: r.x, y: r.y, size: 1 + (LOGO.big - 1) * land(t - drop), lean: 0, on: true, held: false, down: t >= drop + LOGO.settle }; continue }
      const deep = Math.max(0, k - done), s = t - LOGO.lag * deep, [x, y] = g.at(s), [hx, hy] = hold(r), [px, py, small, turn] = LOGO.pile, speed = (x - g.at(s - 1 / 60)[0]) * 60
      logos[i] = { x: x - hx - px * deep, y: y - hy - py * deep, size: LOGO.big - small * deep, lean: Math.max(-7, Math.min(7, speed * 0.008)) - turn * deep, on: s > H.logos[id].back, held: true, down: false }
    }
  }

  const bring = (id: Who, leave: readonly [number, number] | null): Leg[] => { const g = trips[id], { off, back } = H.logos[id]; return g ? [...(leave ? [{ t: leave, to: [l.w * off[0], l.h * off[1]] as Point, ease: soft, bow: 0.1 }] : []), { t: [back, g.last], to: g.at, kind: 'grab', rest: 'arrow' }] : [] }
  const word = (id: Named): Leg[] => { const r = l.words[id]; return [...(r ? [{ t: when[id].word, to: [r.x + r.w * 0.6, r.y + r.h * 0.72] as Point, bow: 0.1, ease: trips[id] ? soft : inOut }] : []), { t: when[id].away, to: id === 'signal' ? [l.w * 0.62, -l.h * 0.25] : id === 'me' ? [-l.w * 0.12, l.h * 0.2] : [l.w * 0.4, -l.h * 0.3], ease: shot, bow: 0.18, size: [1, LARGE] }] }
  const drag = (r: Rect, came: number, press: number, k: readonly [number, number]): Leg[] => [{ t: [came, press], to: corner(r, 0), ease: thrown, bow: 0.16, size: [LARGE, 1], rest: 'cross' }, { t: k, to: corner(r), kind: 'cross', rest: 'arrow' }]
  const type: Leg[] = [{ t: [H.head.in, H.head.at], to: at(0), ease: thrown, bow: -0.16, size: [LARGE, 1], rest: 'text' }, { t: H.head.type, to: t => { const p = at(Math.round(part(t, ...H.head.type) * letters)); return [p[0] + 5, p[1] + 2] }, kind: 'text' }, ...bring('signal', H.logos.signal.leave), ...word('signal')]
  const wait = trips.extra ? trips.extra.last + 0.42 - H.feet.up[0] : 0, up = [H.feet.up[0] + wait, H.feet.up[1] + wait] as const, below: Point = l.feet ? [l.feet.x + l.feet.w * 0.7, l.h + 90] : [l.w * 0.5, l.h * 1.3]
  const lift = (t: number) => { const f = l.feet!; return t < up[1] ? (l.h + 70 - f.y) * (1 - thrown(part(t, ...up))) - 8 * part(t, ...up) : -8 * settle(t - up[1]) }
  const me: Leg[] = [...(l.about ? drag(l.about, H.about.in, H.about.press, H.about.drag) : []), ...bring('me', l.about && H.logos.me.leave), ...(l.about ? word('me') : [])]
  const plastic: Leg[] = [...(l.stack ? drag(l.stack, H.stack.in, H.stack.press, H.stack.drag) : []), ...bring('contact', l.stack && H.logos.contact.leave), ...(l.stack || trips.contact ? word('contact') : [])]
  const kotlin: Leg[] = [
    ...(l.ask ? drag(l.ask, H.ask.in, H.ask.press, H.ask.drag) : []), ...(trips.extra ? bring('extra', l.ask && H.logos.extra.leave) : []),
    ...(trips.extra ? [{ t: [trips.extra.last + 0.08, trips.extra.last + 0.4], to: below, ease: soft }] satisfies Leg[] : l.ask ? [{ t: H.ask.away, to: below, ease: shot }] satisfies Leg[] : []),
    ...(l.feet ? [{ t: up, to: (t: number): Point => { const [x, y] = middle(l.feet!); return [x + l.feet!.w * 0.2, y + lift(t)] }, kind: 'grab', rest: 'arrow' }, { t: [H.feet.away[0] + wait, H.feet.away[1] + wait], to: [l.w * 0.62, l.h * 1.3], ease: shot, bow: -0.2, size: [1, LARGE] }] satisfies Leg[] : []),
  ]
  const end = Math.max(H.end, ...[type, me, plastic, kotlin].map(p => (p.length ? p[p.length - 1].t[1] + 0.04 : 0)), ...ALL.map(id => (trips[id] ? trips[id].last + LOGO.settle : 0)))
  return {
    hands: [...hand('signal', [l.w * 0.7, -l.h * 0.2], type, t), ...hand('me', [-l.w * 0.2, l.h * 0.7], me, t), ...hand('contact', [l.w * 0.6, l.h * 1.2], plastic, t), ...hand('extra', [-l.w * 0.15, l.h * 1.15], kotlin, t)],
    frames, logos, landed, lit, head: n, about: inOut(part(t, ...H.about.drag)), stack: inOut(part(t, ...H.stack.drag)), aboutText: Math.max(0, t - H.about.drag[1]), stackText: Math.max(0, t - H.stack.drag[1]), ask: inOut(part(t, ...H.ask.drag)), feet: l.feet ? lift(t) : 0,
    caret: t >= H.head.at && t < H.head.out ? { x: at(n)[0] + 1.5, y: (n ? l.type[n - 1] : l.type[0]).y, h: l.type[0].h } : null, end, done: t >= end,
  }
}
