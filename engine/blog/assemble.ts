import { about, corner, drawn, fade, hand, LARGE, middle, settle, type Leg } from '../build/walk'
import { inOut, mix, part, shot, thrown, type Frame, type Hand, type Point, type Rect, type Who } from '../pole/opening'

export type Word = { x: number; y: number; h: number; ends: number[] }
export type Lay = {
  w: number; h: number; paper: number; back: Rect; head: Word; feed: Word | null
  list: Rect | null; spare: Rect | null
  dates: Rect | null; slide: number
  bench: Rect | null; bird: Rect | null; phone: boolean
}
export type Line = { x: number; y: number; w: number; h: number; on: number }
export type Scene = {
  hands: Hand[]; frames: Frame[]; guides: Line[]
  paper: number; back: { x: number; y: number; size: number }
  bench: { x: number; y: number; size: number }; bird: { x: number; y: number; lean: number; on: boolean }
  head: { n: number; wrong: boolean; picked: number; size: number }; caret: { x: number; y: number; h: number } | null
  bars: number; rows: number; spare: { picked: number; gone: number }
  dates: number; slide: number; feed: number; done: boolean
}

export const BUILD = {
  paper: { in: 0, hold: 0.28, free: 0.98 },
  back: { in: 0.56, drop: 1.0 },
  head: { at: 1.18, keys: [1.25, 1.33, 1.44, 1.51], aim: 1.68, pick: [1.72, 1.88], fix: 2.02, corner: 2.28, drag: [2.32, 2.8], away: 2.9 },
  feed: { at: 3.22, key: 3.28, gap: 0.036, away: 3.66, gone: 4.22 },
  list: { press: 1.32, drag: 1.36, drop: 1.96, away: 2.1, gone: 2.7 },
  spare: { press: 2.46, drag: 2.5, drop: 2.92, hit: 3.06, away: 3.3, gone: 3.9 },
  bench: { in: 0.72, drop: 1.4, again: 1.64, move: [1.68, 2.3], corner: 2.56, drag: [2.6, 3.12], away: 3.2, gone: 3.8 },
  dates: { in: 1.4, press: 1.96, drag: 2.0, drop: 2.3, away: 2.46, out: 2.98 },
  slide: { grab: 3.48, move: [3.52, 3.96], away: 4.04, gone: 4.58 },
  bird: { in: 3.04, drop: 3.76, away: 3.98, gone: 4.56 },
  end: 4.62,
} as const
export const TURN = { list: { press: 0.3, drag: 0.32, drop: 0.78, gone: 1.2 }, head: [0.06, 0.6], end: 1.22 } as const
export const RETURN = { list: { press: 0.3, drag: 0.32, drop: 0.7, gone: 1.14 }, head: [0.05, 0.22], dates: 0.86, end: 1.4 } as const
export const SMALL = { bench: 0.5, head: 0.62 } as const

const OUT = 2.4, LIFT = 14
const swept = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-6.2 * x) * Math.cos(5 * x))
const past = (keys: readonly number[], t: number) => keys.reduce((n, k) => n + (t >= k ? 1 : 0), 0)

export function assemble(t: number, l: Lay): Scene {
  const B = BUILD, { head, feed, list, spare, dates, bench, bird } = l, frames: Frame[] = [], guides: Line[] = [], blog = head.ends.length === 4
  const put = (id: Who, on: number, r: Rect) => { if (on > 0) frames.push({ id, on, ...r }) }

  const paper = (t: number) => l.paper * swept(t - B.paper.hold), rightEdge = (t: number): Point => [10 + paper(t) - 10 * swept(t - B.paper.hold), l.h * 0.54]
  const back = (t: number): Point => { const k = thrown(part(t, B.back.in, B.back.drop)); return [mix(-l.back.w * 2.2, 0, k), mix(-l.back.y - l.back.h * 2, 0, k)] }

  const size = (t: number) => mix(SMALL.head, 1, blog ? inOut(part(t, ...B.head.drag)) : 1), word = (t: number): Rect => ({ x: head.x, y: head.y, w: head.ends[head.ends.length - 1] * size(t), h: head.h * size(t) })
  const end = (n: number, t: number): Point => [head.x + (n ? head.ends[n - 1] : 0) * size(t), head.y + (head.h * size(t)) / 2]
  const feedEnd = (n: number): Point => feed ? [feed.x + (n ? feed.ends[n - 1] : 0), feed.y + feed.h / 2] : end(0, 9)

  const wrong: Point = l.phone ? [0, -l.h * 0.3] : [-l.w * 0.36, -l.h * 0.1]
  const grown = (t: number) => mix(SMALL.bench, 1, inOut(part(t, ...B.bench.drag)))
  const seat = (t: number): Point => {
    const m = B.bench, held = (k: number, drop: number) => (t < drop ? -LIFT * k : -LIFT * settle(t - drop)); if (!bench) return [0, 0]
    if (t < m.again) { const k = thrown(part(t, m.in, m.drop)); return [mix(l.w - bench.x - bench.w * (1 - SMALL.bench) + 60, wrong[0], k), mix(wrong[1] - 90, wrong[1], k) + held(1, m.drop)] }
    const k = inOut(part(t, ...m.move)); return [mix(wrong[0], 0, k), mix(wrong[1], 0, k) + held(part(t, m.again, m.move[0]), m.move[1])]
  }
  const place = (t: number): Rect => { const [x, y] = seat(t), s = grown(t), b = bench!; return { x: b.x + b.w * (1 - s) + x, y: b.y + b.h * (1 - s) + y, w: b.w * s, h: b.h * s } }

  const perch = (t: number): Point => { if (!bird) return [0, 0]; const k = thrown(part(t, B.bird.in, B.bird.drop)), s = Math.sin(k * Math.PI); return [mix(l.w - bird.x + 40, 0, k), (l.phone ? -20 : -l.h * 0.2) * (1 - k) - s * (l.phone ? 14 : 34) - (t < B.bird.drop ? 9 * k : 9 * settle(t - B.bird.drop))] }
  const grip = (t: number): Point => { const [x, y] = perch(t), [a, b] = middle(bird!); return [a + x, b + y] }
  const slid = (t: number) => l.slide * (1 - inOut(part(t, ...B.slide.move))), column = (t: number): Rect => ({ ...dates!, x: dates!.x - slid(t) }), slides = !!dates && l.slide > 0

  const rust: Leg[] = [
    { t: [B.paper.in, B.paper.hold - 0.02], to: [10, l.h * 0.54], ease: thrown, bow: 0.12, size: [LARGE, 1], rest: 'grab' },
    { t: [B.paper.hold, B.paper.free], to: rightEdge, kind: 'grab', rest: 'arrow' },
    ...(list ? [{ t: [B.paper.free, B.list.press], to: corner(list, 0), bow: 0.14, rest: 'cross' }, { t: [B.list.drag, B.list.drop], to: corner(list), kind: 'cross' }] satisfies Leg[] : []),
    ...(spare ? [{ t: [B.list.away, B.spare.press], to: corner(spare, 0), bow: 0.12, rest: 'cross' }, { t: [B.spare.drag, B.spare.drop], to: corner(spare), kind: 'cross' }, { t: [B.spare.drop + 0.02, B.spare.hit], to: [spare.x + spare.w * 0.72, spare.y + spare.h * 0.7] }] satisfies Leg[] : []),
    { t: spare ? [B.spare.away, B.spare.gone] : [B.list.away, B.list.gone], to: [l.w * 0.3, l.h * 1.25], ease: shot, bow: -0.2, size: [1, LARGE] },
  ]
  const type: Leg[] = [
    { t: [B.back.in, B.back.drop], to: t => { const [x, y] = back(t); return [l.back.x + l.back.w * 0.55 + x, l.back.y + l.back.h * 0.6 + y] }, kind: 'grab', rest: 'arrow' },
    { t: [B.back.drop, B.head.at], to: [head.x + 2, end(0, 0)[1]], rest: 'text' },
    ...(blog ? [{ t: [B.head.keys[1], B.head.aim], to: end(4, 0), kind: 'text' }, { t: B.head.pick, to: end(3, 0), kind: 'text' }, { t: [B.head.fix + 0.04, B.head.corner], to: corner(about(word(0), 6)), rest: 'cross' }, { t: B.head.drag, to: t => corner(about(word(t), 6)), kind: 'cross' }] satisfies Leg[] : []),
    ...(feed ? [{ t: [B.head.away, B.feed.at], to: feedEnd(0), bow: 0.1, rest: 'text' }, { t: [B.feed.key, B.feed.away - 0.04], to: feedEnd(feed.ends.length), kind: 'text' }] satisfies Leg[] : []),
    { t: [B.feed.away, B.feed.gone], to: [-l.w * 0.12, l.h * 0.6], ease: shot, bow: 0.2, size: [1, LARGE] },
  ]
  const leave = (at: readonly [number, number]): Leg => ({ t: at, to: [l.w * 1.12, -l.h * 0.1], ease: shot, bow: -0.2, size: [1, LARGE] })
  const plastic: Leg[] = [
    ...(bench ? [{ t: [B.bench.in, B.bench.drop], to: t => middle(place(t)), kind: 'grab', rest: 'arrow' }, { t: [B.bench.again, B.bench.move[1]], to: t => middle(place(t)), kind: 'grab', rest: 'arrow' }, { t: [B.bench.move[1] + 0.03, B.bench.corner], to: corner(about(place(2.55), 10), 0), rest: 'cross' }, { t: B.bench.drag, to: t => corner(about(place(t), 10), 0), kind: 'cross', rest: 'arrow' }] satisfies Leg[] : []),
    ...(slides ? [{ t: [B.bench.away, B.slide.grab], to: middle(column(0)), bow: -0.14, rest: 'grab', ...(bench ? {} : { size: [LARGE, 1], ease: thrown }) }, { t: B.slide.move, to: t => middle(column(t)), kind: 'grab', rest: 'arrow' }, leave([B.slide.away, B.slide.gone])] satisfies Leg[] : bench ? [leave([B.bench.away, B.bench.gone])] : []),
  ]
  const off: Point = bird ? grip(B.bird.in) : [l.w * 1.12, l.h * 0.1]
  const kotlin: Leg[] = [
    ...(dates ? [{ t: [B.dates.in, B.dates.press], to: corner(column(0), 0), ease: thrown, bow: -0.16, size: [LARGE, 1], rest: 'cross' }, { t: [B.dates.drag, B.dates.drop], to: corner(column(0)), kind: 'cross', rest: 'arrow' }, { t: [B.dates.away, B.dates.out], to: off, ease: shot, bow: 0.12, size: [1, OUT] }] satisfies Leg[] : []),
    ...(bird ? [{ t: [B.bird.in, B.bird.drop], to: grip, kind: 'grab', rest: 'arrow' }, { t: [B.bird.away, B.bird.gone], to: [l.w * 1.1, l.h * 1.1], ease: shot, bow: 0.2, size: [1, LARGE] }] satisfies Leg[] : []),
  ]

  if (t >= B.paper.hold) put('me', list && t >= B.list.press ? 0 : fade(t, B.paper.free, 0.1), { x: -40, y: -40, w: 40 + paper(t), h: l.h + 80 })
  const covered = inOut(part(t, B.list.drag, B.list.drop)), marked = spare ? inOut(part(t, B.spare.drag, B.spare.drop)) : 0
  if (list && t >= B.list.press) put('me', fade(t, B.list.away), drawn(list, covered))
  if (spare && t >= B.spare.press) put('me', fade(t, B.spare.hit + 0.1), drawn(spare, marked))
  if (blog && t >= B.head.corner - 0.12) put('signal', Math.min(part(t, B.head.corner - 0.12, B.head.corner - 0.02), fade(t, B.head.away)), about(word(t), 6))
  if (bench && t >= B.bench.in) put('contact', fade(t, B.bench.away), about(place(t), 10))
  if (slides && t >= B.slide.grab) put('contact', fade(t, B.slide.away), column(t))
  if (dates && t >= B.dates.press) put('extra', fade(t, B.dates.away), drawn(column(0), inOut(part(t, B.dates.drag, B.dates.drop))))
  if (bird && t >= B.bird.in) { const [x, y] = perch(t); put('extra', fade(t, B.bird.away), about({ ...bird, x: bird.x + x, y: bird.y + y }, 8)) }

  const near = (at: number) => Math.min(part(t, at - 0.14, at - 0.06), fade(t, at + 0.16, 0.12))
  if (bench && near(B.bench.move[1]) > 0) { const on = near(B.bench.move[1]), x = l.phone ? 0 : l.paper; guides.push({ x, y: bench.y + bench.h + 10, w: l.w - x, h: 0, on }, { x: bench.x + bench.w + 10, y: 0, w: 0, h: l.h, on }) }
  if (slides && near(B.slide.move[1]) > 0) guides.push({ x: dates!.x + dates!.w, y: 0, w: 0, h: l.h, on: near(B.slide.move[1]) })

  const fixed = t >= B.head.fix, picked = blog && !fixed ? inOut(part(t, ...B.head.pick)) : 0, n = blog ? past(B.head.keys, t) : Math.round(part(t, B.head.keys[0], B.head.fix) * head.ends.length)
  const letters = feed ? Math.min(feed.ends.length, Math.max(0, Math.floor((t - B.feed.key) / B.feed.gap) + 1)) : 0
  const caret = t >= B.head.at && t < B.head.fix + 0.16 ? { x: end(n, t)[0] - (picked ? (head.ends[3] - head.ends[2]) * size(t) * picked : 0) + 1.5, y: head.y, h: head.h * size(t) } : feed && t >= B.feed.at && t < B.feed.away ? { x: feedEnd(letters)[0] + 1.5, y: feed.y, h: feed.h } : null
  const [bx, by] = back(t), [sx, sy] = seat(t), [px, py] = perch(t), [ox] = perch(t - 1 / 60)
  return {
    hands: [...hand('me', [-l.w * 0.2, l.h * 1.1], rust, t), ...hand('signal', [0, 0], type, t), ...hand('contact', [l.w * 1.2, l.h * 0.2], plastic, t), ...hand('extra', [l.w * 1.1, l.h * 0.3], kotlin, t)], frames, guides,
    paper: paper(t), back: { x: bx, y: by, size: t < B.back.drop ? 1.12 : 1 + 0.12 * settle(t - B.back.drop) },
    bench: { x: t < B.bench.in ? l.w * 2 : sx, y: sy, size: bench ? grown(t) : 1 }, bird: { x: px, y: py, lean: Math.max(-0.4, Math.min(0.4, (px - ox) * 0.014)), on: t >= B.bird.in },
    head: { n, wrong: blog && !fixed, picked, size: size(t) }, caret, bars: covered, rows: Math.max(0, t - B.list.drop - 0.02), spare: { picked: marked, gone: t - B.spare.hit },
    dates: Math.max(0, t - B.dates.drop), slide: slid(t), feed: letters, done: t >= B.end,
  }
}

const STILL = { guides: [], back: { x: 0, y: 0, size: 1 }, bench: { x: 0, y: 0, size: 1 }, bird: { x: 0, y: 0, lean: 0, on: true }, spare: { picked: 0, gone: 9 }, slide: 0 }
const heading = (t: number, l: Lay, [a, b]: readonly [number, number]) => {
  const { head } = l, n = Math.round(part(t, a, b) * head.ends.length)
  return { head: { n, wrong: false, picked: 0, size: 1 }, caret: t < b + 0.12 ? { x: head.x + (n ? head.ends[n - 1] : 0) + 1.5, y: head.y, h: head.h } : null }
}
const sweep = (t: number, r: Rect, T: { press: number; drag: number; drop: number; gone: number }, l: Lay): Leg[] => [
  { t: [0, T.press], to: corner(r, 0), ease: thrown, bow: 0.16, size: [LARGE, 1], rest: 'cross' }, { t: [T.drag, T.drop], to: corner(r), kind: 'cross', rest: 'arrow' },
  { t: [T.drop + 0.04, T.gone], to: [l.w * 0.9, l.h * 1.25], ease: shot, size: [1, LARGE] },
]
export function turnPage(t: number, l: Lay): Scene {
  const T = TURN, r = l.list!, k = inOut(part(t, T.list.drag, T.list.drop))
  return {
    ...STILL, ...heading(t, l, T.head), paper: l.paper, hands: hand('me', [l.w * 0.5, l.h * 1.2], sweep(t, r, T.list, l), t),
    frames: t >= T.list.press && t < T.list.drop + 0.16 ? [{ id: 'me', on: fade(t, T.list.drop + 0.02), ...drawn(r, k) }] : [], bars: k, rows: 9, dates: 9, feed: 99, done: t >= T.end,
  }
}
export function turnBack(t: number, l: Lay): Scene {
  const T = RETURN, r = l.list, d = l.dates, k = inOut(part(t, T.list.drag, T.list.drop)), frames: Frame[] = []
  if (r && t >= T.list.press && t < T.list.drop + 0.16) frames.push({ id: 'me', on: fade(t, T.list.drop + 0.02), ...drawn(r, k) })
  return { ...STILL, ...heading(t, l, T.head), paper: l.paper, hands: r ? hand('me', [l.w * 0.5, l.h * 1.2], sweep(t, r, T.list, l), t) : [], frames, bars: k, rows: Math.max(0, t - T.list.drop), dates: d ? Math.max(0, t - T.dates) : 0, feed: 1e3, done: t >= T.end }
}
