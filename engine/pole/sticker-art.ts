import { type Ctx } from './kit'
import type { Art } from './sticker-paper'

const INK = '#1c1c21'
const fill = (c: Ctx, d: string, tone: string) => { c.fillStyle = tone; c.fill(new Path2D(d)) }
const line = (c: Ctx, d: string, tone: string, w: number, cap: CanvasLineCap = 'round') => { c.strokeStyle = tone; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(new Path2D(d)) }
const disc = (c: Ctx, x: number, y: number, r: number, tone: string) => { c.fillStyle = tone; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number | number[], tone: string) => { c.fillStyle = tone; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }

export const hoi: Art = { w: 38, h: 29, draw: c => {
  c.translate(0, -2.4)
  fill(c, 'M-8 -11.4 C-1 -12.6 5 -12.4 9.4 -11.6 C16 -10.4 18.6 -6 18.4 0 C18.2 7 14 10.4 7 11 C3.6 11.3 0.6 11.3 -2.4 11.2 C-5.4 13.8 -9 15.8 -13.6 16.6 C-11.6 14.4 -10.8 12.4 -10.6 10.2 C-16 8.8 -18.6 5 -18.6 -0.4 C-18.6 -7 -15 -10.4 -8 -11.4 Z', '#c4f500')
  line(c, 'M-11.4 -6.8 V5.2 M-11.4 1.4 C-11.4 -2.8 -4.8 -2.8 -4.8 1.4 V5.2', INK, 3.5)
  line(c, 'M2.6 -1.8 C5.2 -1.8 6.2 0 6.2 1.7 C6.2 3.6 5 5.2 2.6 5.2 C0.2 5.2 -1 3.6 -1 1.7 C-1 0 0 -1.8 2.6 -1.8 Z', INK, 3.5)
  line(c, 'M12 -1.6 V5.2', INK, 3.5)
  disc(c, 12, -6.6, 2.25, INK)
} }

const NAME = 'M11.4 9.6 C9.4 6.6 3.2 7 3.4 11.2 C3.6 15 10.6 14.4 10.4 19 C10.2 23 4 23.6 1.6 20.6 M1.6 20.6 C6 25 13.6 22.6 17.6 10.4 C16.4 15.4 15.6 22 19.6 22 C24.4 22 30.4 9.4 30 3.4 C29.8 0 26.6 0.6 26 5 C25.2 11 24.6 22.4 29.4 22.2 C34.4 22 40.4 8.4 39.6 3 C39 -0.4 36 1.2 35.8 5.4 L35.4 22 C36 15.4 39.4 10.8 42.4 11 C45.6 11.4 43.4 15.6 38.4 16 C42.4 16 41.6 22 46 22 C50 22 54.8 17.8 54.6 13.4 C54.4 9.6 49.4 10.2 49.2 15.8 C49 21.4 54.4 23.2 58.6 19.4 C61 17.2 62.6 14.6 63.6 12'
export const silke: Art = { w: 66, h: 34, close: 1.5, per: 0.0074, res: 7, draw: c => {
  c.translate(-31.6, -14.6)
  line(c, NAME, '#ff2a3c', 3.1)
  line(c, 'M4 29.6 C20 26.6 40 25.8 59 27.4', '#ff2a3c', 3.1)
  disc(c, 18.6, 4.4, 2, '#ff2a3c')
} }

export const key: Art = { w: 25, h: 24, draw: c => {
  fill(c, 'M-7.4 -11.4 H7.4 C9 -11.4 10 -10.6 10.3 -9 L12.3 8.4 C12.5 10.4 11.4 11.6 9.4 11.6 H-9.4 C-11.4 11.6 -12.5 10.4 -12.3 8.4 L-10.3 -9 C-10 -10.6 -9 -11.4 -7.4 -11.4 Z', '#00809f')
  fill(c, 'M-6 -10.4 C-2 -9.8 2 -9.8 6 -10.4 C7.6 -10.6 8.5 -9.8 8.6 -8.2 L9.2 3.4 C9.3 5.2 8.4 6.1 6.6 6 C2.2 5.6 -2.2 5.6 -6.6 6 C-8.4 6.1 -9.3 5.2 -9.2 3.4 L-8.6 -8.2 C-8.5 -9.8 -7.6 -10.6 -6 -10.4 Z', '#14d6f4')
  line(c, 'M4.6 -5.6 V-1.7 H-4.2 M-1.1 -4.9 L-4.5 -1.7 L-1.1 1.5', INK, 2.2)
} }

export const drone: Art = { w: 33, h: 30, draw: c => {
  const at: [number, number, number][] = [[-9.6, -8.2, 0.5], [9.6, -8.2, 2.2], [-9.6, 8.2, 1.9], [9.6, 8.2, 0.2]]
  line(c, 'M-9.6 -8.2 L9.6 8.2 M9.6 -8.2 L-9.6 8.2', INK, 3)
  for (const [x, y, a] of at) {
    disc(c, x, y, 6.6, '#ff5533'); c.save(); c.translate(x, y); c.rotate(a)
    fill(c, 'M0 -0.9 C2 -2.4 4.6 -2.2 5.5 -0.8 C4.6 0.5 2 0.9 0 0.9 C-2 2.4 -4.6 2.2 -5.5 0.8 C-4.6 -0.5 -2 -0.9 0 -0.9 Z', '#fff'); c.restore()
    disc(c, x, y, 1.5, INK)
  }
  fill(c, 'M0 -10 C3.4 -10 4.8 -7.6 4.8 -4.4 V4.6 C4.8 7.6 3.2 9.2 0 9.2 C-3.2 9.2 -4.8 7.6 -4.8 4.6 V-4.4 C-4.8 -7.6 -3.4 -10 0 -10 Z', INK)
  disc(c, 0, -5.6, 2.3, '#fff'); disc(c, 0, -5.6, 1.1, INK)
  box(c, -2.4, 1.4, 4.8, 1.2, 0.6, '#5c5c66'); box(c, -2.4, 4, 4.8, 1.2, 0.6, '#5c5c66')
} }

export const nozzle: Art = { w: 30, h: 30, draw: c => {
  box(c, -14, -14, 28, 28, 7, '#6b3bff')
  let d = 'M4 9.4'
  for (let i = 0; i < 2; i++) { const x = 4 - i * 7.6; d += ` C${x - 1.9} 9.4 ${x - 1.9} 5.2 ${x - 3.8} 5.2 C${x - 5.7} 5.2 ${x - 5.7} 9.4 ${x - 7.6} 9.4` }
  line(c, d, '#fff', 2.9)
  c.translate(4, -3)
  box(c, -6.6, -7.4, 13.2, 6, 1.3, '#fff')
  box(c, -4.2, -0.4, 8.4, 3, 0.7, '#ffb51f')
  fill(c, 'M-3.6 3.4 H3.6 C3.4 5.2 2.4 6.8 1.5 8.4 C1.2 9 0.7 9.4 0 9.4 C-0.7 9.4 -1.2 9 -1.5 8.4 C-2.4 6.8 -3.4 5.2 -3.6 3.4 Z', '#ffb51f')
  disc(c, 3.4, -4.4, 1.25, '#ff3b2e')
} }

export const waffle: Art = { w: 27, h: 28, draw: c => {
  const bites: [number, number, number][] = [[9.2, -11.2, 4.1], [13.2, -5.6, 4.1], [4, -14.6, 3.2]]
  const layer = (x: number, y: number, r: number, tone: string, more = 0) => { c.save(); for (const [a, b, q] of bites) { const o = new Path2D(); o.rect(-40, -40, 80, 80); o.arc(a + x, b + y, q + more, 0, 7); c.clip(o, 'evenodd') } disc(c, x, y, r, tone); c.restore() }
  layer(0.9, 2.1, 12, '#c06a1d'); layer(0.5, 1.2, 12, '#7a2f0b', -0.9)
  fill(c, 'M-7 8.6 C-7 12 -5.6 12 -5.4 14 C-5.2 16 -2.4 16 -2.4 13.8 C-2.4 12.4 -1.4 12.6 -0.6 12 L-2 9 Z', '#7a2f0b')
  layer(0, 0, 12, '#ffab45')
  c.save(); for (const [a, b, q] of bites) { const o = new Path2D(); o.rect(-40, -40, 80, 80); o.arc(a, b, q, 0, 7); c.clip(o, 'evenodd') }
  const round = new Path2D(); round.arc(0, 0, 11, 0, 7); c.clip(round); c.rotate(0.42)
  let d = ''; for (let i = -3; i <= 3; i++) d += `M${i * 4.1} -14 V14 M-14 ${i * 4.1} H14 `
  line(c, d, '#c9741f', 1.25, 'butt'); c.restore()
} }

export const tower: Art = { w: 24, h: 35, draw: c => {
  box(c, -8.4, 13, 4.4, 3.4, 1, INK); box(c, 1.6, 13, 4.4, 3.4, 1, INK); 
  fill(c, 'M5 -13.4 L9.6 -15.6 C10.6 -16 11.2 -15.6 11.2 -14.6 V9.6 C11.2 10.6 10.9 11.2 10 11.8 L5 14.8 Z', '#c43c00')
  fill(c, 'M-9.6 -11 L-4.4 -16.2 C-4 -16.6 -3.4 -16.8 -2.8 -16.8 H9.6 C10.8 -16.8 11 -16 10.4 -15.4 L5 -11 Z', '#ffa25c')
  box(c, -10.4, -13.6, 17, 28.4, 2.6, '#ff5e12')
  box(c, -5.5, -7, 2.7, 5.2, 1.35, INK); box(c, 2, -7, 2.7, 5.2, 1.35, INK)
  disc(c, -4.5, -5.9, 0.75, '#fff'); disc(c, 3, -5.9, 0.75, '#fff')
  line(c, 'M-3 0.4 C-2 2.4 1.2 2.4 2.2 0.4', INK, 1.5)
  box(c, -7.4, 5.6, 11, 1.5, 0.75, '#b93800'); box(c, -7.4, 8.4, 11, 1.5, 0.75, '#b93800'); disc(c, -6.6, 12, 0.95, '#d8ff3a')
} }

export const cubes: Art = { w: 27, h: 27, draw: c => {
  const e = 7.6, k = e * 0.866
  for (const [x, y] of [[-k - 0.25, 5.6], [k + 0.25, 5.6], [0, -6.1]]) {
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = 0.7
    for (const [d, tone] of [[`M0 ${-e} L${k} ${-e / 2} L0 0 L${-k} ${-e / 2} Z`, '#a6f0ff'], [`M${-k} ${-e / 2} L0 0 V${e} L${-k} ${e / 2} Z`, '#1fb8f0'], [`M${k} ${-e / 2} L0 0 V${e} L${k} ${e / 2} Z`, '#0b6fd6']]) fill(c, d, tone)
    line(c, `M${-k} ${-e / 2} L0 0 L${k} ${-e / 2} M0 0 V${e}`, '#fff', 0.8, 'butt'); c.restore()
  }
} }

export const tulip: Art = { w: 24, h: 36, draw: c => {
  line(c, 'M0 0 C0.6 6 0.4 11 -0.6 16', '#0b8f55', 2.6)
  fill(c, 'M-0.8 16.6 C-8 14.6 -11.4 8.4 -10.6 0.6 C-4.6 3.6 -1.2 9.4 -0.8 16.6 Z', '#0b8f55')
  fill(c, 'M-0.4 16.6 C0.4 10.4 3.8 5.8 10 4 C10.4 10.4 6.4 15.4 -0.4 16.6 Z', '#0b8f55')
  fill(c, 'M0 2.6 C-7.4 2.8 -9.8 -3 -8.4 -10 C-8 -12.2 -7.6 -13.6 -7.2 -15 C-3.6 -13 -1 -9.4 0 -6 C1 -9.4 3.6 -13 7.2 -15 C7.6 -13.6 8 -12.2 8.4 -10 C9.8 -3 7.4 2.8 0 2.6 Z', '#cf2f17')
  fill(c, 'M0 -17 C4 -12.4 5.4 -7.6 4.8 -3.4 C4.4 -0.4 2.6 1.8 0 2.6 C-2.6 1.8 -4.4 -0.4 -4.8 -3.4 C-5.4 -7.6 -4 -12.4 0 -17 Z', '#ff5533')
} }

export const tape = (long: number, wide: number, paint: string, torn: boolean, shift = 0): Art => {
  const L = long / 2, W = wide / 2, tear: [number, number][] = [[0, -1], [-1.7, -0.72], [0.4, -0.46], [-1.1, -0.2], [1.3, 0.06], [-0.5, 0.3], [1.9, 0.52], [0.7, 0.76], [2.4, 1]]
  const outline = (by: number) => { const p = new Path2D(); p.moveTo(-L, -W); if (torn) for (const [x, y] of tear) p.lineTo(L - 3 + x + by, y * W); else { p.lineTo(L, -W); p.lineTo(L, W) } p.lineTo(-L, W); p.closePath(); return p }
  return { w: long, h: wide, edge: 0, close: 0.6, res: 6,
    ink: c => { c.fillStyle = '#000'; c.fill(outline(0)) },
    draw: c => {
      c.fillStyle = paint; c.fillRect(-L - 9, -W - 9, long + 18, wide + 18)
      c.fillStyle = '#232327'; const p = wide * 0.86
      for (let x = -L - wide * 2 + shift; x < L + wide; x += p) { c.beginPath(); c.moveTo(x, W + 3); c.lineTo(x + p / 2, W + 3); c.lineTo(x + p / 2 + (wide + 6) * 0.84, -W - 3); c.lineTo(x + (wide + 6) * 0.84, -W - 3); c.fill() }
      c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(-L - 9, -W, long + 18, 0.45); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-L - 9, W - 0.4, long + 18, 0.4)
      if (torn) { const o = new Path2D(); o.rect(-L - 20, -W - 20, long + 60, wide + 40); o.addPath(outline(-0.75)); c.fillStyle = '#fff'; c.fill(o, 'evenodd'); }
    } }
}

