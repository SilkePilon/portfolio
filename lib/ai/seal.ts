import 'server-only'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Drawing } from '../stickers'
import { exact } from './draw'
import type { Store } from './store'
import type { SealedDrawing } from './types'

export async function secretOf(store: Store, env: Record<string, string | undefined> = process.env) {
  if (env.STICKER_SECRET && env.STICKER_SECRET.length >= 16) return env.STICKER_SECRET
  const known = await store.get<string>('secret:stickers')
  if (known) return known
  await store.add('secret:stickers', randomBytes(32).toString('base64url'))
  return (await store.get<string>('secret:stickers'))!
}
const mark = (secret: string, d: Drawing) => createHmac('sha256', secret).update('sticker 1\n' + JSON.stringify(d)).digest('base64url')
export const same = (a: string, b: string) => { const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest(); return timingSafeEqual(x, y) }
export const hash = (s: string) => createHash('sha256').update(s).digest('base64url')

export function seal(secret: string, d: Drawing): SealedDrawing { const drawing = exact(d); if (!drawing) throw new Error('This drawing cannot be sealed'); return { drawing, seal: mark(secret, drawing) } }
export function opened(secret: string, v: unknown): Drawing | null {
  const s = (v ?? {}) as { drawing?: unknown; seal?: unknown }, drawing = exact(s.drawing)
  return drawing && typeof s.seal === 'string' && s.seal.length < 100 && same(s.seal, mark(secret, drawing)) ? drawing : null
}
