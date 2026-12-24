type C = CanvasRenderingContext2D

export const INK = '#17171a'
const HAIR = '#3a2620'
export const PAINT = {
  orange: '#ff7a1a', yellow: '#ffcf0a', red: '#ea2a1f', green: '#00a862', blue: '#2b4dff', black: '#17171a', cream: '#fff4d6', pink: '#ff7fb6', sky: '#7cc8ff', white: '#ffffff', grey: '#d9d9dd',
}
const SIGN = '"Overpass Variable", Overpass, sans-serif'

const path = (c: C, d: string, fill: string) => { c.fillStyle = fill; c.fill(new Path2D(d)) }
const line = (c: C, pts: number[][], w: number, color = INK) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke() }
const disc = (c: C, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
const rrect = (c: C, x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }

export function ranger(c: C) {
  c.fillStyle = PAINT.orange; c.fillRect(0, 0, 240, 240)
  path(c, 'M74 166 Q120 188 166 166 L181 181 Q160 199 131 201 L147 232 L121 220 L95 232 L109 201 Q80 199 59 181 Z', PAINT.blue)
  path(c, 'M66 173.5 Q92 190 120 190 Q148 190 174 173.5 L178 178 Q150 196 120 196 Q90 196 62 178 Z', '#ffffff')
  rrect(c, 111, 188, 18, 16, 5, PAINT.yellow)
  disc(c, 81, 134, 9, '#f6c9a6'); disc(c, 159, 134, 9, '#f6c9a6')
  path(c, 'M82 100 H158 V136 Q157 177 120 177 Q83 177 82 136 Z', '#ffe2c2')
  path(c, 'M78 98 H162 V127 Q158 131 155 126 L152 116 Q140 122 122 114 Q108 124 88 122 L85 128 Q80 131 78 126 Z', HAIR)
  disc(c, 94, 153, 7, '#ffab8c'); disc(c, 146, 153, 7, '#ffab8c')
  path(c, 'M80 90 C78 54 91 36 106 40 Q113 42 120 48 Q127 42 134 40 C149 36 162 54 160 90 Q120 80 80 90 Z', INK)
  path(c, 'M79.6 79 Q120 67 160.4 79 L160.6 90 Q120 79 79.6 90 Z', PAINT.yellow)
  path(c, 'M46 101 Q36 95 48 90 Q120 72 192 90 Q204 95 194 101 Q187 108 174 106 Q120 95 66 106 Q53 108 46 101 Z', INK)
}

export function digger(c: C, t = 0) {
  c.fillStyle = PAINT.yellow; c.fillRect(0, 0, 260, 226)
  const u = Math.min(1, Math.max(0, t)), swing = Math.sin(u * Math.PI) ** 1.4, a = -swing * 0.7
  c.save(); c.translate(-26, -44); c.scale(1.2, 1.2)
  const G = 209, sx = 112 - swing * 7, sy = 122 - swing * 6
  line(c, [[98, 160], [82, 181], [75, G - 7]], 14); line(c, [[98, 160], [117, 178], [115, G - 7]], 14)
  line(c, [[98, 158], [sx, sy + 5]], 21)
  disc(c, sx + 14, sy - 23, 12.8, INK)
  const cube = (x: number, y: number, s: number, r: number) => { c.save(); c.translate(x, y); c.rotate(r); rrect(c, -s / 2, -s / 2, s, s, 2.8, INK); c.restore() }
  for (const [x, y] of [[190, 0], [210, 0], [200, 1]]) cube(x, G - 9.5 - y * 20, 18, 0)
  const px = 134, py = 152 - swing * 12
  c.save(); c.translate(px, py); c.rotate(a)
  line(c, [[-24, -20], [25, 21]], 6.2)
  path(c, 'M16 23 L28 10 Q42 17 45 34 Q28 37 16 23 Z', INK)
  if (u > 0.02) cube(41, 13 - swing * 16, 17, 0.7 + swing * 2.4)
  c.restore()
  const rot = (x: number, y: number) => [px + x * Math.cos(a) - y * Math.sin(a), py + x * Math.sin(a) + y * Math.cos(a)]
  line(c, [[sx - 1, sy + 4], [sx - 5 + swing * 8, sy + 25 - swing * 8], rot(-15, -12)], 9.5)
  line(c, [[sx + 3, sy + 2], [sx + 21, sy + 23 - swing * 10], rot(10, 9)], 9.5)
  c.restore()
}

export function words(text: string, opts: { bg: string; fg: string; size: number; x?: number; weight?: number; icon?: (c: C) => void; track?: number; align?: CanvasTextAlign }) {
  return (c: C, w: number, h: number) => {
    c.fillStyle = opts.bg; c.fillRect(0, 0, w, h)
    c.fillStyle = opts.fg; c.font = `${opts.weight ?? 700} ${opts.size}px ${SIGN}`; c.textBaseline = 'alphabetic'; c.textAlign = opts.align ?? 'left'
    ;(c as unknown as { letterSpacing: string }).letterSpacing = `${opts.track ?? -0.5}px`
    c.fillText(text, opts.x ?? w / 2, h / 2 + opts.size * 0.335)
    opts.icon?.(c)
  }
}
export const envelope = (x: number, y: number, s: number, color: string, bg: string) => (c: C) => {
  c.save(); c.translate(x, y); c.scale(s, s)
  rrect(c, -17, -12, 34, 24, 4, color)
  line(c, [[-14, -8.5], [0, 2.5], [14, -8.5]], 3, bg)
  c.restore()
}

function cut(c: C, d: string, edge = 7) { c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = edge * 2; const p = new Path2D(d); c.stroke(p); c.fillStyle = '#fff'; c.fill(p); return p }

export const stickers: Record<string, { w: number; h: number; draw: (c: C) => void }> = {
  tower: { w: 62, h: 92, draw: c => {
    const p = cut(c, 'M14 22 Q14 12 24 12 H38 Q48 12 48 22 V70 Q48 80 38 80 H24 Q14 80 14 70 Z'); c.fillStyle = '#ff6a1f'; c.fill(p)
    path(c, 'M14 22 Q14 12 24 12 H38 Q48 12 48 22 V26 H14 Z', INK); path(c, 'M14 63 H48 V70 Q48 80 38 80 H24 Q14 80 14 70 Z', INK)
    for (let i = 0; i < 3; i++) disc(c, 23 + i * 8, 19, 1.9, '#ff6a1f')
    disc(c, 25, 43, 2.6, INK); disc(c, 37, 43, 2.6, INK); line(c, [[28, 49], [31, 51], [34, 49]], 2.4)
  } },
  waffle: { w: 82, h: 82, draw: c => {
    disc(c, 41, 41, 38, '#fff'); disc(c, 41, 41, 31, '#c9771f'); disc(c, 41, 41, 28, '#eda24a')
    c.save(); c.beginPath(); c.arc(41, 41, 28, 0, 7); c.clip(); c.translate(41, 41); c.rotate(0.6)
    for (let i = -4; i <= 4; i++) { line(c, [[i * 9, -40], [i * 9, 40]], 2.6, '#c9771f'); line(c, [[-40, i * 9], [40, i * 9]], 2.6, '#c9771f') }
    c.restore()
  } },
  hoi: { w: 104, h: 62, draw: c => {
    const p = cut(c, 'M12 12 H92 V44 H40 L28 54 V44 H12 Z', 6); c.fillStyle = PAINT.pink; c.fill(p)
    c.fillStyle = INK; c.font = `800 30px ${SIGN}`; c.textAlign = 'center'; c.fillText('hoi!', 52, 38.5)
  } },
  cat: { w: 88, h: 80, draw: c => {
    const rows = ['#......#....', '##....##....', '########....', '#.##.###...#', '########...#', '.######...##', '.########.#.', '.#########..', '.#########..', '.##.##.##...']
    const s = 6.2, ox = 7, oy = 8
    c.fillStyle = '#fff'; rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') c.fillRect(ox + x * s - 5, oy + y * s - 5, s + 10, s + 10) }))
    rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') { c.fillStyle = INK; c.fillRect(ox + x * s, oy + y * s, s + 0.4, s + 0.4) } }))
    c.fillStyle = '#ffe14a'; c.fillRect(ox + 1 * s, oy + 3 * s, s, s); c.fillRect(ox + 4 * s, oy + 3 * s, s, s)
  } },
  drone: { w: 92, h: 70, draw: c => {
    rrect(c, 3, 3, 86, 64, 14, '#fff'); rrect(c, 9, 9, 74, 52, 9, PAINT.sky)
    line(c, [[24, 24], [68, 46]], 5); line(c, [[68, 24], [24, 46]], 5); rrect(c, 34, 25, 24, 20, 6, INK)
    for (const [x, y] of [[24, 23], [68, 23], [24, 47], [68, 47]]) { c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke() }
    disc(c, 46, 35, 4, PAINT.sky)
  } },
  cubes: { w: 78, h: 84, draw: c => {
    const cube = (x: number, y: number, s: number, a: string, b: string, d: string) => { const h = s * 0.5, k = s * 0.87
      path(c, `M${x} ${y - s} L${x + k} ${y - h} L${x} ${y} L${x - k} ${y - h} Z`, a); path(c, `M${x - k} ${y - h} L${x} ${y} V${y + s} L${x - k} ${y + h} Z`, b); path(c, `M${x + k} ${y - h} L${x} ${y} V${y + s} L${x + k} ${y + h} Z`, d) }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(39, 1); c.lineTo(75, 22); c.lineTo(75, 62); c.lineTo(39, 83); c.lineTo(3, 62); c.lineTo(3, 22); c.closePath(); c.fill()
    const s = 14, k = s * 0.87
    const tri: [number, number][] = [[39 - k, 52], [39 + k, 52], [39, 31]]
    for (const [x, y] of tri) cube(x, y, s, '#8ff0c0', '#00a862', '#00784a')
  } },
  stripes: { w: 200, h: 96, draw: c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 96); c.save(); c.beginPath(); c.rect(0, 0, 200, 96); c.clip()
    for (let i = -3; i < 9; i++) path(c, `M${i * 48} 96 L${i * 48 + 56} 0 H${i * 48 + 80} L${i * 48 + 24} 96 Z`, PAINT.red)
    c.restore()
  } },
  camera: { w: 84, h: 70, draw: c => {
    const p = cut(c, 'M12 22 H28 L33 13 H51 L56 22 H72 V58 H12 Z', 6); c.fillStyle = '#7a5cff'; c.fill(p)
    disc(c, 42, 39, 14, '#fff'); disc(c, 42, 39, 10, INK); disc(c, 38.5, 35.5, 3, '#fff'); disc(c, 65, 28, 2.4, '#fff')
  } },
  tulip: { w: 66, h: 96, draw: c => {
    cut(c, 'M33 90 V48 M33 78 Q14 74 13 54 Q29 58 33 78 M16 14 Q18 48 33 50 Q48 48 50 14 L41 24 L33 10 L25 24 Z', 6)
    line(c, [[33, 88], [33, 48]], 5, PAINT.green); path(c, 'M33 80 Q14 76 13 54 Q31 57 33 80 Z', PAINT.green)
    path(c, 'M16 14 Q16 48 33 50 Q50 48 50 14 L41 24 L33 10 L25 24 Z', PAINT.red)
  } },
}

const DIAL = '"Outfit Variable", Outfit, "Overpass Variable", sans-serif'
const ring = (c: C, part: number, color: string, from = 0) => {
  c.lineCap = 'round'; c.lineWidth = 11; c.strokeStyle = '#2a2a31'; c.beginPath(); c.arc(120, 120, 108, 0, 7); c.stroke()
  if (part <= 0) return
  c.strokeStyle = color; c.beginPath(); c.arc(120, 120, 108, -Math.PI / 2 + from, -Math.PI / 2 + from + Math.PI * 2 * Math.min(0.9999, part)); c.stroke()
}
const base = (c: C) => { c.fillStyle = '#0b0b0f'; c.fillRect(0, 0, 240, 240) }
const text = (c: C, s: string, x: number, y: number, size: number, color = '#fff', weight = 700, align: CanvasTextAlign = 'center') => { c.fillStyle = color; c.font = `${weight} ${size}px ${DIAL}`; c.textAlign = align; c.textBaseline = 'alphabetic'; (c as unknown as { letterSpacing: string }).letterSpacing = '0px'; c.fillText(s, x, y) }

export function clockDial(c: C, now: Date) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now)
  const get = (t: string) => p.find(x => x.type === t)!.value
  base(c); ring(c, (+get('second') + now.getMilliseconds() / 1000) / 60, '#ffb52e')
  const h = get('hour'), m = get('minute')
  text(c, h, 112, 146, 74, '#fff', 700, 'right'); text(c, m, 128, 146, 74, '#fff', 700, 'left')
  if (+get('second') % 2 === 0) { disc(c, 120, 108, 5, '#ffb52e'); disc(c, 120, 132, 5, '#ffb52e') }
}

export function gitDial(c: C, weeks: number[], grow = 1) {
  base(c)
  const max = Math.max(...weeks), n = weeks.length
  weeks.forEach((w, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2, len = 5 + 40 * Math.sqrt(w / max) * Math.min(1, Math.max(0, grow * 1.6 - i / n))
    c.strokeStyle = w > 250 ? '#7dffb8' : w > 60 ? '#2fd98a' : '#1c7a52'; c.lineWidth = 7; c.lineCap = 'round'
    c.beginPath(); c.moveTo(120 + Math.cos(a) * 110, 120 + Math.sin(a) * 110); c.lineTo(120 + Math.cos(a) * (110 - len), 120 + Math.sin(a) * (110 - len)); c.stroke()
  })
  text(c, '4.6k', 120, 138, 46)
}

export type Track = { title: string; artist: string; album?: string; cover?: string | null; url?: string; playing: boolean; progress: number; length: number; at: number; sample?: boolean }

export function musicDial(c: C, track: Track | null, t: number, cover: HTMLImageElement | null) {
  base(c)
  if (!track) { ring(c, 0, '#fff'); note(c, 120, 118, 1.5, '#5d5d68'); return }
  const p = Math.min(1, (track.progress + (track.playing ? Date.now() - track.at : 0)) / Math.max(1, track.length))
  ring(c, p, '#b48cff')
  c.save(); c.beginPath(); c.arc(120, 120, 96, 0, 7); c.clip()
  if (cover) c.drawImage(cover, 80, 37, 80, 80)
  else {
    for (let i = 0; i < 9; i++) { const h = track.playing ? 14 + 40 * Math.abs(Math.sin(t * (2.1 + (i % 4) * 0.7) + i * 1.3)) : 8; rrect(c, 64 + i * 13, 92 - h / 2, 8, h, 4, '#b48cff') }
  }
  const s = `${track.title}  ${track.artist}   `
  c.font = `650 34px ${DIAL}`; const w = c.measureText(s).width, x = 40 - ((t * 46) % w)
  for (let k = 0; k < 3; k++) text(c, s, x + k * w, 170, 34, '#fff', 650, 'left')
  c.restore()
}
const note = (c: C, x: number, y: number, s: number, color: string) => { c.save(); c.translate(x, y); c.scale(s, s); line(c, [[-10, 16], [-10, -14], [14, -20], [14, 10]], 5, color); disc(c, -16, 17, 7, color); disc(c, 8, 11, 7, color); c.restore() }
