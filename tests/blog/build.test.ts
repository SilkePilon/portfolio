import { expect, test } from 'vitest'
import { assemble, BUILD, RETURN, TURN, turnBack, turnPage, type Lay } from '@/engine/blog/assemble'
import { HOME, home, type HomeLay } from '@/engine/build/home-plan'
import { WORK, work, written, type WorkLay } from '@/engine/build/work-plan'
import { shown } from '@/engine/build/text'
import { fitted } from '@/engine/pole/me/titles'
import { actionsOf, say } from '@/lib/ai/actions'
import { pageOf } from '@/lib/site'

const r = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })
const lay: Lay = { w: 1440, h: 900, phone: false, paper: 1037, back: r(75, 87, 36, 36), head: { x: 135, y: 87, h: 41, ends: [18, 26, 44, 63] }, feed: { x: 135, y: 820, h: 21, ends: [9, 18, 28, 32, 38, 46, 54, 62] }, list: r(121, 188, 442, 336), spare: r(125, 280, 385, 244), dates: r(690, 188, 156, 41), slide: 110, bench: r(1070, 330, 350, 250), bird: r(1280, 300, 103, 77) }
const bare: Lay = { ...lay, phone: true, feed: null, list: null, spare: null, dates: null, bench: null, bird: null, slide: 0 }
const type = Array.from({ length: 70 }, (_, i) => ({ x: 80 + (i % 35) * 14, y: i < 35 ? 70 : 111, h: 41 }))
const front: HomeLay = { w: 1440, h: 900, type, end: [75, 0], words: { me: r(212, 111, 62, 41), signal: r(290, 111, 150, 41), contact: r(505, 111, 90, 41) }, about: r(63, 180, 478, 333), stack: r(63, 555, 476, 137), ask: r(75, 720, 462, 46), feet: r(65, 800, 240, 40), logos: (['me', 'me', 'me', 'me', 'signal', 'signal', 'signal', 'signal', 'contact', 'contact', 'contact', 'extra', 'contact', 'extra', 'extra'] as const).map((who, i) => ({ who, rect: r(90 + (i % 4) * 110, 220 + i * 28, i % 5 ? 26 : 71, 26) })) }
const small: HomeLay = { ...front, w: 390, h: 844, words: {}, about: null, stack: null, ask: null, feet: null, logos: [] }

const broken = (v: unknown): boolean => (typeof v === 'number' ? Number.isNaN(v) : !!v && typeof v === 'object' && Object.values(v).some(broken))
const plays = [['blog', assemble, BUILD.end], ['post', turnPage, TURN.end], ['back', turnBack, RETURN.end]] as const
test.each(plays)('%s ends with everything in place and no cursors', (_, run, end) => {
  for (const l of [lay, bare]) {
    if (run === turnPage && !l.list) continue
    const s = run(end, l)
    expect(s.done).toBe(true); expect(s.hands).toEqual([]); expect(s.frames).toEqual([]); expect(s.caret).toBeNull()
    expect(s.head).toMatchObject({ size: 1, wrong: false }); expect(s.head.n).toBeGreaterThanOrEqual(l.head.ends.length); expect(s.slide).toBeCloseTo(0, 1); expect(s.paper).toBeCloseTo(l.paper, 0)
    expect(s.bench.size).toBeCloseTo(1, 3); expect(s.bench.x).toBeCloseTo(0, 1); expect(s.bird.y).toBeCloseTo(0, 1)
  }
})
test.each(plays)('%s never shows a number that is not one', (_, run, end) => {
  for (const l of [lay, bare]) { if (run === turnPage && !l.list) continue; for (let t = 0; t <= end; t += 1 / 60) expect(broken(run(t, l))).toBe(false) }
})
test('going back keeps what was already there', () => {
  for (let t = 0; t <= RETURN.end; t += 0.05) { const s = turnBack(t, lay); expect(s.paper).toBe(lay.paper); expect(s.back).toEqual({ x: 0, y: 0, size: 1 }); expect(s.bench).toEqual({ x: 0, y: 0, size: 1 }); expect(s.bird.on).toBe(true); expect(s.feed).toBeGreaterThan(8) }
})
test('the front page ends with all of its text', () => {
  for (const l of [front, small, { ...front, stack: null, ask: null, feet: null, logos: front.logos.slice(0, 9) }]) {
    const { end } = home(0, l), s = home(end, l); expect(end).toBeGreaterThanOrEqual(HOME.end); expect(end).toBeLessThan(5.1); expect(s.done).toBe(true); expect(s.hands).toEqual([]); expect(s.frames).toEqual([]); expect(s.caret).toBeNull(); expect(s.head).toBe(type.length); expect(s.logos.every(g => g.on && g.down)).toBe(true); s.logos.forEach((g, i) => { expect(g).toMatchObject({ x: l.logos[i].rect.x, y: l.logos[i].rect.y, lean: 0 }); expect(g.size).toBeCloseTo(1, 2) }); expect(s.about).toBe(1); expect(s.stack).toBe(1); expect(s.ask).toBe(1)
    expect(Math.min(s.aboutText, s.stackText)).toBeGreaterThan(1); expect(s.lit).toEqual({ me: true, signal: true, contact: true }); expect(s.feet).toBeCloseTo(0, 1)
    for (let t = 0; t <= end; t += 1 / 60) { const f = home(t, l); expect(broken(f)).toBe(false); for (const h of f.hands) expect(Number.isFinite(h.x + h.y + h.size)).toBe(true) }
  }
})
test('a logo goes with its cursor until it lands, at a pace you can follow', () => {
  for (const [i, { who, rect }] of front.logos.entries()) {
    let was = home(0, front).logos[i], fast = 0
    for (let t = 0; t <= home(0, front).end; t += 1 / 240) {
      const s = home(t, front), g = s.logos[i], h = s.hands.find(h => h.id === who)
      if (g.on && was.on) fast = Math.max(fast, Math.hypot(g.x - was.x, g.y - was.y) * 240); if (g.on && !was.on) expect(g.x < -rect.w || g.y < -rect.h || g.y > front.h).toBe(true)
      if (g.on && g.held) expect(h?.kind).toBe('grab'); was = g
    }
    expect(was.down).toBe(true); expect(fast).toBeLessThan(2400)
  }
})
test('the work page ends with its strips, list and text in place', () => {
  const strip = { y: 400, from: 960, to: 75, hand: (x: number) => Math.min(1015, x + 46) }, full: WorkLay = { w: 1440, h: 900, type: type.slice(0, 17), end: [135, 0], strips: [strip, { ...strip, y: 760 }], nav: r(1080, 480, 340, 300) }
  for (const l of [full, { ...full, strips: [strip], nav: null }, { ...full, strips: [], nav: null }]) {
    const s = work(WORK.end, l); expect(s.done).toBe(true); expect(s.hands).toEqual([]); expect(s.frames).toEqual([]); expect(s.caret).toBeNull(); expect(s.head).toBe(17); expect(s.strips).toEqual(l.strips.map(() => 75)); expect(s.nav).toBe(1)
    for (let t = 0; t <= WORK.end; t += 1 / 60) expect(broken(work(t, l))).toBe(false)
  }
  expect(work(0, full).strips[0]).toBeGreaterThan(strip.from); expect([0, 1, 2].map(i => written(WORK.end, i))).toEqual([1, 1, 1])
  for (let t = WORK.strips[0].grab; t < WORK.strips[0].drop; t += 0.02) { const s = work(t, full), h = s.hands.find(h => h.id === 'me')!; expect(h.kind).toBe('grab'); expect(h.x).toBeCloseTo(strip.hand(s.strips[0]), 5) }
})
test('text shows letter by letter over its lines', () => {
  const l = { ends: [10, 20, 9], line: [0, 0, 1], lines: [[0, 20], [20, 40]] as [number, number][], left: 0 }
  expect(shown(l, 0)).toBe('inset(100%)'); expect(shown(l, 1)).toContain('10px 0px, 10px 20px'); expect(shown(l, 2)).toContain('20px 0px, 20px 20px'); expect(shown(l, 3)).toBe('none')
})
test('titles fit on the flaps', () => {
  expect(fitted('Hello from a street pole', 10, 3)).toBe('HELLO FROMA STREET  POLE      ')
  expect(fitted('', 10, 3)).toBe(' '.repeat(30)); expect(fitted('Kubernetes-operators', 10, 3)).toHaveLength(30); expect(fitted('One two three four five six seven eight', 10, 3).trimEnd()).toMatch(/\.\.$/)
})
test('the Ask box can open the blog', () => {
  const none = { light: '', sound: '', open: '', scroll: '', language: '', kind: '', point: '' }
  expect(actionsOf({ ...none, open: 'blog', point: 'blog' })).toEqual([{ do: 'open', page: 'blog' }, { do: 'point', at: 'blog' }]); expect(say([{ do: 'open', page: 'blog' }])).toBe('Here is the blog.')
  expect(['/', '/work', '/blog', '/blog/a-post', '/blogger'].map(pageOf)).toEqual(['home', 'work', 'blog', 'blog', 'home'])
})
