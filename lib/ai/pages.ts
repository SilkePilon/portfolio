import 'server-only'
import { randomBytes } from 'node:crypto'
import { LIMITS } from './config'
import { readJson } from './guard'
import { same } from './seal'
import type { Store } from './store'
import type { PageLink, SavedPage } from './types'

const ID = /^[A-Za-z0-9_-]{16}$/
export async function savePage(store: Store, page: Omit<SavedPage, 'id' | 'made' | 'expires'>, now: number): Promise<PageLink> {
  const id = randomBytes(12).toString('base64url'), seconds = LIMITS.pageDays * 86_400, expires = new Date(now + seconds * 1000).toISOString()
  await store.set(`page:${id}`, { id, ...page, made: new Date(now).toISOString(), expires } satisfies SavedPage, seconds)
  return { id, path: `/for/${id}`, title: page.title, expires }
}
export async function readPage(store: Store | null, id: string, now: number): Promise<SavedPage | null> {
  const p = store && ID.test(id) ? await store.get<SavedPage>(`page:${id}`) : null
  return p && Date.parse(p.expires) > now ? p : null
}
export async function removePage(req: Request, store: Store | null, admin: string | undefined): Promise<Response> {
  const read = await readJson(req, 2000), id = read && read !== 'too_long' ? read.body.id : null, key = read && read !== 'too_long' ? read.body.key : null, say = (ok: boolean, status: number) => Response.json({ ok }, { status, headers: { 'cache-control': 'no-store' } })
  if (typeof id !== 'string' || typeof key !== 'string' || !ID.test(id)) return say(false, 400)
  if (!admin || admin.length < 16 || !same(key, admin)) return say(false, 403)
  if (!store || !await store.get(`page:${id}`)) return say(false, 404)
  await store.drop(`page:${id}`)
  return say(true, 200)
}
