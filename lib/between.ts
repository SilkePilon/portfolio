export type Point = [number, number]
type Edges = { left: number; right: number; top: number; bottom: number }

const side = (a: Point, b: Point, p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])

function around(l: Point[]) {
  const s = [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: Point[]) => { const out: Point[] = []; for (const p of q) { while (out.length > 1 && side(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p) } out.pop(); return out }
  return [...half(s), ...half(s.reverse())]
}

export function between(from: Point, at: Point, card: Edges, slack = 10, rim = 8) {
  const corners = (l: number, r: number, t: number, b: number): Point[] => [[l, t], [r, t], [r, b], [l, b]]
  const ring = around([...corners(from[0] - slack, from[0] + slack, from[1] - slack, from[1] + slack), ...corners(card.left - rim, card.right + rim, card.top - rim, card.bottom + rim)])
  return ring.every((p, i) => side(p, ring[(i + 1) % ring.length], at) >= 0)
}
