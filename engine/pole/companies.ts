import type { Art } from './sticker-paper'
import type { Spot } from '@/lib/stickers'
import * as logos from './logos'
import type { Logo } from './logos'

export type Company = { id: string; name: string; art: Art; on: Spot['on']; x: number; y: number; turn: number; wide: number; high: number; to: number; share: number }
type Card = { tone: string; pad: [number, number]; r: number }
type Put = { on: Spot['on']; x: number; y: number; wide: number; turn: number; to: number; share?: number }

const TEXELS = 760
function company(name: string, logo: Logo, card: Card | null, o: Put): Company {
  const [px, py] = card?.pad ?? [0, 0], k = (100 - px * 2) / logo.w, h = logo.h * k + py * 2, unit = o.wide / 100
  const draw: Art['draw'] = c => {
    if (card) { c.fillStyle = card.tone; c.beginPath(); c.roundRect(-50, -h / 2, 100, h, card.r); c.fill() }
    c.scale(k, k); c.translate(-logo.w / 2, -logo.h / 2)
    for (const [fill, paths] of logo.paint) { c.fillStyle = fill; for (const d of paths) c.fill(new Path2D(d)) }
  }
  return { id: 'company:' + name, name, on: o.on, x: o.x, y: o.y, turn: o.turn, wide: o.wide, high: unit * h, to: o.to, share: o.share ?? 0.05, art: { w: 100, h, draw, per: 0.01, res: unit * TEXELS, edge: (card?.tone === WHITE ? 0.004 : 0.017) / unit, close: 0.012 / unit } }
}
const WHITE = '#ffffff'

export const companies: Company[] = [
  company('GitButler', logos.gitbutler, null, { on: 'work', x: -0.415, y: 0.09, wide: 0.19, turn: 0.16, to: -48, share: 0.045 }),
  company('n8n', logos.n8n, { tone: '#191919', pad: [13, 13], r: 15 }, { on: 'work', x: 0.392, y: -0.25, wide: 0.27, turn: -0.18, to: 40, share: 0.045 }),
  company('Windesheim', logos.windesheim, { tone: WHITE, pad: [7, 6], r: 9 }, { on: 'box', x: -0.45, y: 1.33, wide: 0.64, turn: 0.06, to: 142, share: 0.042 }),
  company('Landstede', logos.landstede, { tone: WHITE, pad: [8, 6], r: 9 }, { on: 'box', x: -0.42, y: 0.7, wide: 0.6, turn: -0.07, to: 34, share: 0.06 }),
  company('Swisslog Healthcare', logos.swisslog, { tone: WHITE, pad: [6, 3], r: 9 }, { on: 'box', x: 0.49, y: 1.32, wide: 0.66, turn: 0.05, to: 28, share: 0.035 }),
  company('Resend', logos.resend, { tone: '#000000', pad: [0, 0], r: 22 }, { on: 'box', x: 0.33, y: 0.72, wide: 0.27, turn: 0.12, to: -134, share: 0.05 }),
]
