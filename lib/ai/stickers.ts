import 'server-only'
import { randomBytes } from 'node:crypto'
import { generateText, Output } from 'ai'
import type { Drawing, Spot, Sticker } from '../stickers'
import { WALL } from './config'
import { readJson } from './guard'
import { Budget, dayOf, whoIs } from './limits'
import { Ledger, whole, type Models } from './models'
import { CHECK, CheckForm, Fence } from './prompts'
import { hash, opened, same, secretOf } from './seal'
import type { Store } from './store'
import type { StickerError, StickerErrorCode, StickerList, StickerPosted } from './types'

export type WallDeps = { models: Models | null; store: Store | null; human: (req: Request) => Promise<boolean>; now?: () => number; admin?: string; log?: (line: string) => void }
type Kept = { sticker: Sticker; lock: string }
const WALL_KEY = 'stickers'

const STATUS: Record<StickerErrorCode, number> = { bad_request: 400, not_ours: 403, bad_name: 422, refused: 422, unchecked: 503, wait: 429, day: 429, twice: 409, not_found: 404, wrong_key: 403, blocked: 403, failed: 500 }
const SAY: Record<StickerErrorCode, string> = {
  bad_request: 'That sticker did not arrive in one piece. Please try again.',
  not_ours: 'Only stickers drawn here can go on the pole. Draw one first.',
  bad_name: `Use a first name or a nickname of at most ${WALL.nameLength} letters, or leave it empty.`,
  refused: 'That name or drawing cannot go on the pole. Try another one, or leave the name empty.',
  unchecked: 'Names and drawings are checked before they go up, and that check is not working right now. Nothing was put up. Please try again later.',
  wait: 'One sticker a minute. Yours can go up in a moment.',
  day: `That is ${WALL.perDay} stickers today, the most one visitor can put up.`,
  twice: 'This sticker is already on the pole.',
  not_found: 'That sticker is not on the pole any more.',
  wrong_key: 'Only the person who put this sticker up can take it down.',
  blocked: 'This request looks automated, so nothing was put up.',
  failed: 'That did not work. Please try again.',
}
class No extends Error { constructor(readonly code: StickerErrorCode, readonly retry: number | null = null) { super(code) } }
const json = (v: unknown, status = 200) => Response.json(v, { status, headers: { 'cache-control': 'no-store' } })

const LOOKS: Record<string, string> = { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's', 7: 't', i: 'l', y: 'l', q: 'k', c: 'k', v: 'u', z: 's' }
const skeleton = (s: string) => [...s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '')].map(c => LOOKS[c] ?? c).join('')
const OWNER = ['silke', 'pilon'].map(skeleton)
export function nameOf(v: unknown): string | null | false {
  if (v == null) return null
  if (typeof v !== 'string' || v.length > 200) return false
  const s = v.normalize('NFKC').replace(/\s+/g, ' ').trim()
  if (!s) return null
  if ([...s].length > WALL.nameLength || !/^[\p{L}\p{M}\p{N} .,'’&!?()+-]+$/u.test(s) || !/[\p{L}\p{N}]/u.test(s) || /\p{M}{3}/u.test(s)) return false
  if (/[\p{L}\p{N}]\.\s?\p{L}{2}|\bwww\b|\bhttps?\b|\bdot\s?(com|net|org|nl|io|dev)\b/iu.test(s) || (s.match(/\d/g)?.length ?? 0) > 5) return false
  if (/\p{Script=Latin}/u.test(s) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(s)) return false
  const bones = skeleton(s)
  return OWNER.some(o => bones.includes(o)) ? false : s
}
export function spotOf(v: unknown): Spot | null {
  const s = (v ?? {}) as Record<string, unknown>
  if (typeof s.on !== 'string' || !Object.hasOwn(WALL.places, s.on)) return null
  const place = WALL.places[s.on as Spot['on']], n = [s.x, s.y, s.turn ?? 0, s.size]
  if (!n.every((x): x is number => typeof x === 'number' && Number.isFinite(x))) return null
  const near = (x: number, [a, b]: number[]) => Math.round(Math.max(a, Math.min(b, x)) * 1000) / 1000, round = Math.PI * 2, wrap = (x: number) => x - round * Math.round(x / round)
  return { on: s.on as Spot['on'], x: near(s.on === 'pole' ? wrap(n[0]) : n[0], place.x), y: near(n[1], place.y), turn: near(wrap(n[2]), [-Math.PI, Math.PI]), size: near(n[3], WALL.size) }
}

async function answer(d: WallDeps, work: (store: Store) => Promise<Response>): Promise<Response> {
  try { if (!d.store) throw new No('unchecked'); return await work(d.store) } catch (e) {
    const no = e instanceof No ? e : new No('failed')
    if (!(e instanceof No)) d.log?.(`[stickers] ${(e as Error)?.name}`)
    const body: StickerError = { code: no.code, say: SAY[no.code], retry: no.retry }
    return json(body, STATUS[no.code])
  }
}
export async function wall(d: Pick<WallDeps, 'store' | 'log'>): Promise<Response> {
  let stickers: Sticker[] = []
  try { stickers = d.store ? (await d.store.list<Kept>(WALL_KEY)).slice(0, WALL.max).map(k => k.sticker).reverse() : [] } catch (e) { d.log?.(`[stickers] ${(e as Error)?.name}`) }
  return json({ stickers } satisfies StickerList)
}

export const post = (req: Request, d: WallDeps) => answer(d, async store => {
  if (!await d.human(req)) throw new No('blocked')
  const read = await readJson(req, 40_000), now = d.now ?? Date.now
  if (!read || read === 'too_long') throw new No('bad_request')
  const drawing = opened(await secretOf(store), read.body)
  if (!drawing) throw new No('not_ours')
  const spot = spotOf(read.body.spot), name = nameOf(read.body.name)
  if (!spot) throw new No('bad_request')
  if (name === false) throw new No('bad_name')

  const { id: who, house } = await whoIs(req, store, now()), busy = `putting:${house}`
  if (!await store.add(busy, 1, WALL.seconds + 15)) throw new No('wait', 5)
  try {
    const mine = `put:${who}`, today = dayOf(now()), times = ((await store.get<number[]>(mine)) ?? []).filter(t => dayOf(t) === today), wait = Math.ceil((times.at(-1) ?? 0) / 1000 + WALL.pause - now() / 1000)
    const full = () => new No('day', Math.ceil((86_400_000 - (now() % 86_400_000)) / 1000)), all = `put:${house}:${today}`
    if (times.length >= WALL.perDay || await store.count(all, 0, 2 * 86_400) >= WALL.housePerDay) throw full()
    if (wait > 0) throw new No('wait', wait)
    const looks = JSON.stringify(drawing.shapes)
    if ((await store.list<Kept>(WALL_KEY)).some(k => JSON.stringify(k.sticker.drawing.shapes) === looks)) throw new No('twice')
    if (await store.count(`checks:${who}:${today}`, 1, 2 * 86_400) > WALL.checksPerDay || await store.count(`checks:${house}:${today}`, 1, 2 * 86_400) > WALL.houseChecksPerDay) throw full()
    if (!await decent(drawing, name, store, d)) throw new No('refused')

    const key = randomBytes(18).toString('base64url'), sticker: Sticker = { id: randomBytes(9).toString('base64url'), drawing, spot, name, at: new Date(now()).toISOString() }
    await store.set(mine, [...times, now()], 86_400); await store.count(all, 1, 2 * 86_400)
    await store.push(WALL_KEY, { sticker, lock: hash(key) } satisfies Kept, WALL.max)
    return json({ sticker, key } satisfies StickerPosted, 201)
  } finally { await store.drop(busy).catch(() => {}) }
})

async function decent(drawing: Drawing, name: string | null, store: Store, d: WallDeps): Promise<boolean> {
  if (!d.models) throw new No('unchecked')
  const held = await new Budget(store, d.now ?? Date.now).reserve(WALL.dollarsPerCheck)
  if (held.error) throw new No('unchecked', held.error.retry)
  const ledger = new Ledger({ steps: 2, output: 200, dollars: WALL.dollarsPerCheck }), fence = new Fence()
  try {
    const r = await generateText({
      model: ledger.on('haiku', d.models.haiku), instructions: CHECK, prompt: `${fence.put('Title of the drawing', drawing.title)}\n\n${fence.put('Name of the maker', name ?? '(none)')}\n\nMay both be shown?`,
      output: Output.object({ schema: CheckForm }), maxOutputTokens: 100, maxRetries: 1, abortSignal: AbortSignal.timeout(WALL.seconds * 1000), providerOptions: { anthropic: { thinking: { type: 'disabled' }, effort: 'low' } },
    })
    if (r.finishReason === 'content-filter') return false
    whole(r.finishReason)
    return r.output.ok === true
  } catch (e) {
    if ((e as { finishReason?: string })?.finishReason === 'content-filter') return false
    d.log?.(`[stickers] check: ${(e as Error)?.name}`)
    throw new No('unchecked')
  } finally { await held.settle(ledger.dollars).catch(() => {}) }
}

export const remove = (req: Request, d: WallDeps) => answer(d, async store => {
  if (!await d.human(req)) throw new No('blocked')
  const read = await readJson(req, 2000), id = read && read !== 'too_long' ? read.body.id : null, key = read && read !== 'too_long' ? read.body.key : null
  if (typeof id !== 'string' || typeof key !== 'string' || !key || key.length > 200) throw new No('bad_request')
  const kept = (await store.list<Kept>(WALL_KEY)).find(k => k.sticker.id === id)
  if (!kept) throw new No('not_found')
  const admin = d.admin && d.admin.length >= 16 && same(key, d.admin)
  if (!admin && !same(hash(key), kept.lock)) throw new No('wrong_key')
  await store.pull(WALL_KEY, kept)
  return json({ ok: true })
})
