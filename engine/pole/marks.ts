import { accentOf, type Accent } from '@/lib/accents'
import type { Frame, Hand, Kind, Shot, Who } from './opening'

const tones = ({ hands: [signal, contact] }: Accent): Record<Who, [string, string]> => ({ signal, me: ['#ffb700', '#2b1a00'], contact, extra: ['#ff6a38', '#2b0c00'] })
const ARROW = 'M0 0 4.9 16.300 8.300 9.300 15.600 6.200Z'
const FIST = 'M-8.900 2.900c0-1.700 1-2.800 2.500-2.900V-3.300c0-1.500.9-2.500 2.100-2.500.8 0 1.400.4 1.700 1 .2-1.100 1-1.800 2-1.800s1.800.7 2 1.700c.3-.6 1-1.100 1.800-1.100 1.100 0 1.900.8 2.100 2 .3-.4.9-.7 1.500-.7 1.200 0 2 .9 2 2.300V3.700c0 4.600-2.900 7.400-7.600 7.400-3.700 0-5.500-1.300-7.400-4C-7.900 5.600-8.900 4.500-8.900 2.900Z'
const KNUCKLES = 'M-2.500-4.300v4M1.500-4.500v4.200M5.400-3.700v3.400'
const TICKS = 'M-9.500 0h6v1h-6zM4.500 0h6v1h-6zM0-9.500h1v6H0zM0 4.500h1v6H0z'
const BEAM = 'M-4-9.500C-2-9.500-.6-9-.5-7.500V7.500C-.6 9-2 9.500-4 9.500v1C-2 10.500-.6 10 0 9 .6 10 2 10.500 4 10.500v-1C2 9.500.6 9 .5 7.500V-7.500C.6-9 2-9.500 4-9.500v-1C2-10.500.6-10 0-9-.6-10-2-10.500-4-10.500Z'
const TILT: Record<Who, [number, number]> = { signal: [30, -38], me: [-26, 18], contact: [-16, 24], extra: [22, -20] }
const GAP = 9, PAD = 5

type Box = { root: HTMLElement; under: HTMLElement; sides: HTMLElement[]; knobs: HTMLElement[]; label: HTMLElement; w: number; h: number; wide: number; on: number }
type Pointer = { root: HTMLElement; smear: HTMLElement; inner: HTMLElement; shape: HTMLElement; tag: HTMLElement; kind: Kind | ''; on: number; blur: number; name: number; moves: boolean }

const make = (tag: string, name: string, into: HTMLElement) => { const e = document.createElement(tag); if (name) e.className = name; into.append(e); return e }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export class Marks {
  private boxes: Partial<Record<Who, Box>> = {}
  private hands: Partial<Record<Who, Pointer>> = {}
  private digit = 7; private rest = 14
  private dpr = 1

  private tones: ReturnType<typeof tones>

  constructor(private host: HTMLElement, private below: HTMLElement, accent = accentOf(null)) { this.tones = tones(accent) }

  private measure(label: HTMLElement) {
    const c = document.createElement('canvas').getContext('2d')!, s = getComputedStyle(label)
    c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; this.digit = c.measureText('0000000000').width / 10; this.rest = c.measureText(' × ').width
  }

  private box(id: Who): Box {
    const root = make('div', 'mark-box', this.host), under = make('div', 'mark-box', this.below), sides = [0, 1, 2, 3].map(() => make('i', '', under)), knobs = [0, 1, 2, 3].map(() => make('b', '', root)), label = make('span', '', root)
    this.measure(label)
    return (this.boxes[id] = { root, under, sides, knobs, label, w: -1, h: -1, wide: 0, on: -1 })
  }

  private pointer(id: Who, name: string): Pointer {
    const root = make('div', 'mark-hand', this.host), smear = make('div', '', root), inner = make('div', '', smear), shape = make('div', 'shape', inner), tag = make('span', '', inner)
    root.style.setProperty('--tone', this.tones[id][0]); root.style.setProperty('--text', this.tones[id][1]); root.dataset.id = id; tag.textContent = name
    const twice = (d: string, more = '') => `<path class="edge" d="${d}"/><path d="${d}"/>${more}`
    shape.innerHTML = `<svg viewBox="-24 -24 48 48" data-k="arrow">${twice(ARROW)}</svg><svg viewBox="-24 -24 48 48" data-k="cross">${twice(TICKS)}</svg><svg viewBox="-24 -24 48 48" data-k="grab">${twice(FIST, `<path class="crease" d="${KNUCKLES}"/>`)}</svg><svg viewBox="-24 -24 48 48" data-k="text">${twice(BEAM)}</svg>`
    return (this.hands[id] = { root, smear, inner, shape, tag, kind: '', on: -1, blur: -1, name: -1, moves: false })
  }

  draw(s: Pick<Shot, 'frames' | 'hands'>) {
    this.dpr = window.devicePixelRatio || 1
    for (const f of s.frames) this.frame(f)
    for (const h of s.hands) this.hand(h)
    for (const id in this.boxes) { const b = this.boxes[id as Who]!; if (b.on && !s.frames.some(f => f.id === id)) { b.on = 0; b.root.style.opacity = b.under.style.opacity = '0' } }
    for (const id in this.hands) { const p = this.hands[id as Who]!; if (p.on && !s.hands.some(h => h.id === id)) { p.on = 0; p.root.style.opacity = '0' } }
  }

  private frame(f: Frame) {
    const b = this.boxes[f.id] ?? this.box(f.id), d = this.dpr, snap = (v: number) => Math.round(v * d) / d
    const x = snap(f.x), y = snap(f.y), w = snap(f.x + f.w) - x, h = snap(f.y + f.h) - y
    b.sides[0].style.transform = `translate(${x}px,${y}px) scale(${w + 1},1)`; b.sides[1].style.transform = `translate(${x}px,${y + h}px) scale(${w + 1},1)`
    b.sides[2].style.transform = `translate(${x}px,${y}px) scale(1,${h + 1})`; b.sides[3].style.transform = `translate(${x + w}px,${y}px) scale(1,${h + 1})`
    for (let i = 0; i < 4; i++) b.knobs[i].style.transform = `translate(${x + (i & 1 ? w : 0)}px,${y + (i & 2 ? h : 0)}px)`
    const W = Math.round(f.w), H = Math.round(f.h)
    if (W !== b.w || H !== b.h) { b.w = W; b.h = H; b.label.textContent = `${W} × ${H}`; b.wide = (String(W).length + String(H).length) * this.digit + this.rest + PAD * 2 }
    b.label.style.transform = `translate(${snap(x + w / 2 - b.wide / 2)}px,${y + h + GAP}px)`
    const on = W || H ? f.on : 0; if (on !== b.on) { b.on = on; b.root.style.opacity = b.under.style.opacity = on.toFixed(3) }
  }

  private hand(h: Hand) {
    const p = this.hands[h.id] ?? this.pointer(h.id, h.name), d = this.dpr, speed = Math.hypot(h.vx, h.vy)
    const still = h.kind === 'cross' || speed < 40, x = still ? Math.round(h.x * d) / d : h.x, y = still ? Math.round(h.y * d) / d : h.y
    p.root.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`
    if (h.kind !== p.kind) { p.kind = h.kind; p.root.dataset.kind = h.kind }
    if (h.on !== p.on) { p.on = h.on; p.root.style.opacity = h.on.toFixed(3) }
    const free = h.kind === 'arrow' ? 1 : 0, fast = free * clamp((speed - 700) / 2800), way = Math.atan2(h.vy, h.vx), wide = 1 + fast * 7, long = 1 + free * clamp(speed / 5200) * 0.3
    if (long > 1.002) {
      p.moves = true
      p.smear.style.transform = `rotate(${way.toFixed(4)}rad) scale(${wide.toFixed(3)},1)`
      p.inner.style.transform = `scale(${(long / wide).toFixed(4)},${(1 / Math.sqrt(long)).toFixed(4)}) rotate(${(-way).toFixed(4)}rad)`
    } else if (p.moves) { p.moves = false; p.smear.style.transform = 'none'; p.inner.style.transform = 'none' }
    const blur = Math.round(fast * 13) / 10; if (blur !== p.blur) { p.blur = blur; p.smear.style.filter = blur ? `blur(${blur}px)` : 'none' }
    const near = (h.size - 1) / 4, [tx, ty] = TILT[h.id], lean = free * clamp(h.vx * 0.0097, -22, 22)
    p.shape.style.transform = `${near > 0.002 ? `perspective(640px) rotateX(${(tx * near).toFixed(2)}deg) rotateY(${(ty * near).toFixed(2)}deg) ` : ''}rotate(${lean.toFixed(2)}deg) scale(${h.size.toFixed(3)})`
    const name = Math.round(clamp((1.4 - h.size) / 0.3) * clamp((2200 - speed) / 900) * 50) / 50; if (name !== p.name) { p.name = name; p.tag.style.opacity = String(name) }
  }

  clear() { this.boxes = {}; this.hands = {}; this.host.replaceChildren(); this.below.replaceChildren() }
}
