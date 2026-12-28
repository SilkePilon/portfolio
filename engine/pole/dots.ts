import type { Health, Status, Track } from './part'

export class Dots {
  readonly px: Uint8Array
  constructor(readonly w: number, readonly h: number) { this.px = new Uint8Array(w * h) }
  clear() { this.px.fill(0); return this }
  put(x: number, y: number, v = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (v > this.px[i]) this.px[i] = v }
  box(x: number, y: number, w: number, h: number, v = 255) { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.put(x + a, y + b, v) }
  strip(s: Strip, x: number, y: number, v = 255, skip = 0, wide = s.w) {
    for (let a = 0; a < wide; a++) { const c = skip + a; if (c < 0 || c >= s.w) continue; for (let b = 0; b < s.h; b++) if (s.on[b * s.w + c]) this.put(x + a, y + b - s.top, v) }
  }
  wipe(a: Dots, b: Dots, p: number) {
    const { w, h, px } = this, soft = 5, line = p * (w + h + soft * 2) - soft
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, k = Math.min(1, Math.max(0, (line - x - (h - 1 - y)) / soft)); px[i] = Math.round(a.px[i] * (1 - k) + b.px[i] * k) }
    return this
  }
}

export type Strip = { w: number; h: number; top: number; on: Uint8Array }
type Glyph = { w: number; rows: string[] }

const read = (o: Record<string, string>) => new Map(Object.entries(o).map(([k, v]) => { const rows = v.split('/'); return [k, { w: Math.max(...rows.map(r => r.length)), rows }] as [string, Glyph] }))

const BIG = read({
  0: '.###./#...#/#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  1: '..#../.##../#.#../..#../..#../..#../..#../..#../#####',
  2: '.###./#...#/....#/....#/...#./..#../.#.../#..../#####',
  3: '.###./#...#/....#/....#/..##./....#/....#/#...#/.###.',
  4: '...#./..##./..##./.#.#./.#.#./#..#./#####/...#./...#.',
  5: '#####/#..../#..../####./....#/....#/....#/#...#/.###.',
  6: '..##./.#.../#..../####./#...#/#...#/#...#/#...#/.###.',
  7: '#####/....#/....#/...#./...#./..#../..#../..#../..#..',
  8: '.###./#...#/#...#/#...#/.###./#...#/#...#/#...#/.###.',
  9: '.###./#...#/#...#/#...#/#...#/.####/....#/...#./.##..',
  '.': '../../../../../../../##/##',
  '/': '....#/....#/...#./...#./..#../.#.../.#.../#..../#....',
  k: '#..../#..../#..../#..#./#.#../##.../#.#../#..#./#...#',
  ' ': '...',
})

const SMALL = read({
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.', C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.', E: '####/#.../#.../###./#.../#.../####', F: '####/#.../#.../###./#.../#.../#...',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#', I: '###/.#./.#./.#./.#./.#./###',
  J: '..##/...#/...#/...#/...#/#..#/.##.', K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#.../#.../#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....', Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/.#.#./.#.#./.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/#.#.#/.#.#.', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./.#.#./..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  a: '..../..../.##./...#/.###/#..#/.###', b: '#.../#.../###./#..#/#..#/#..#/###.', c: '..../..../.##./#..#/#.../#..#/.##.',
  d: '...#/...#/.###/#..#/#..#/#..#/.###', e: '..../..../.##./#..#/####/#.../.###', f: '.##/#../###/#../#../#../#..',
  g: '..../..../.###/#..#/#..#/#..#/.###/...#/.##.', h: '#.../#.../###./#..#/#..#/#..#/#..#', i: '#/./#/#/#/#/#',
  j: '.#/../.#/.#/.#/.#/.#/.#/#.', k: '#.../#.../#..#/#.#./##../#.#./#..#', l: '#/#/#/#/#/#/#',
  m: '...../...../####./#.#.#/#.#.#/#.#.#/#.#.#', n: '..../..../###./#..#/#..#/#..#/#..#', o: '..../..../.##./#..#/#..#/#..#/.##.',
  p: '..../..../###./#..#/#..#/#..#/###./#.../#...', q: '..../..../.###/#..#/#..#/#..#/.###/...#/...#', r: '.../.../#.#/##./#../#../#..',
  s: '..../..../.###/#.../.##./...#/###.', t: '.#./.#./###/.#./.#./.#./.##', u: '..../..../#..#/#..#/#..#/#..#/.###',
  v: '...../...../#...#/#...#/.#.#./.#.#./..#..', w: '...../...../#...#/#...#/#.#.#/#.#.#/.#.#.', x: '...../...../#...#/.#.#./..#../.#.#./#...#',
  y: '..../..../#..#/#..#/#..#/#..#/.###/...#/.##.', z: '..../..../####/...#/.##./#.../####',
  0: '.##./#..#/#..#/#..#/#..#/#..#/.##.', 1: '..#./.##./..#./..#./..#./..#./.###', 2: '.##./#..#/...#/..#./.#../#.../####',
  3: '.##./#..#/...#/.##./...#/#..#/.##.', 4: '#..#/#..#/#..#/####/...#/...#/...#', 5: '####/#.../###./...#/...#/#..#/.##.',
  6: '.##./#..#/#.../###./#..#/#..#/.##.', 7: '####/...#/...#/..#./..#./.#../.#..', 8: '.##./#..#/#..#/.##./#..#/#..#/.##.', 9: '.##./#..#/#..#/.###/...#/#..#/.##.',
  ' ': '..', '.': '././././././#', ',': '../../../../../../.#/#.', ':': '././#/./././#', ';': '../../.#/../../.#/#.',
  '!': '#/#/#/#/#/./#', '?': '.##./#..#/...#/..#./..#./..../..#.', "'": '#/#', '"': '#.#/#.#', '-': '.../.../.../###', '_': '..../..../..../..../..../..../####',
  '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.', '[': '##/#./#./#./#./#./##', ']': '##/.#/.#/.#/.#/.#/##', '/': '..#/..#/.#./.#./.#./#../#..', '\\': '#../#../.#./.#./.#./..#/..#',
  '&': '.##../#..#./#..#./.##../#.#.#/#..#./.##.#', '+': '...../..#../..#../#####/..#../..#..', '*': '#.#/.#./#.#', '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', '=': '..../..../####/..../####',
  '%': '#..#/...#/..#./..#./.#../#.../#..#', '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.', '~': '...../...../.#..#/#.##.', '<': '.../..#/.#./#../.#./..#', '>': '.../#../.#./..#/.#./#..', '|': '#/#/#/#/#/#/#', '^': '.#./#.#', '$': '..#../.####/#.#../.###./..#.#/####./..#..', '€': '..###/.#.../####./.#.../####./.#.../..###',
  '·': './././#', '•': '../../##/##', '…': '...../...../...../...../...../...../#.#.#', '¿': '.#../..../.#../.#../#.../#..#/.##.', '¡': '#/./#/#/#/#/#', '°': '.#./#.#/.#.',
  ß: '.##./#..#/#..#/#.#./#..#/#..#/#.#.', ø: '..../..../.###/#.##/#..#/##.#/###.', Ø: '.####/#..##/#.#.#/#.#.#/#.#.#/##..#/####.', æ: '...../...../##.#./..#.#/.####/#.#../.#.##', Æ: '.####/#.#../#.#../#.###/###../#.#../#.###',
  œ: '...../...../.#.#./#.#.#/#.###/#.#../.#.##', Œ: '.####/#.#../#.#../#.###/#.#../#.#../.####', ł: '.#./.#./.##/.#./##./.#./.#.', Ł: '.#../.#../.##./.#../##../.#../.###', đ: '..#./.###/..#./.##./#.#./#.#./.##.', ı: '././#/#/#/#/#', '♪': '..#../..##./..#.#/..#../###../###..',
})

const MARKS: Record<string, string[]> = {
  '\u0300': ['.#.', '#..'], '\u0301': ['.#.', '..#'], '\u0302': ['#.#', '.#.'], '\u030c': ['.#.', '#.#'], '\u0303': ['#.#.', '.#.#'], '\u0308': ['#.#'], '\u030a': ['.#.', '#.#', '.#.'],
  '\u0304': ['###'], '\u0306': ['.#.', '#.#'], '\u0307': ['.#.'], '\u030b': ['#.#.', '.#.#'],
}
const SAME: Record<string, string> = { '\u2018': "'", '\u2019': "'", '\u201a': ',', '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2010': '-', '\u2011': '-', '\u00d7': 'x', '\u00a0': ' ', '\u00ab': '"', '\u00bb': '"', '`': "'", '\u00b4': "'", '\u266b': '\u266a', '\u00d0': 'D', '\u0110': 'D' }

const TOP = 4, TALL = 14

export function strip(text: string, font: 'small' | 'big' = 'small'): Strip {
  const set = font === 'big' ? BIG : SMALL, put: [number, number][] = [], right = new Int16Array(TALL).fill(-99)
  const signs = [...(font === 'big' ? text : text.normalize('NFD').replace(/\s+/g, ' '))]
  let edge = 0, last = 0, start = true, under: Glyph | undefined
  for (let n = 0; n < signs.length; n++) {
    const ch = signs[n], mark = MARKS[ch]
    if (mark && under) {
      const g = under, high = g.rows.findIndex(r => r.includes('#')), w = mark[0].length, x = last + Math.floor((g.w - w) / 2)
      mark.forEach((r, i) => { for (let k = 0; k < w; k++) if (r[k] === '#') put.push([x + k, TOP + high - 2 - i]) })
      continue
    }
    if (ch === '\u0327' && put.length) { put.push([last + 2, TOP + 7], [last + 1, TOP + 8]); continue }
    const g = set.get(ch === 'i' && MARKS[signs[n + 1]] ? 'ı' : SAME[ch] ?? ch)
    if (!g) continue
    under = g
    let x = start ? 0 : edge + 1
    if (!start && ch !== ' ') {
      let room = 99
      g.rows.forEach((r, i) => { const l = r.indexOf('#'); if (l >= 0) for (let k = -1; k <= 1; k++) room = Math.min(room, x + l - (right[TOP + i + k] ?? -99)) })
      if (room > 2 && room < 60 && font === 'small') x--
    }
    g.rows.forEach((r, i) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') { put.push([x + k, TOP + i]); right[TOP + i] = Math.max(right[TOP + i], x + k) } })
    last = x; edge = x + g.w; start = false
  }
  const min = put.reduce((a, p) => Math.min(a, p[0]), 0), w = Math.max(1, put.reduce((a, p) => Math.max(a, p[0]), 0) - min + 1), on = new Uint8Array(w * TALL)
  for (const [x, y] of put) if (y >= 0 && y < TALL) on[y * w + x - min] = 1
  return { w, h: TALL, top: TOP, on }
}

export const canWrite = (s: string) => { const l = [...s.normalize('NFD')].filter(c => !/[\s\u0300-\u036f]/.test(c)); return l.length > 0 && l.filter(c => SMALL.has(SAME[c] ?? c)).length >= l.length * 0.7 }

export type Look = { t: number; dt: number; over: boolean; calm: boolean }
export type Program = (d: Dots, s: Look) => void

const N = 38
export const ease = (p: number) => { p = Math.min(1, Math.max(0, p)); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 }

function turn(rest: Program, over: Program, wants: (s: Look) => boolean, time = 0.5): Program {
  const a = new Dots(N, N), b = new Dots(N, N)
  let p = 0
  return (d, s) => {
    const to = wants(s) ? 1 : 0
    p = s.calm ? to : Math.min(1, Math.max(0, p + (to ? 1 : -1) * s.dt / time))
    if (p < 1) rest(a.clear(), s)
    if (p > 0) over(b.clear(), s)
    d.wipe(a, b, ease(p))
  }
}

const X0 = 6, Y0 = 18, LOW = 19

function idle(d: Dots, s: Look, y: number) {
  const x = s.calm ? 12 : ((s.t * 7) % 40) - 7
  for (let i = 0; i < 13; i++) { const near = Math.max(0, 1 - Math.abs(i * 2 - x) / 2.2); d.put(X0 + i * 2, y - (near > 0.5 ? 1 : 0), Math.round(96 + 159 * near)) }
}

function ticker(words: string) {
  const art = strip(words)
  let short = words, cutArt = art, went = 0
  while (cutArt.w > 28 && short.length > 2) { short = short.includes(' ') ? short.slice(0, short.lastIndexOf(' ')) : short.slice(0, -1); cutArt = strip(short + (short.includes(' ') || words.startsWith(short + ' ') ? '' : '…')) }
  const run = art.w + 14
  return (d: Dots, s: Look, y: number, v = 255, still = s.calm) => {
    if (still) return d.strip(cutArt, Math.min(X0 + Math.round((26 - cutArt.w) / 2), 31 - cutArt.w), y, v)
    went += s.dt
    const off = Math.floor(went * 12) - 24
    for (const o of [off, off - run]) for (let a = 0; a < N; a++) { const c = o + a; if (c >= 0 && c < art.w) for (let b = 0; b < art.h; b++) if (art.on[b * art.w + c]) d.put(a, y + b - art.top, v * Math.min(1, (a + 1) / 4, (N - a) / 4)) }
    if (off >= run) went -= run / 12
  }
}

const SHAPES: Record<Health, string[]> = {
  up: '.............##/............###/...........###./..........###../##.......###.../###.....###..../.###...###...../..###.###....../...#####......./....###......../.....#.........'.split('/'),
  down: '##.......##/###.....###/.###...###./..###.###../...#####.../....###..../...#####.../..###.###../.###...###./###.....###/##.......##'.split('/'),
  degraded: '###/###/###/###/###/###/###/.../.../###/###'.split('/'),
  maintenance: '......#....../.....###...../.....###...../............./....#####..../...#######.../...#######.../............./..#########../..#########../#############'.split('/'),
  unknown: '.#####./##...##/##...##/.....##/....##./...##../...##../...##../......./...##../...##..'.split('/'),
}

const SHORT: Record<Health, string> = { up: 'up', down: 'down', degraded: 'issues', maintenance: 'paused', unknown: '' }

export function health(now: Status | null): Program {
  if (!now) return (d, s) => idle(d, s, Y0)
  const shape = SHAPES[now.health], left = LOW - Math.floor(shape[0].length / 2), fine = now.health === 'up', bad = now.health === 'down' || now.health === 'degraded'
  const n = now.sites.length, up = now.sites.filter(s => s.health === 'up').length, count = strip(`${up}/${n}`, 'big'), word = strip('up'), say = ticker(now.title), short = strip(SHORT[now.health])
  const step = n > 9 ? 2 : 3, row = now.sites.slice(0, 13), from = LOW - Math.floor((row.length * step - 1) / 2)
  const mark = (d: Dots, s: Look, y: number) => {
    const sweep = (s.t % 6) * 16 - 12, beat = bad && !s.calm ? 185 + 70 * Math.sin(s.t * 3.4) : fine && !s.calm ? 205 : 255
    shape.forEach((r, b) => { for (let a = 0; a < r.length; a++) if (r[a] === '#') d.put(left + a, y + b, Math.round(Math.min(255, beat + (fine && !s.calm ? Math.max(0, 1 - Math.abs(a - sweep) / 3) * 50 : 0)))) })
  }
  const rest: Program = (d, s) => {
    mark(d, s, Y0 - 9)
    if (fine) row.forEach((_, i) => d.box(from + i * step, Y0 + 8, step - 1, 2, 150)); else if (s.calm) d.strip(short, LOW - Math.floor(short.w / 2), Y0 + 6); else say(d, s, Y0 + 6)
  }
  if (now.health === 'unknown' || !n) return rest
  return turn(rest, d => { d.strip(count, LOW - Math.floor(count.w / 2), Y0 - 7); d.strip(word, LOW - Math.floor(word.w / 2), Y0 + 6, 215) }, s => s.over)
}

export function year(weeks: number[]): Program {
  const w = weeks.slice(-52), top = Math.max(1, ...w), sum = w.reduce((a, b) => a + b, 0)
  while (w.length < 52) w.unshift(0)
  const level = w.map(v => (v <= 0 ? 0 : Math.max(1, Math.ceil((4 * Math.log(1 + v)) / Math.log(1 + top)))))
  const light = [22, 64, 112, 176, 255], cells: [number, number][] = []
  ;[6, 8, 8, 8, 8, 8, 6].forEach((n, r) => { for (let i = 0; i < n; i++) cells.push([X0 + 1 + (i + (8 - n) / 2) * 3, Y0 - 9 + r * 3]) })
  const say = (n: number) => (n < 1000 ? String(Math.round(n)) : n < 9950 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n / 1000)}k`)
  const pairs = Array.from({ length: 26 }, (_, i) => w[i * 2] + w[i * 2 + 1]), high = Math.max(1, ...pairs)
  let grown = 0, seen = 0, shown = 0, word = '', art: Strip | undefined
  const squares: Program = (d, s) => {
    grown = s.calm ? 99 : grown + s.dt
    const sweep = ((s.t % 7) / 7) * 170 - 20
    for (let i = 0; i < 52; i++) {
      const k = Math.min(1, Math.max(0, (grown - i * 0.022) / 0.2)); if (k <= 0) continue
      const [x, y] = cells[i], glow = s.calm ? 0 : Math.max(0, 1 - Math.abs(x + y * 0.6 - sweep) / 5)
      let v = light[level[i]] * k + glow * (level[i] ? 62 : 20)
      if (i === 51 && !s.calm) v = 150 + 105 * Math.sin(s.t * 2.4)
      d.box(x, y, 2, 2, Math.min(255, Math.max(0, Math.round(v / 12) * 12)))
    }
  }
  const total: Program = (d, s) => {
    if (s.t - seen > 0.2) shown = 0
    seen = s.t; shown = s.calm ? 9 : shown + s.dt
    const p = 1 - Math.pow(1 - Math.min(1, shown / 1.1), 3), text = say(sum * p)
    if (text !== word) art = strip(word = text, 'big')
    if (art) d.strip(art, X0 + Math.round((25 - art.w) / 2), Y0 - 9)
    for (let i = 0; i < 26; i++) { const h = Math.round(1 + 6 * Math.sqrt(pairs[i] / high) * Math.min(1, Math.max(0, p * 1.6 - i / 44))); for (let b = 0; b < h; b++) d.put(LOW - 13 + i, Y0 + 9 - b, b === h - 1 ? 255 : 120) }
  }
  return turn(squares, total, s => s.over || (!s.calm && sum > 0 && s.t % 13 > 9))
}

export function music(track: Track | null): Program {
  const say = ticker(track ? [track.title, track.artist].find(s => s && canWrite(s)) ?? 'Now playing' : 'Nothing playing'), bars = new Float32Array(7).fill(1)
  let time = '', timeArt: Strip | undefined
  const title = (d: Dots, s: Look, y: number, v = 255) => say(d, s, y, v, s.calm || (!!track && !track.playing))
  const rest: Program = (d, s) => {
    if (!track) return idle(d, s, Y0)
    title(d, s, Y0 - 8)
    if (!track.playing) { const v = s.calm ? 255 : Math.round(170 + 85 * Math.sin(s.t * 1.8)); d.box(LOW - 4, Y0 + 3, 2, 6, v); d.box(LOW + 1, Y0 + 3, 2, 6, v); return }
    for (let i = 0; i < 7; i++) {
      const u = s.t * (3.1 + (i * 37 % 11) * 0.17) + i * 1.9, want = s.calm ? 2 + (i * 5) % 4 : 1.2 + 4.8 * Math.pow(0.5 + 0.5 * Math.sin(u) * Math.cos(u * 0.43 + i), 1.2)
      bars[i] += (want - bars[i]) * Math.min(1, s.dt * 14)
      const h = Math.round(bars[i]); for (let b = 0; b < h; b++) d.box(LOW - 10 + i * 3, Y0 + 8 - b, 2, 1, b === h - 1 ? 255 : 150)
    }
  }
  const over: Program = (d, s) => {
    if (!track) { title(d, s, Y0 - 6, 220); idle(d, s, Y0 + 5); return }
    title(d, s, Y0 - 10)
    const past = !track.playing && !track.progress, ms = past ? track.length : Math.min(track.length, Math.max(0, track.progress + (track.playing ? Date.now() - track.at : 0))), p = track.length > 0 ? ms / track.length : 0, head = Math.round(p * 25)
    for (let i = 0; i < 26; i++) d.box(X0 + i, Y0, 1, 2, i <= head ? 255 : 48)
    const text = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
    if (text !== time) timeArt = strip(time = text)
    if (timeArt) d.strip(timeArt, LOW - Math.round(timeArt.w / 2), Y0 + 4, 215)
  }
  return turn(rest, over, s => s.over)
}
