import 'server-only'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

export interface Store {
  get<T>(key: string): Promise<T | null>
  set(key: string, value: unknown, seconds?: number): Promise<void>
  add(key: string, value: unknown, seconds?: number): Promise<boolean>
  count(key: string, by: number, seconds?: number): Promise<number>
  drop(key: string): Promise<void>
  push(key: string, value: unknown, max: number): Promise<void>
  list<T>(key: string): Promise<T[]>
  pull(key: string, value: unknown): Promise<boolean>
}

type Cell = { v: unknown; until: number | null }

export class MemoryStore implements Store {
  protected cells = new Map<string, Cell>()
  constructor(protected now: () => number = Date.now) {}
  protected async read(key: string): Promise<Cell | null> { return this.cells.get(key) ?? null }
  protected async write(key: string, cell: Cell | null) { if (cell) this.cells.set(key, cell); else this.cells.delete(key) }
  private queue: Promise<unknown> = Promise.resolve()
  protected turn<T>(work: () => Promise<T>): Promise<T> { const next = this.queue.then(work, work); this.queue = next.catch(() => {}); return next }
  private async live(key: string) { const c = await this.read(key); if (c?.until != null && c.until <= this.now()) { await this.write(key, null); return null } return c }
  private until(seconds?: number) { return seconds ? this.now() + seconds * 1000 : null }

  get<T>(key: string) { return this.turn(async () => ((await this.live(key))?.v ?? null) as T | null) }
  set(key: string, value: unknown, seconds?: number) { return this.turn(() => this.write(key, { v: copy(value), until: this.until(seconds) })) }
  add(key: string, value: unknown, seconds?: number) { return this.turn(async () => { if (await this.live(key)) return false; await this.write(key, { v: copy(value), until: this.until(seconds) }); return true }) }
  count(key: string, by: number, seconds?: number) {
    return this.turn(async () => { const c = await this.live(key), v = Number(c?.v ?? 0) + by; await this.write(key, { v, until: c ? c.until : this.until(seconds) }); return v })
  }
  drop(key: string) { return this.turn(() => this.write(key, null)) }
  push(key: string, value: unknown, max: number) { return this.turn(async () => { const l = ((await this.live(key))?.v ?? []) as unknown[]; await this.write(key, { v: [copy(value), ...l].slice(0, max), until: null }) }) }
  list<T>(key: string) { return this.turn(async () => ((await this.live(key))?.v ?? []) as T[]) }
  pull(key: string, value: unknown) {
    return this.turn(async () => { const l = ((await this.live(key))?.v ?? []) as unknown[], s = JSON.stringify(value), left = l.filter(x => JSON.stringify(x) !== s); if (left.length === l.length) return false; await this.write(key, { v: left, until: null }); return true })
  }
}
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))

export class FileStore extends MemoryStore {
  private ready: Promise<unknown> | null = null
  constructor(private dir: string, now?: () => number) { super(now) }
  private file(key: string) { return path.join(this.dir, encodeURIComponent(key) + '.json') }
  private open() { return this.ready ??= mkdir(this.dir, { recursive: true }).then(() => writeFile(path.join(this.dir, '..', '.gitignore'), '*\n', { flag: 'wx' }).catch(() => {})) }
  protected async read(key: string) {
    try { return JSON.parse(await readFile(this.file(key), 'utf8')) as Cell } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e }
  }
  protected async write(key: string, cell: Cell | null) {
    await this.open()
    if (!cell) return rm(this.file(key), { force: true })
    const tmp = this.file(key) + '.new'
    await writeFile(tmp, JSON.stringify(cell), { mode: 0o600 })
    await rename(tmp, this.file(key))
  }
}

export class KvStore implements Store {
  constructor(private url: string, private token: string, private send: typeof fetch = fetch, private prefix = 'site:') {}
  private async post<T>(path: string, body: unknown): Promise<T> {
    const r = await this.send(this.url.replace(/\/$/, '') + path, { method: 'POST', headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (!r.ok) throw new Error(`Storage answered ${r.status}`)
    return r.json() as Promise<T>
  }
  private async run<T>(...command: (string | number)[]) { const r = await this.post<{ result: T; error?: string }>('', command); if (r.error) throw new Error('Storage refused a command'); return r.result }
  private key(k: string) { return this.prefix + k }

  async get<T>(key: string) { const s = await this.run<string | null>('GET', this.key(key)); return s == null ? null : JSON.parse(s) as T }
  async set(key: string, value: unknown, seconds?: number) { await this.run('SET', this.key(key), JSON.stringify(value), ...(seconds ? ['EX', Math.ceil(seconds)] : [])) }
  async add(key: string, value: unknown, seconds?: number) { return await this.run<string | null>('SET', this.key(key), JSON.stringify(value), 'NX', ...(seconds ? ['EX', Math.ceil(seconds)] : [])) === 'OK' }
  async count(key: string, by: number, seconds?: number) {
    if (!seconds) return Number(await this.run<number>('INCRBY', this.key(key), by))
    const r = await this.post<{ result: number; error?: string }[]>('/multi-exec', [['INCRBY', this.key(key), by], ['EXPIRE', this.key(key), Math.ceil(seconds), 'NX']])
    if (!Array.isArray(r) || r[0]?.error || r[0]?.result == null) throw new Error('Storage refused a command')
    return Number(r[0].result)
  }
  async drop(key: string) { await this.run('DEL', this.key(key)) }
  async push(key: string, value: unknown, max: number) { await this.post('/multi-exec', [['LPUSH', this.key(key), JSON.stringify(value)], ['LTRIM', this.key(key), 0, max - 1]]) }
  async list<T>(key: string) { return (await this.run<string[]>('LRANGE', this.key(key), 0, -1)).map(s => JSON.parse(s) as T) }
  async pull(key: string, value: unknown) { return Number(await this.run<number>('LREM', this.key(key), 1, JSON.stringify(value))) > 0 }
}

type Env = Record<string, string | undefined>
export function pickStore(env: Env = process.env): Store | null {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL, token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
  if (url && token) return new KvStore(url, token)
  if (env.VERCEL) return null
  return new FileStore(path.join(env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), '.data'), 'store'))
}
export function store(): Store | null {
  const g = globalThis as { __siteStore?: Store | null }
  if (g.__siteStore === undefined) g.__siteStore = pickStore()
  return g.__siteStore
}
