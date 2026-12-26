import { inOut, part, shot, thrown, type Frame, type Hand, type Point, type Rect, type Who } from '../pole/opening'
import { corner, drawn, fade, hand, LARGE, soft, type Leg } from './walk'

export type Strip = { y: number; from: number; to: number; hand: (left: number) => number }
export type WorkLay = { w: number; h: number; type: { x: number; y: number; h: number }[]; end: Point; strips: Strip[]; nav: Rect | null }
export type WorkScene = { hands: Hand[]; frames: Frame[]; head: number; strips: number[]; nav: number; caret: { x: number; y: number; h: number } | null; done: boolean }

export const WORK = {
  head: { in: 0, at: 0.32, type: [0.34, 0.86], away: [0.98, 1.48] },
  strips: [{ in: 0.06, grab: 0.44, drop: 1.26, away: [1.38, 1.88] }, { in: 0.3, grab: 0.68, drop: 1.5, away: [1.62, 2.12] }],
  text: { after: 0.3, step: 0.24, long: 0.45 },
  nav: { in: 0.36, press: 0.74, drag: [0.76, 1.28], away: [1.42, 1.92] },
  end: 2.16,
} as const
const PULLS = ['me', 'contact'] as const satisfies readonly Who[]

export function work(t: number, l: WorkLay): WorkScene {
  const W = WORK, letters = l.type.length, n = Math.round(part(t, ...W.head.type) * letters), at = (n: number): Point => { const c = l.type[Math.max(0, n - 1)]; return [n ? c.x : l.end[0], c.y + c.h / 2] }
  const left = (k: number, t: number) => { const s = l.strips[k], b = W.strips[k]; return s.from + (s.to - s.from) * soft(part(t, b.grab, b.drop)) + l.w * 0.1 * (1 - soft(part(t, b.grab - 0.22, b.grab))) }
  const type: Leg[] = [
    { t: [W.head.in, W.head.at], to: at(0), ease: thrown, bow: -0.16, size: [LARGE, 1], rest: 'text' }, { t: W.head.type, to: t => { const p = at(Math.round(part(t, ...W.head.type) * letters)); return [p[0] + 5, p[1] + 2] }, kind: 'text' },
    { t: W.head.away, to: [l.w * 0.3, -l.h * 0.3], ease: shot, bow: 0.18, size: [1, LARGE] },
  ]
  const pull = (k: number): Leg[] => { const s = l.strips[k], b = W.strips[k]; return [{ t: [b.in, b.grab - 0.03], to: [s.hand(s.from), s.y], ease: thrown, bow: 0.14, size: [LARGE, 1] }, { t: [b.grab, b.drop], to: t => [s.hand(left(k, t)), s.y], kind: 'grab', rest: 'arrow' }, { t: b.away, to: k ? [l.w * 0.3, l.h * 1.3] : [-l.w * 0.15, l.h * 0.7], ease: shot, bow: 0.16, size: [1, LARGE] }] }
  const list: Leg[] = l.nav ? [{ t: [W.nav.in, W.nav.press], to: corner(l.nav, 0), ease: thrown, bow: 0.14, size: [LARGE, 1], rest: 'cross' }, { t: W.nav.drag, to: corner(l.nav), kind: 'cross', rest: 'arrow' }, { t: W.nav.away, to: [l.w * 1.15, l.h * 0.6], ease: shot, bow: 0.16, size: [1, LARGE] }] : []
  const nav = inOut(part(t, ...W.nav.drag)), on = l.nav && t >= W.nav.press ? fade(t, W.nav.drag[1] + 0.04) : 0
  return {
    hands: [...hand('signal', [l.w * 0.5, -l.h * 0.25], type, t), ...l.strips.flatMap((_, k) => hand(PULLS[k], k ? [l.w * 0.9, l.h * 1.3] : [l.w * 1.15, l.h * 0.5], pull(k), t)), ...hand('extra', [l.w * 1.1, l.h * 1.15], list, t)],
    frames: on > 0 ? [{ id: 'extra', on, ...drawn(l.nav!, nav) }] : [], head: n, strips: l.strips.map((_, k) => left(k, t)), nav,
    caret: t >= W.head.at && t < W.head.type[1] + 0.06 ? { x: at(n)[0] + 1.5, y: l.type[Math.max(0, n - 1)].y, h: l.type[0].h } : null, done: t >= W.end,
  }
}
export const written = (t: number, row: number) => part(t - WORK.strips[0].grab - WORK.text.after - row * WORK.text.step, 0, WORK.text.long)
