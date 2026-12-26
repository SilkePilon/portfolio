import type { Accent } from '@/lib/accents'
import { Marks } from '../pole/marks'
import { part, type Rect, type Who } from '../pole/opening'
import { home, type HomeLay } from './home-plan'
import { box, clicks, div, lettered, px, rect, shown, union, wide, type Lines } from './text'

type Group = { el: HTMLElement; at: number; copy: HTMLElement | null; ready: boolean }
type Block = { el: HTMLElement; text: Lines; tiles: Group[]; bars: { el: HTMLElement; x: number; y: number; w: number }[] }
const BRING: Record<string, Who> = { Kotlin: 'extra', Kubernetes: 'extra', Linux: 'extra' }
const WORDS = { me: 'Rust', signal: 'TypeScript', contact: 'plastic' } as const

export class HomeBuild {
  over: Promise<void>
  private lay: HomeLay; private marks: Marks; private hands: HTMLElement; private under: HTMLElement; private caret: HTMLElement; private raf = 0; private ended = false; private end: () => void = () => {}
  private head: Block[]; private about: Block[] = []; private stack: Block[] = []; private words: Partial<Record<keyof typeof WORDS, HTMLElement>> = {}; private ask: HTMLElement | null; private feet: HTMLElement | null; private tick: ReturnType<typeof clicks>; private carried: Group[] = []; private landed = 0

  constructor(private page: HTMLElement, host: HTMLElement, below: HTMLElement, private o: { accent: Accent; sound: (n: string, a?: number) => void }) {
    document.documentElement.dataset.build = 'home'; this.over = new Promise(r => { this.end = r }); this.tick = clicks(o.sound)
    this.under = div('build-layer', below); this.hands = div('build-layer', host); const pile = div('build-layer', this.hands); this.caret = div('build-caret', this.hands); this.marks = new Marks(this.hands, this.under, o.accent)
    const one = (q: string) => page.querySelector<HTMLElement>(q)!, inside = (e: HTMLElement) => { const b = box(e); return b.top < innerHeight - 30 && b.bottom > 0 }, h1 = one('h1')
    const blocks = (q: string, bars: boolean) => [...page.querySelectorAll<HTMLElement>(q)].filter(inside).map(e => this.block(e, bars)), around = (l: Block[]): Rect | null => { if (!l.length) return null; const r = union(l.map(b => ({ ...rect(b.el), w: Math.max(...b.text.ends) })), 12, 8); return { ...r, h: Math.min(r.h, innerHeight - 14 - r.y) } }
    this.head = [this.block(h1, false)]; this.about = blocks('.about .lines', true); this.stack = blocks('.stack .lines', true)
    this.ask = inside(one('.quick')) ? one('.quick') : null; this.feet = inside(one('.feet')) ? one('.feet') : null
    for (const e of h1.querySelectorAll('em')) for (const [id, w] of Object.entries(WORDS)) if (e.textContent === w) this.words[id as keyof typeof WORDS] = e
    const near = this.about.flatMap(b => b.tiles), far = this.stack.flatMap(b => b.tiles), seen = (g: Group) => { const b = box(g.el); return b.top > 0 && b.bottom < innerHeight }, logos: HomeLay['logos'] = []
    const take = (g: Group, who: Who) => { if (!seen(g)) return; g.copy = div('build-logo', pile); g.copy.style.zIndex = String(99 - this.carried.length); const c = g.el.cloneNode(true) as HTMLElement; c.style.setProperty('--size', getComputedStyle(g.el).getPropertyValue('--size')); g.copy.append(c); this.carried.push(g); logos.push({ who, rect: rect(g.el) }) }
    near.forEach((g, i) => take(g, i < 4 ? 'me' : i < 8 ? 'signal' : 'contact')); far.forEach(g => take(g, BRING[(g.el.firstElementChild as HTMLElement).dataset.name ?? ''] ?? 'contact'))
    const b = box(h1), { ends, line, lines, left } = this.head[0].text
    this.lay = {
      w: innerWidth, h: innerHeight, type: ends.map((x, i) => ({ x: b.left + x, y: b.top + lines[line[i]][0], h: lines[line[i]][1] - lines[line[i]][0] })), end: [b.left + left, 0], words: Object.fromEntries(Object.entries(this.words).map(([id, e]) => [id, rect(e)])),
      about: around(this.about), stack: around(this.stack), ask: this.ask && rect(this.ask), feet: this.feet && rect(this.feet), logos,
    }
  }
  private block(el: HTMLElement, bars: boolean): Block {
    const text = lettered(el), b = box(el), tiles = [...el.querySelectorAll<HTMLElement>('.tiles')].flatMap(t => { const r = document.createRange(); r.selectNodeContents(el); r.setEndBefore(t); return [{ el: t, at: r.toString().length, copy: null, ready: false }] })
    return { el, text, tiles, bars: bars ? text.lines.map(([t, u], i) => { const h = (u - t) * 0.5, e = div('build-bar', this.under); e.style.height = h + 'px'; return { el: e, x: b.left + text.left, y: b.top + (t + u - h) / 2, w: wide(text, i) } }) : [] }
  }
  private write(b: Block, n: number) { b.el.style.clipPath = shown(b.text, n); for (const g of b.tiles) { g.ready = n > g.at; if (g.ready && !g.copy && !g.el.dataset.in) g.el.dataset.in = 'pop' } }
  private fill(l: Block[], r: Rect | null, k: number, since: number) {
    let i = 0
    for (const b of l) {
      const a = since - i * 0.03; this.write(b, Math.round(part(a, 0, 0.5) * b.text.ends.length))
      for (const bar of b.bars) { const s = since - i++ * 0.03, gone = part(s, 0.02, 0.36), w = r && r.y + r.h * k > bar.y ? Math.max(0, Math.min(bar.w, r.x + r.w * k - bar.x)) : 0; bar.el.style.transform = px(bar.x + bar.w * gone, bar.y); bar.el.style.width = Math.max(0, w - bar.w * gone) + 'px' }
    }
  }
  at(t: number) {
    const s = home(t, this.lay); this.write(this.head[0], s.head); this.fill(this.about, this.lay.about, s.about, s.aboutText); this.fill(this.stack, this.lay.stack, s.stack, s.stackText)
    s.logos.forEach((l, i) => { const g = this.carried[i], c = g.copy!, over = l.down && g.ready; c.style.opacity = l.on && !over ? '1' : '0'; if (c.dataset.held !== String(l.held)) c.dataset.held = String(l.held); if (over) g.el.dataset.in ??= 'put'; else if (l.on) c.style.transform = `${px(l.x, l.y)} rotate(${l.lean.toFixed(2)}deg) scale(${l.size.toFixed(4)})` })
    if (s.landed > this.landed) this.o.sound('drop'); this.landed = s.landed
    for (const id in this.words) if (s.lit[id as keyof typeof WORDS]) this.words[id as keyof typeof WORDS]!.dataset.in = '1'
    if (this.ask) this.ask.style.clipPath = s.ask >= 1 ? 'none' : `inset(0 ${(1 - s.ask) * 100}% ${(1 - s.ask) * 100}% 0 round 23px)`
    if (this.feet) this.feet.style.transform = px(0, s.feet)
    this.caret.style.opacity = s.caret ? '1' : '0'; if (s.caret) this.caret.style.transform = `${px(s.caret.x, s.caret.y)} scale(1,${s.caret.h})`
    this.marks.draw(s); this.tick(s.hands, Math.ceil(s.head / 2)); return s.done
  }
  play() { let t0 = 0; const f = (n: number) => { if (this.ended) return; t0 ||= n; if (this.at((n - t0) / 1000)) this.stop(); else this.raf = requestAnimationFrame(f) }; this.at(0); this.raf = requestAnimationFrame(f); addEventListener('resize', this.quit) }
  private quit = () => this.stop()
  stop() {
    if (this.ended) return; this.ended = true; cancelAnimationFrame(this.raf); removeEventListener('resize', this.quit); const root = document.documentElement.dataset; if (root.build === 'home') delete root.build
    for (const b of [...this.head, ...this.about, ...this.stack]) { b.el.style.clipPath = ''; for (const t of b.tiles) delete t.el.dataset.in }
    for (const e of Object.values(this.words)) delete e.dataset.in; if (this.ask) this.ask.style.clipPath = ''; if (this.feet) this.feet.style.transform = ''
    this.hands.remove(); this.under.remove(); this.end()
  }
}
