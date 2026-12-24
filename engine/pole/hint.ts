import { Marks } from './marks'
import { inOut, mix, part, shot, thrown, way, type Hand, type Point } from './opening'

export type Corners = [Point, Point, Point, Point]

export const HINT = { first: 2.6, again: 7, enter: 0.8, draw: [0.92, 1.62], move: [1.76, 2.22], tap: 2.55, every: 4.4, taps: 4 } as const
const SPOT: Point = [0.66, 0.9], LARGE = 5, RING = 0.6

const on = (c: Corners, u: number, v: number): Point => [mix(mix(c[0][0], c[1][0], u), mix(c[3][0], c[2][0], u), v), mix(mix(c[0][1], c[1][1], u), mix(c[3][1], c[2][1], u), v)]

export function tapped(t: number) { const i = Math.min(HINT.taps - 1, Math.max(0, Math.round((t - HINT.tap) / HINT.every))); return t - HINT.tap - i * HINT.every }

function pointer(t: number, c: Corners, w: number, h: number): { at: Point; kind: Hand['kind']; size: number } {
  const H = HINT
  if (t < H.enter) { const k = thrown(part(t, 0, H.enter)); return { at: way([w * 1.02, h * 1.12], on(c, 1, 1), k, 0.16), kind: 'arrow', size: mix(LARGE, 1, k) } }
  if (t < H.draw[1] + 0.06) { const k = 1 - inOut(part(t, ...H.draw)); return { at: on(c, k, k), kind: 'cross', size: 1 } }
  const x = tapped(t), down = x < 0 ? shot(part(x, -0.14, 0)) : 1 - thrown(part(x, 0, 0.3))
  return { at: way(on(c, 0, 0), on(c, ...SPOT), inOut(part(t, ...H.move)), 0.12), kind: 'arrow', size: 1 - 0.2 * down }
}

export function hint(t: number, c: Corners, w: number, h: number) {
  const k = 1 - inOut(part(t, ...HINT.draw)), a = pointer(t, c, w, h), was = pointer(Math.max(0, t - 1 / 60), c, w, h), x = tapped(t)
  return {
    frame: t < HINT.enter ? null : ([on(c, k, k), on(c, 1, k), on(c, 1, 1), on(c, k, 1)] as Corners),
    ring: x >= 0 && x < RING ? x / RING : -1, spot: on(c, ...SPOT),
    hand: { x: a.at[0], y: a.at[1], vx: (a.at[0] - was.at[0]) * 60, vy: (a.at[1] - was.at[1]) * 60, size: a.size, kind: a.kind, on: part(t, 0, 0.06) },
  }
}

const NS = 'http://www.w3.org/2000/svg', n = (v: number) => v.toFixed(2)

export class Hint {
  t = -1
  private wait: number = HINT.first; private met = false; private last = 0; private hit = 1e9
  private line: SVGElement; private ring: SVGElement; private knobs: SVGElement[]; private marks: Marks

  constructor(private host: HTMLElement, private o: { words: string; calm: boolean; tap: () => void }) {
    const svg = document.createElementNS(NS, 'svg'), add = (name: string, of: string) => { const e = document.createElementNS(NS, name); e.setAttribute('class', of); svg.append(e); return e }
    this.line = add('path', 'line'); this.ring = add('circle', 'ring'); this.knobs = [0, 1, 2, 3].map(() => { const e = add('rect', 'knob'); for (const [k, v] of Object.entries({ x: -4.5, y: -4.5, width: 9, height: 9, rx: 1.5 })) e.setAttribute(k, String(v)); return e })
    const hands = document.createElement('div'); host.replaceChildren(svg, hands); host.dataset.on = 'false'; this.marks = new Marks(hands, hands)
  }

  step(free: boolean, corners: () => Corners, w: number, h: number) {
    const now = performance.now() / 1000, dt = Math.min(0.05, now - this.last); this.last = now
    if (!free) { if (this.t >= 0) { this.t = -1; this.host.dataset.on = 'false' } if (this.met) this.wait = HINT.again; return }
    this.met = true
    if (this.t < 0) { if ((this.wait -= dt) > 0) return; this.t = this.o.calm ? HINT.move[1] : 0; this.hit = 1e9; this.host.dataset.on = 'true' }
    else if (!this.o.calm) this.t += dt
    const s = hint(this.t, corners(), w, h), x = tapped(this.t); if (x >= 0 && this.hit < 0) this.o.tap(); this.hit = x
    this.marks.draw({ frames: [], hands: [{ ...s.hand, id: 'contact', name: this.o.words }] })
    this.line.setAttribute('d', s.frame ? `M${s.frame.map(p => p.map(n).join(' ')).join('L')}Z` : '')
    if (s.frame) { const [a, b] = corners(), lean = n((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI); s.frame.forEach((p, i) => this.knobs[i].setAttribute('transform', `translate(${n(p[0])} ${n(p[1])}) rotate(${lean})`)) }
    for (const k of this.knobs) k.style.visibility = s.frame ? 'visible' : 'hidden'
    this.ring.style.opacity = s.ring < 0 ? '0' : n((1 - s.ring) ** 1.4 * 0.9)
    if (s.ring >= 0) { this.ring.setAttribute('cx', n(s.spot[0])); this.ring.setAttribute('cy', n(s.spot[1])); this.ring.setAttribute('r', n(5 + 27 * thrown(s.ring))) }
  }
  clear() { this.marks.clear(); this.host.replaceChildren(); this.host.dataset.on = 'false' }
}
