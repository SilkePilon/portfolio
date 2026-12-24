type Ctx = CanvasRenderingContext2D

const HP = 'M12.0069 24h-.3572l2.459-6.7453h3.3796c.5907 0 1.2364-.4533 1.4424-1.0166l2.6652-7.3085c.4396-1.1952-.2473-2.1706-1.525-2.1706h-4.6983l-3.929 10.798-2.2255 6.127C3.929 22.434 0 17.6806 0 12.007 0 6.498 3.7092 1.8546 8.7647.4396L6.4705 6.759 2.6514 17.2547h2.5415L8.4488 8.339h1.9095l-3.2558 8.9158H9.644l3.0223-8.3251c.4396-1.1952-.2473-2.1706-1.525-2.1706h-2.143l2.459-6.7453C11.636 0 11.8145 0 11.9931 0 18.6285 0 24 5.3715 24 12.007c.0137 6.6216-5.3578 11.993-11.9931 11.993zM19.2742 8.325h-1.9096l-2.6789 7.336h1.9096l2.6789-7.336z'

export type Mini = 'g5' | 'g6'
export const MINI = { w: 177, h: 34, r: 4.6 }

export const G6_PANEL: [number, number][] = [[13.6, 20.6], [163.4, 20.6], [168.4, 34], [8.4, 34]]
export const G5_SILVER = 18.4

const bar = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
const dot = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
const ink = '#0e0e12'

function mark(c: Ctx, x: number, y: number, r: number, disc: string, letters: string) {
  dot(c, x, y, r * 0.98, letters); c.save(); c.translate(x - r, y - r); c.scale(r / 12, r / 12); c.fillStyle = disc; c.fill(new Path2D(HP)); c.restore()
}
function word(c: Ctx, x: number, y: number, w: number, size: number, fill: string) {
  const text = 'ELITEDESK'; c.fillStyle = fill; c.font = `600 ${size}px "Host Grotesk Variable", sans-serif`; c.textBaseline = 'middle'
  const each = [...text].map(l => c.measureText(l).width), gap = (w - each.reduce((a, b) => a + b, 0)) / (text.length - 1)
  ;[...text].forEach((l, i) => { c.fillText(l, x, y); x += each[i] + gap })
}
function usbA(c: Ctx, x: number, y: number, rim: string) { bar(c, x, y, 13.4, 5.9, 0.7, rim); bar(c, x + 0.7, y + 0.7, 12, 4.5, 0.4, ink); bar(c, x + 1.9, y + 1.2, 9.6, 1.5, 0.2, '#55565f') }
function usbC(c: Ctx, x: number, y: number, rim: string) { bar(c, x, y, 9.2, 3.5, 1.75, rim); bar(c, x + 0.6, y + 0.6, 8, 2.3, 1.15, ink); bar(c, x + 2, y + 1.45, 5.2, 0.6, 0.2, '#7d7e88') }

export function miniPorts(c: Ctx, kind: Mini) {
  if (kind === 'g6') {
    mark(c, 22, 27.6, 4.9, '#1d1e24', '#eceef4'); word(c, 30.4, 27.8, 25, 3.5, '#eceef4')
    usbC(c, 67.7, 26, '#8d8e99'); usbA(c, 85.6, 24.9, '#8d8e99'); usbA(c, 107.6, 24.9, '#8d8e99')
    dot(c, 131.9, 28, 2.1, '#8d8e99'); dot(c, 131.9, 28, 1.6, ink); bar(c, 141.6, 25.8, 14.4, 4.5, 0.8, ink); bar(c, 142.3, 26.4, 13, 3.3, 0.5, '#a3a4af'); dot(c, 160.8, 28.2, 0.65, '#ffffff')
    c.fillStyle = '#a6a7b1'; for (const x of [62.6, 80.2, 102.2]) c.fillRect(x, 27.5, 3.2, 0.6)
    return
  }
  mark(c, 14.4, 26, 5.2, '#7c7d88', '#dcdde3'); word(c, 25.4, 26.2, 25, 3.3, '#3f4049')
  usbC(c, 62.9, 24.6, '#8b8c96'); usbA(c, 80.8, 23.3, '#8b8c96'); usbA(c, 102, 23.3, '#8b8c96')
  for (const x of [125.2, 138.3]) { dot(c, x, 26.4, 2.3, '#8b8c96'); dot(c, x, 26.4, 1.8, ink) }
  dot(c, 146.4, 26.6, 0.6, '#3f4049'); bar(c, 152, 22.8, 16, 6.4, 1.2, '#7c7d88'); bar(c, 152.6, 23.4, 14.8, 5.2, 0.8, '#eeeff3'); dot(c, 163.9, 26, 0.95, '#7c7d88'); dot(c, 163.9, 26, 0.55, '#eeeff3')
  c.fillStyle = '#6a6b75'; for (const x of [57.4, 75, 96.4]) c.fillRect(x, 26.1, 3.4, 0.6)
}
export function g5Grille(c: Ctx, fill = '#08080b') {
  c.save(); c.beginPath(); c.roundRect(3, 3, 171, 13, 2.4); c.clip(); c.fillStyle = fill
  for (let x = -8; x < 180; x += 5.2) { c.beginPath(); c.moveTo(x, 16.4); c.lineTo(x + 10.4, 2.6); c.lineTo(x + 13.6, 2.6); c.lineTo(x + 3.2, 16.4); c.closePath(); c.fill() }
  c.restore()
}
export function g6Slats(c: Ctx) {
  c.save(); c.beginPath(); c.roundRect(2, 2, MINI.w - 4, MINI.h - 4, 2.8); c.clip()
  bar(c, 2, 2, MINI.w - 4, 0.9, 0, ink); for (const y of [9.3, 16.7, 24.1]) { bar(c, 2, y, MINI.w - 4, 1.5, 0, ink); bar(c, 2, y + 1.5, MINI.w - 4, 0.6, 0, '#777884') }
  c.restore()
}
export function miniFront(c: Ctx, kind: Mini) {
  const { w, h } = MINI; c.save(); c.beginPath(); c.roundRect(0, 0, w, h, MINI.r); c.clip()
  if (kind === 'g6') {
    bar(c, 0, 0, w, h, MINI.r, '#2a2b32'); bar(c, 2, 2, w - 4, h - 4, 2.8, '#4a4b55'); g6Slats(c)
    c.fillStyle = '#666773'; c.beginPath(); G6_PANEL.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill()
  } else { bar(c, 0, 0, w, h, MINI.r, '#3a3b43'); g5Grille(c); c.fillStyle = '#dcdde3'; c.fillRect(0, G5_SILVER, w, h) }
  miniPorts(c, kind); c.restore()
}
