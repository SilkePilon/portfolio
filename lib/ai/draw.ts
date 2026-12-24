import type { Drawing, Shape } from '../stickers'

export const PAINTS = {
  ink: '#17171a', white: '#ffffff', grey: '#b9bcc4', red: '#ea2a1f', orange: '#ff7a1a', yellow: '#ffcf0a', green: '#00a862', mint: '#a5e6c8',
  sky: '#7cc8ff', blue: '#2b4dff', violet: '#8a5bff', pink: '#ff7fb6', brown: '#8a5a3c', sand: '#f4dcb0',
  navy: '#1b2a6b', teal: '#0f8f96', wine: '#9c1a1f', dark: '#41434d', silver: '#dfe2e8',
} as const
export type Paint = keyof typeof PAINTS
export const PAINT_NAMES = Object.keys(PAINTS) as [Paint, ...Paint[]]
const HEX = new Set<string>(Object.values(PAINTS))

export const SIZE = { low: 10, high: 90, minShapes: 3, maxShapes: 28, minColours: 2, maxColours: 8, commands: 120 }
type Raw = Record<string, unknown>
const num = (v: unknown, a: number, b: number) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.max(a, Math.min(b, n)) * 10) / 10 : null }
const paint = (v: unknown) => { const s = String(v ?? '').toLowerCase(); return Object.hasOwn(PAINTS, s) ? PAINTS[s as Paint] : HEX.has(s) ? s : undefined }

type Command = { c: 'M' | 'L' | 'Q' | 'C' | 'Z'; n: number[] }
const NEEDS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7, Z: 0 }
function arc(x0: number, y0: number, [a, b, turn, large, sweep, x1, y1]: number[]): number[][] {
  let rx = Math.abs(a), ry = Math.abs(b)
  if (!rx || !ry || (x0 === x1 && y0 === y1)) return [[x1, y1]]
  const f = (turn * Math.PI) / 180, cos = Math.cos(f), sin = Math.sin(f), dx = (x0 - x1) / 2, dy = (y0 - y1) / 2, u = cos * dx + sin * dy, v = cos * dy - sin * dx, over = (u / rx) ** 2 + (v / ry) ** 2
  if (over > 1) { rx *= Math.sqrt(over); ry *= Math.sqrt(over) }
  const k = (large ? 1 : 0) === (sweep ? 1 : 0) ? -1 : 1, q = k * Math.sqrt(Math.max(0, (rx * ry) ** 2 - (rx * v) ** 2 - (ry * u) ** 2) / ((rx * v) ** 2 + (ry * u) ** 2)), cu = (q * rx * v) / ry, cv = (-q * ry * u) / rx
  const cx = cos * cu - sin * cv + (x0 + x1) / 2, cy = sin * cu + cos * cv + (y0 + y1) / 2, from = Math.atan2((v - cv) / ry, (u - cu) / rx)
  let by = Math.atan2((-v - cv) / ry, (-u - cu) / rx) - from
  if (sweep && by < 0) by += 2 * Math.PI; if (!sweep && by > 0) by -= 2 * Math.PI
  const steps = Math.max(2, Math.ceil(Math.abs(by) / 0.4))
  return Array.from({ length: steps }, (_, i) => { const t = from + (by * (i + 1)) / steps, px = rx * Math.cos(t), py = ry * Math.sin(t); return [cx + cos * px - sin * py, cy + sin * px + cos * py] })
}
export function readPath(d: unknown): Command[] | null {
  const s = String(d ?? '')
  if (s.length > 5000 || !/^[MLHVQTCSAZ\d\s,.eE+-]+$/i.test(s) || !/^\s*M/i.test(s)) return null
  const out: Command[] = []
  let x = 0, y = 0, sx = 0, sy = 0, hx = 0, hy = 0, was = ''
  const put = (c: Command['c'], n: number[]) => { out.push({ c, n: n.map(v => num(v, -50, 150)!) }); if (n.length) [x, y] = n.slice(-2) }
  for (const [, letter, rest] of s.matchAll(/([MLHVQTCSAZ])([^MLHVQTCSAZ]*)/gi)) {
    const big = letter.toUpperCase(), near = letter !== big, need = NEEDS[big], n = (rest.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number)
    if (n.some(v => !Number.isFinite(v)) || (need && n.length < need)) return null
    if (!need) { put('Z', []); x = sx; y = sy; was = 'Z'; continue }
    for (let i = 0; i + need <= n.length; i += need) {
      const g = n.slice(i, i + need), ox = near ? x : 0, oy = near ? y : 0, at = g.map((v, k) => v + (k % 2 ? oy : ox))
      const mx = 2 * x - hx, my = 2 * y - hy
      if (big === 'M') { put(i ? 'L' : 'M', at); if (!i) { sx = x; sy = y } }
      else if (big === 'L') put('L', at)
      else if (big === 'H') put('L', [g[0] + ox, y])
      else if (big === 'V') put('L', [x, g[0] + oy])
      else if (big === 'Q') { put('Q', at); [hx, hy] = at }
      else if (big === 'C') { put('C', at); [hx, hy] = at.slice(2) }
      else if (big === 'T') { const c = /[QT]/.test(was) ? [mx, my] : [x, y]; put('Q', [...c, ...at]); [hx, hy] = c }
      else if (big === 'S') { put('C', [...(/[CS]/.test(was) ? [mx, my] : [x, y]), ...at]); [hx, hy] = at }
      else for (const q of arc(x, y, [...g.slice(0, 5), g[5] + ox, g[6] + oy])) put('L', q)
      was = big
    }
  }
  return out.length > 1 && out.length <= SIZE.commands ? out : null
}
const writePath = (l: Command[]) => l.map(({ c, n }) => c + n.join(' ')).join(' ')

function shape(v: unknown): Shape | null {
  const s = (v ?? {}) as Raw, fill = paint(s.fill), stroke = paint(s.stroke), look = { ...(fill ? { fill } : {}), ...(stroke ? { stroke, width: num(s.width, 2, 12) || 4 } : {}) }
  if (!fill && !stroke) return null
  if (s.kind === 'path') { const l = readPath(s.d); return l && { kind: 'path', d: writePath(l), ...look } }
  const x = num(s.x, -50, 150), y = num(s.y, -50, 150)
  if (x == null || y == null) return null
  if (s.kind === 'circle') { const r = num(s.r, 1, 60); return r ? { kind: 'circle', x, y, r, ...look } : null }
  if (s.kind === 'rect') {
    const w = num(s.w, 1, 120), h = num(s.h, 1, 120), r = num(s.r ?? 0, 0, 60), turn = num(s.turn ?? 0, -180, 180)
    return w && h ? { kind: 'rect', x, y, w, h, ...(r ? { r: Math.min(r, w / 2, h / 2) } : {}), ...(turn ? { turn } : {}), ...look } : null
  }
  return null
}

type Box = [x0: number, y0: number, x1: number, y1: number]
function curveBox(l: Command[]): Box {
  let x = 0, y = 0
  const b: Box = [Infinity, Infinity, -Infinity, -Infinity], put = (px: number, py: number) => { b[0] = Math.min(b[0], px); b[1] = Math.min(b[1], py); b[2] = Math.max(b[2], px); b[3] = Math.max(b[3], py) }
  for (const { c, n } of l) {
    if (c === 'Q' || c === 'C') for (let i = 1; i <= 16; i++) {
      const t = i / 16, u = 1 - t, at = (k: 0 | 1) => { const p = k ? y : x; return c === 'Q' ? u * u * p + 2 * u * t * n[k] + t * t * n[2 + k] : u ** 3 * p + 3 * u * u * t * n[k] + 3 * u * t * t * n[2 + k] + t ** 3 * n[4 + k] }
      put(at(0), at(1))
    } else if (n.length) put(n[0], n[1])
    if (n.length) [x, y] = n.slice(-2)
  }
  return b
}
function boxOf(s: Shape): Box {
  const e = s.stroke ? (s.width ?? 4) / 2 : 0
  let b: Box
  if (s.kind === 'path') b = curveBox(readPath(s.d)!)
  else if (s.kind === 'circle') b = [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]
  else { const a = ((s.turn ?? 0) * Math.PI) / 180, cx = s.x + s.w / 2, cy = s.y + s.h / 2, hw = (Math.abs(Math.cos(a)) * s.w + Math.abs(Math.sin(a)) * s.h) / 2, hh = (Math.abs(Math.sin(a)) * s.w + Math.abs(Math.cos(a)) * s.h) / 2; b = [cx - hw, cy - hh, cx + hw, cy + hh] }
  return [b[0] - e, b[1] - e, b[2] + e, b[3] + e]
}
export function boundsOf(l: Shape[]): Box { return l.map(boxOf).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]) }

function fit(l: Shape[]): Shape[] {
  const [x0, y0, x1, y1] = boundsOf(l), long = Math.max(x1 - x0, y1 - y0), want = SIZE.high - SIZE.low
  if (!(long > 0)) return l
  const k = Math.min(want / long, 3), dx = 50 - ((x0 + x1) / 2) * k, dy = 50 - ((y0 + y1) / 2) * k, one = (v: number) => Math.round(v * 10) / 10
  if (Math.abs(k - 1) < 0.02 && Math.abs(dx) < 1 && Math.abs(dy) < 1) return l
  return l.map(s => {
    const look = { ...(s.fill ? { fill: s.fill } : {}), ...(s.stroke ? { stroke: s.stroke, width: one(Math.max(2, (s.width ?? 4) * k)) } : {}) }
    if (s.kind === 'path') return { kind: 'path', d: writePath(readPath(s.d)!.map(({ c, n }) => ({ c, n: n.map((v, i) => one(v * k + (i % 2 ? dy : dx))) }))), ...look }
    if (s.kind === 'circle') return { kind: 'circle', x: one(s.x * k + dx), y: one(s.y * k + dy), r: one(s.r * k), ...look }
    return { kind: 'rect', x: one(s.x * k + dx), y: one(s.y * k + dy), w: one(s.w * k), h: one(s.h * k), ...(s.r ? { r: one(s.r * k) } : {}), ...(s.turn ? { turn: s.turn } : {}), ...look }
  })
}

export const cleanTitle = (s: unknown) => String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} ,.'’&!?()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40).trim()
export const coloursOf = (l: Shape[]) => new Set(l.flatMap(s => [s.fill, s.stroke].filter(c => c != null)))

const area = (s: Shape) => { const b = boxOf(s); return (b[2] - b[0]) * (b[3] - b[1]) }, across = (s: Shape) => { const b = boxOf(s); return Math.max(b[2] - b[0], b[3] - b[1]) }
const far = (a: string, b: string) => { const v = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = v(a), q = v(b); return p.reduce((n, x, i) => n + (x - q[i]) ** 2, 0) }
function fewer(l: Shape[], max: number): Shape[] {
  const cover = new Map<string, number>()
  for (const s of l) for (const [c, n] of [[s.fill, area(s)], [s.stroke, across(s) * (s.width ?? 4)]] as const) if (c) cover.set(c, (cover.get(c) ?? 0) + n)
  if (cover.size <= max) return l
  const keep = [...cover].sort((a, b) => b[1] - a[1]).slice(0, max).map(([c]) => c), near = (c?: string) => (!c || keep.includes(c) ? c : [...keep].sort((a, b) => far(a, c) - far(b, c))[0])
  return l.map(s => ({ ...s, ...(s.fill ? { fill: near(s.fill) } : {}), ...(s.stroke ? { stroke: near(s.stroke) } : {}) }))
}
export function check(v: unknown): { drawing: Drawing | null; fixed: string[] } {
  const raw = (v ?? {}) as Raw, list = Array.isArray(raw.shapes) ? raw.shapes.slice(0, 60) : [], fixed: string[] = []
  let shapes = list.map(shape).filter(s => s !== null)
  const drop = (left: Shape[], why: string) => { if (left.length < shapes.length) { fixed.push(`${shapes.length - left.length} ${why}`); shapes = left } }
  if (shapes.length < list.length) fixed.push(`${list.length - shapes.length} broken`)
  if (!shapes.length) return { drawing: null, fixed }
  shapes = fit(shapes)
  drop(shapes.filter(s => across(s) >= 3), 'too small')
  if (shapes.length > SIZE.maxShapes) { const stay = new Set([...shapes].sort((a, b) => area(b) - area(a)).slice(0, SIZE.maxShapes)); drop(shapes.filter(s => stay.has(s)), 'too many') }
  const colours = coloursOf(shapes).size
  if (colours > SIZE.maxColours) { fixed.push(`${colours} colours`); shapes = fewer(shapes, SIZE.maxColours) }
  if (shapes.length < SIZE.minShapes || shapes.length < list.length * 0.5) return { drawing: null, fixed }
  shapes = fit(shapes)
  const [x0, y0, x1, y1] = boundsOf(shapes)
  if (Math.min(x1 - x0, y1 - y0) < 12) return { drawing: null, fixed: [...fixed, 'a thin line'] }
  return { drawing: { title: cleanTitle(raw.title) || 'Sticker', shapes }, fixed }
}

export function exact(v: unknown): Drawing | null {
  const raw = (v ?? {}) as Raw
  if (!Array.isArray(raw.shapes) || raw.shapes.length < SIZE.minShapes || raw.shapes.length > SIZE.maxShapes) return null
  const shapes = raw.shapes.map(shape), title = cleanTitle(raw.title)
  return title && shapes.every(s => s !== null) ? { title, shapes } : null
}
