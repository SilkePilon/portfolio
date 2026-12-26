import { inOut, mix, part, way, type Hand, type Kind, type Point, type Rect, type Who } from '../pole/opening'

export type Leg = { t: readonly [number, number]; to: Point | ((t: number) => Point); kind?: Kind; rest?: Kind; ease?: (x: number) => number; bow?: number; size?: readonly [number, number] }
export const LARGE = 4.6
const NAMES: Record<Who, string> = { signal: 'TypeScript', me: 'Rust', contact: 'plastic', extra: 'Kotlin' }

export function walk(from: Point, legs: Leg[], t: number): { at: Point; kind: Kind; size: number } | null {
  if (!legs.length || t < legs[0].t[0] || t >= legs[legs.length - 1].t[1]) return null
  let p = from, kind: Kind = 'arrow', size = 1
  for (const l of legs) {
    if (t < l.t[0]) break
    if (t < l.t[1]) { const k = (l.ease ?? inOut)(part(t, ...l.t)); return { at: typeof l.to === 'function' ? l.to(t) : way(p, l.to, k, l.bow ?? 0), kind: l.kind ?? 'arrow', size: l.size ? mix(...l.size, k) : 1 } }
    p = typeof l.to === 'function' ? l.to(l.t[1]) : l.to; kind = l.rest ?? l.kind ?? 'arrow'; size = l.size?.[1] ?? 1
  }
  return { at: p, kind, size }
}
export function hand(id: Who, from: Point, legs: Leg[], t: number): Hand[] {
  const s = walk(from, legs, t); if (!s) return []
  const was = walk(from, legs, Math.max(legs[0].t[0], t - 1 / 60)) ?? s
  return [{ id, name: NAMES[id], x: s.at[0], y: s.at[1], vx: (s.at[0] - was.at[0]) * 60, vy: (s.at[1] - was.at[1]) * 60, size: s.size, kind: s.kind, on: part(t, legs[0].t[0], legs[0].t[0] + 0.06) }]
}
export const soft = (x: number) => x * x * (3 - 2 * x)
export const settle = (x: number) => (x <= 0 ? 1 : Math.exp(-9 * x) * Math.cos(15 * x))
export const fade = (t: number, at: number, long = 0.14) => 1 - part(t, at, at + long)
export const drawn = (r: Rect, k: number): Rect => ({ x: r.x, y: r.y, w: r.w * k, h: r.h * k })
export const corner = (r: Rect, k = 1): Point => [r.x + r.w * k, r.y + r.h * k]
export const about = (r: Rect, by: number): Rect => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 })
export const middle = (r: Rect): Point => [r.x + r.w / 2, r.y + r.h / 2]
