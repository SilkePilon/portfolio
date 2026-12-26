import type { Accent } from '@/lib/accents'
import { Marks } from '../pole/marks'
import type { Rows } from '../rows'
import { box, clicks, div, lettered, px, rect, shown, type Lines } from './text'
import { work, written, type WorkLay } from './work-plan'

const HOLD = 46, EDGE = 22

export class WorkBuild {
  private lay: WorkLay; private marks: Marks; private hands: HTMLElement; private under: HTMLElement; private caret: HTMLElement; private ended = false; private tick: ReturnType<typeof clicks>
  private head: { el: HTMLElement; text: Lines }; private rows: { el: HTMLElement; text: Lines }[][]; private nav: HTMLElement

  constructor(page: HTMLElement, host: HTMLElement, private strips: Rows, private pulled: number[], private o: { accent: Accent; sound: (n: string, a?: number) => void; done: () => void }) {
    document.documentElement.dataset.build = 'work'; this.tick = clicks(o.sound); this.under = div('build-layer', host); this.hands = div('build-layer', host); this.caret = div('build-caret', this.hands); this.marks = new Marks(this.hands, this.under, o.accent)
    const read = (el: HTMLElement) => ({ el, text: lettered(el) }), h1 = page.querySelector('h1')!, all = [...page.querySelectorAll<HTMLElement>('.row')]
    this.head = read(h1); this.nav = page.querySelector('nav')!; this.rows = all.filter(r => { const b = box(r); return b.height > 0 && b.top < innerHeight }).map(r => [...r.querySelectorAll<HTMLElement>('h2, h2 + p')].map(read))
    const b = box(h1), { ends, line, lines, left } = this.head.text, nav = rect(this.nav)
    this.lay = {
      w: innerWidth, h: innerHeight, type: ends.map((x, i) => ({ x: b.left + x, y: b.top + lines[line[i]][0], h: lines[line[i]][1] - lines[line[i]][0] })), end: [b.left + left, 0],
      strips: pulled.map(i => { const s = rect(all[i].querySelector<HTMLElement>('.strip')!), hand = (left: number) => s.x + strips.shown(i, left + HOLD); return { y: s.y + s.h / 2, from: strips.edge(i, EDGE) - HOLD, to: strips.home(i), hand } }),
      nav: nav.w ? { x: nav.x - 12, y: nav.y - 10, w: nav.w + 24, h: nav.h + 20 } : null,
    }
  }
  at(t: number) {
    const s = work(t, this.lay), f = this.lay.nav; this.head.el.style.clipPath = shown(this.head.text, s.head)
    this.rows.forEach((l, i) => { const k = written(t, i), all = l.reduce((n, e) => n + e.text.ends.length, 0); let n = Math.round(k * all); for (const e of l) { e.el.style.clipPath = shown(e.text, n); n -= e.text.ends.length } })
    s.strips.forEach((left, k) => this.strips.carry(this.pulled[k], left)); if (f) this.nav.style.clipPath = s.nav >= 1 ? 'none' : `inset(-10px ${(f.w * (1 - s.nav) - 12).toFixed(1)}px ${(f.h * (1 - s.nav) - 10).toFixed(1)}px -12px)`
    this.caret.style.opacity = s.caret ? '1' : '0'; if (s.caret) this.caret.style.transform = `${px(s.caret.x, s.caret.y)} scale(1,${s.caret.h})`
    this.marks.draw(s); this.tick(s.hands, s.head); return s.done
  }
  play() { let t0 = 0; this.at(0); this.strips.lead = n => { t0 ||= n; if (this.at((n - t0) / 1000)) this.stop() }; addEventListener('resize', this.quit) }
  private quit = () => this.stop()
  stop() {
    if (this.ended) return; this.ended = true; this.strips.lead = null; removeEventListener('resize', this.quit)
    for (const e of [this.head.el, this.nav, ...this.rows.flat().map(r => r.el)]) e.style.clipPath = ''
    this.hands.remove(); this.under.remove(); this.o.done()
  }
}
