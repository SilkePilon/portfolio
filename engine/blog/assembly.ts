import type { Accent } from '@/lib/accents'
import { Marks } from '../pole/marks'
import { part, type Rect } from '../pole/opening'
import { box, clicks, div, lettered, px, shown, union, wide, type Lines } from '../build/text'
import { assemble, turnBack, turnPage, type Lay, type Scene, type Word } from './assemble'
import type { Stage } from './stage'

type Row = { title: HTMLElement; sub: HTMLElement; date: HTMLElement }
type Bar = { el: HTMLElement; x: number; y: number; w: number; row: number; spare: number }
const SPARE = [[212, 372], [158, 318], [246, 344]], GAP = 34, STEP = 0.06

export class Assembly {
  private marks: Marks; private lay!: Lay; private raf = 0; private over = false; private text = new Map<HTMLElement, Lines>(); private bars: Bar[] = []; private rows: Row[]; private guides: HTMLElement[]
  private one: (name: string) => HTMLElement | null; private head: HTMLElement; private back: HTMLElement; private feed: HTMLElement | null; private article: HTMLElement | null
  private hands: HTMLElement; private under: HTMLElement; private caret: HTMLElement; private wash: HTMLElement; private wrong: HTMLElement
  private tick: ReturnType<typeof clicks>; private flew = NaN

  constructor(private page: HTMLElement, private paper: HTMLElement, host: HTMLElement, below: HTMLElement, private o: { way: 'full' | 'post' | 'back'; stage: Stage | null; accent: Accent; sound: (name: string, n?: number) => void; done: () => void }) {
    this.tick = clicks(o.sound); this.one = name => page.querySelector<HTMLElement>(`[data-b='${name}']`); this.head = this.one('head')!; this.back = this.one('back')!; this.feed = this.one('feed'); this.article = this.one('article')
    this.rows = [...page.querySelectorAll<HTMLElement>("[data-b='row']")].map(r => ({ title: r.querySelector('b')!, sub: r.querySelector('span')!, date: r.querySelector('time')! })).filter(r => box(r.title).top < innerHeight)
    this.under = div('build-layer', below); this.wash = div('build-wash', this.under); this.hands = div('build-layer', host); this.wrong = div('build-wrong', this.hands); this.caret = div('build-caret', this.hands); this.guides = [0, 1].map(() => div('build-guide', this.under))
    this.measure(); this.marks = new Marks(this.hands, this.under, o.accent)
  }

  private word(el: HTMLElement): Word { const b = box(el), l = this.read(el); return { x: b.left, y: b.top + l.lines[0][0], h: l.lines[0][1] - l.lines[0][0], ends: l.ends } }
  private read(el: HTMLElement) { let l = this.text.get(el); if (!l) this.text.set(el, (l = lettered(el))); return l }
  private bar(x: number, y: number, w: number, h: number, row: number, spare = -1) { const el = div('build-bar', this.under); el.style.height = h + 'px'; this.bars.push({ el, x, y, w, row, spare }) }

  private measure() {
    const { rows, article } = this, tight = (e: HTMLElement): Rect => { const b = box(e); return { x: b.left, y: b.top, w: Math.max(...this.read(e).ends), h: b.height } }, b = box(this.back), art = article && box(article), phone = innerWidth <= 820
    const stage = this.o.stage?.canvas.isConnected ? this.o.stage : null, at = stage && box(stage.canvas), on = (r: Rect): Rect => ({ ...r, x: r.x + at!.left, y: r.y + at!.top }), spare: Rect[] = []
    for (const r of rows) for (const e of [r.title, r.sub]) { const q = box(e), l = this.read(e); l.lines.forEach(([t, u], i) => { const h = (u - t) * 0.5; this.bar(q.left + l.left, q.top + (t + u - h) / 2, wide(l, i), h, rows.indexOf(r)) }) }
    if (rows.length) {
      const first = tight(rows[0].title), sub = tight(rows[0].sub), high = sub.y + this.read(rows[0].sub).lines[0][1] - first.y, last = rows[rows.length - 1], low = Math.max(box(last.sub).bottom, box(last.date).bottom), limit = Math.min(this.feed ? box(this.feed).top : innerHeight, phone && at ? at.top : innerHeight) - 30
      if (this.full) SPARE.slice(0, Math.max(0, 4 - rows.length)).forEach(([a, c], i) => {
        const y = low + GAP + i * (high + GAP); if (y + high > limit) return
        const long = (v: number) => Math.min(v, innerWidth - first.x * 2), row = rows.length + i; this.bar(first.x, y + 6, long(a), 11, row, i); this.bar(first.x, y + sub.y - first.y + 7, long(c), 11, row, i); spare.push({ x: first.x, y, w: long(c), h: high })
      })
    }
    const listed = rows.flatMap(r => [tight(r.title), tight(r.sub)]), dates = rows.map(r => tight(r.date)), beside = rows.length > 0 && dates[0].x > listed[0].x + listed[0].w
    this.lay = {
      w: innerWidth, h: innerHeight, phone, paper: box(this.paper).right, back: { x: b.left, y: b.top, w: b.width, h: b.height }, head: this.word(this.head), feed: this.feed ? this.word(this.feed) : null,
      list: art ? { x: art.left - 14, y: art.top - 12, w: art.width + 28, h: Math.min(art.bottom, innerHeight - 40) - art.top + 12 } : rows.length ? union([...listed, ...spare], 14, 12) : null,
      spare: spare.length ? union(spare, 10, 8) : null, dates: dates.length && !art ? union(dates, 10, 8) : null, slide: this.full && beside ? Math.min(190, (dates[0].x - listed[0].x - Math.max(...listed.map(r => r.w))) * 0.8) : 0,
      bench: stage && at?.width ? on(stage.of('seat')) : null, bird: stage && at?.width ? on(stage.of('bird')) : null,
    }
    if (this.lay.slide < 40) this.lay.slide = 0
    const s = getComputedStyle(this.head); this.wrong.textContent = 'b'; Object.assign(this.wrong.style, { font: s.font, letterSpacing: s.letterSpacing, color: s.color, lineHeight: this.lay.head.h + 'px' })
  }

  at(t: number) { const s = (this.o.way === 'full' ? assemble : this.o.way === 'back' ? turnBack : turnPage)(t, this.lay); this.show(s); return s.done }
  private clip(e: HTMLElement, n: number) { e.style.clipPath = shown(this.read(e), n) }

  private show(s: Scene) {
    const { lay, head } = this, share = (e: HTMLElement, k: number) => Math.round(k * this.read(e).ends.length)
    if (this.full) {
      this.paper.style.transform = px(s.paper - lay.paper, 0); this.back.style.transform = `${px(s.back.x, s.back.y)} scale(${s.back.size.toFixed(3)})`
      if (lay.bench) { const c = this.o.stage!.canvas, q = lay.bench, off = this.off ??= { x: c.getBoundingClientRect().left, y: c.getBoundingClientRect().top }, k = 1 - s.bench.size; c.style.transform = `${px(s.bench.x + (q.x + q.w - off.x) * k, s.bench.y + (q.y + q.h - off.y) * k)} scale(${s.bench.size.toFixed(4)})` }
      if (lay.bird) { const now = s.bird.on ? s.bird.x + s.bird.y * 9973 : -1; if (now !== this.flew) { this.flew = now; this.o.stage!.carry(s.bird.x, s.bird.y, s.bird.on, s.bird.lean) } }
    }
    const z = s.head.size, ends = lay.head.ends; head.style.transform = z === 1 ? '' : `scale(${z.toFixed(4)})`; this.clip(head, s.head.wrong ? Math.min(3, s.head.n) : s.head.n)
    this.wrong.style.opacity = s.head.wrong && s.head.n > 3 ? '1' : '0'; if (s.head.wrong) this.wrong.style.transform = `${px(lay.head.x + ends[2] * z, lay.head.y)} scale(${z.toFixed(4)})`
    this.wash.style.opacity = s.head.picked ? '1' : '0'; if (s.head.picked) { const w = (ends[3] - ends[2] + 2) * z * s.head.picked; this.wash.style.transform = `${px(lay.head.x + (ends[3] + 1) * z - w, lay.head.y)} scale(${w},${lay.head.h * z})` }

    if (this.article) { const q = box(this.article), f = lay.list!; this.article.style.clipPath = s.bars >= 1 ? 'none' : `inset(-20px ${Math.max(0, q.width - (f.x - q.left + f.w * s.bars))}px ${Math.max(0, q.height - (f.y - q.top + f.h * s.bars))}px -20px)` }
    else this.rows.forEach((r, i) => {
      const a = s.rows - i * STEP, slide = lay.slide ? px(-s.slide, 0) : ''
      this.clip(r.title, share(r.title, part(a, 0, 0.3))); this.clip(r.sub, share(r.sub, part(a, 0.1, 0.52))); this.clip(r.date, share(r.date, part(s.dates - i * STEP, 0, 0.26))); r.date.style.transform = slide
    })
    const f = lay.list, m = lay.spare
    if (f) for (const b of this.bars) {
      const far = f.x + f.w * s.bars, w = f.y + f.h * s.bars > b.y ? Math.max(0, Math.min(b.w, far - b.x)) : 0
      if (b.spare < 0) { const gone = part(s.rows - b.row * STEP, 0.04, 0.4); b.el.style.transform = px(b.x + b.w * gone, b.y); b.el.style.width = Math.max(0, w - b.w * gone) + 'px'; continue }
      const gone = part(s.spare.gone - b.spare * 0.07, 0, 0.13); b.el.style.transform = `${px(b.x, b.y)} scale(${1 - gone * 0.08})`; b.el.style.width = w + 'px'; b.el.style.opacity = String(1 - gone); b.el.dataset.on = String(!!m && s.spare.picked > 0 && m.y + m.h * s.spare.picked > b.y)
    }
    if (this.feed) this.clip(this.feed, s.feed)
    this.guides.forEach((g, i) => { const l = s.guides[i]; g.style.opacity = l ? String(l.on) : '0'; if (l) { g.style.transform = px(Math.round(l.x), Math.round(l.y)); g.style.width = (l.w || 1) + 'px'; g.style.height = (l.h || 1) + 'px' } })
    this.caret.style.opacity = s.caret ? '1' : '0'; if (s.caret) this.caret.style.transform = `${px(s.caret.x, s.caret.y)} scale(1,${s.caret.h})`
    this.marks.draw(s); this.tick(s.hands, s.head.n + (this.full ? Math.min(20, s.feed) + (s.head.wrong ? 0 : 1) : 0))
  }
  private get full() { return this.o.way === 'full' }
  private off: { x: number; y: number } | null = null

  play() { let t0 = 0; const f = (n: number) => { if (this.over) return; t0 ||= n; if (this.at((n - t0) / 1000)) this.stop(); else this.raf = requestAnimationFrame(f) }; this.at(0); this.raf = requestAnimationFrame(f); addEventListener('resize', this.quit) }
  private quit = () => this.stop()
  stop() {
    if (this.over) return; this.over = true; cancelAnimationFrame(this.raf); removeEventListener('resize', this.quit)
    for (const e of [this.paper, this.back, this.head, this.feed, this.article, this.o.stage?.canvas, ...this.rows.flatMap(r => [r.title, r.sub, r.date])]) if (e) { e.style.transform = ''; e.style.clipPath = '' }
    if (this.full) this.o.stage?.settle()
    this.hands.remove(); this.under.remove(); this.o.done()
  }
}
