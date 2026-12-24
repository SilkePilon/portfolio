import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { LIMITS } from './config'
import type { Store } from './store'
import type { AskError, ErrorCode, Left } from './types'

export type Limits = typeof LIMITS
const DAY = 86_400_000, HOUR = 3_600_000
export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10)
const toMidnight = (now: number) => Math.ceil((DAY - (now % DAY)) / 1000)
const toNextMonth = (now: number) => { const d = new Date(now); return Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - now) / 1000) }

const SAY: Record<ErrorCode, string> = {
  not_connected: 'The AI is not connected right now. Everything else on this page works.',
  bad_request: 'That question did not arrive in one piece. Please try again.',
  too_long: `That is too long for this box. Keep it under ${LIMITS.input.toLocaleString('en')} characters.`,
  busy: 'Your last question is still being answered. One at a time.',
  visitor_hour: `That is ${LIMITS.perHour} questions in an hour, the most one visitor can ask. Email Silke for the rest.`,
  visitor_day: `That is ${LIMITS.perDay} questions today, the most one visitor can ask. Email Silke for the rest.`,
  budget_day: 'The AI has used up its budget for today. Everything else on this page works.',
  budget_month: 'The AI has used up its budget for this month. Everything else on this page works.',
  blocked: 'This request looks automated, so it was not answered.',
  timeout: 'This took too long, so it was stopped. A smaller question works better.',
  failed: 'The AI did not manage to answer. Please try again.',
}
export const askError = (code: ErrorCode, retry: number | null = null, say = SAY[code]): AskError => ({ code, say, retry })

function network(req: Request) {
  const h = req.headers, named = process.env.CLIENT_IP_HEADER && h.get(process.env.CLIENT_IP_HEADER)
  const ip = (named || (process.env.VERCEL ? h.get('x-vercel-forwarded-for') || h.get('x-real-ip') : h.get('x-forwarded-for')?.split(',').at(-1)) || 'local').split(',')[0].trim()
  if (!ip.includes(':') || ip.startsWith('::ffff:')) return ip.replace('::ffff:', '')
  const [a, b = ''] = ip.split('::'), head = a.split(':').filter(Boolean), tail = b.split(':').filter(Boolean)
  return [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail].slice(0, 4).join(':')
}
const code = (...parts: string[]) => createHash('sha256').update(parts.join('\n')).digest('base64url').slice(0, 22)
export async function whoIs(req: Request, store: Store, now: number) {
  const key = `salt:${dayOf(now)}`
  let salt = await store.get<string>(key)
  if (!salt) { await store.add(key, randomBytes(24).toString('base64url'), 2 * 86_400); salt = await store.get<string>(key) }
  const at = network(req)
  return { id: code(salt!, at, req.headers.get('user-agent') ?? ''), house: code(salt!, at) }
}

const left = (times: number[], now: number, L: Pick<Limits, 'perHour' | 'perDay'>): Left => { const day = Math.max(0, L.perDay - times.length); return { day, hour: Math.min(day, Math.max(0, L.perHour - times.filter(t => t > now - HOUR).length)) } }

const HOLD = 9

export class Visitor {
  private constructor(private store: Store, readonly id: string, private house: string, private now: () => number, private L: Limits) {}
  static async of(req: Request, store: Store, now: () => number, L: Limits = LIMITS) { const w = await whoIs(req, store, now()); return new Visitor(store, w.id, w.house, now, L) }
  private async times(who = this.id) { const today = dayOf(this.now()); return ((await this.store.get<number[]>(`asked:${who}`)) ?? []).filter(t => dayOf(t) === today) }

  async left() { const [mine, all] = await Promise.all([this.times(), this.times(this.house)]); return this.both(mine, all) }
  private both(mine: number[], all: number[]): Left { const now = this.now(), a = left(mine, now, this.L), b = left(all, now, this.L.house); return { hour: Math.min(a.hour, b.hour), day: Math.min(a.day, b.day) } }
  async enter(): Promise<{ error: AskError } | { error: null; left: Left; leave: () => Promise<void>; giveBack: () => Promise<Left> }> {
    const mine = randomBytes(6).toString('hex'), taken: string[] = [], drop = () => Promise.all(taken.map(async k => { if (await this.store.get(k) === mine) await this.store.drop(k) }))
    const take = async () => {
      if (!taken.length && await this.store.add(`busy:${this.id}`, mine, HOLD)) taken.push(`busy:${this.id}`)
      if (taken.length === 1) for (let i = 0; i < this.L.house.atOnce; i++) if (await this.store.add(`busy:${this.house}:${i}`, mine, HOLD)) { taken.push(`busy:${this.house}:${i}`); break }
      return taken.length === 2
    }
    let free = await take()
    for (let i = 0; !free && i < 5; i++) { await new Promise(r => setTimeout(r, 300)); free = await take() }
    if (!free) { const own = !taken.length; await drop(); return { error: askError('busy', HOLD, own ? undefined : 'Others at your address are asking right now. Try again in a few seconds.') } }
    let last: Promise<void> = Promise.resolve()
    const beat = setInterval(() => { last = Promise.all(taken.map(k => this.store.set(k, mine, HOLD))).then(() => {}, () => {}) }, (HOLD * 1000) / 3)
    const leave = async () => { clearInterval(beat); await last; await drop() }
    try {
      const now = this.now(), whos = [this.id, this.house], lists = await Promise.all(whos.map(w => this.times(w)))
      for (const [i, L] of [this.L, this.L.house].entries()) {
        const times = lists[i], hour = times.filter(t => t > now - HOUR), many = (n: number, when: string) => (i ? `That is ${n} questions ${when} from your address, the most one address can ask. Email Silke for the rest.` : undefined)
        if (times.length >= L.perDay) { await leave(); return { error: askError('visitor_day', toMidnight(now), many(L.perDay, 'today')) } }
        if (hour.length >= L.perHour) { await leave(); return { error: askError('visitor_hour', Math.ceil((hour[hour.length - L.perHour] + HOUR - now) / 1000), many(L.perHour, 'in an hour')) } }
      }
      const save = (i: number, t: number[]) => this.store.set(`asked:${whos[i]}`, t, 86_400)
      await Promise.all(lists.map((l, i) => save(i, [...l, now])))
      const giveBack = async () => {
        const [a, b] = await Promise.all(whos.map(async (w, i) => { const t = await this.times(w), at = t.lastIndexOf(now); if (at >= 0) t.splice(at, 1); await save(i, t); return t }))
        return this.both(a, b)
      }
      return { error: null, left: this.both([...lists[0], now], [...lists[1], now]), leave, giveBack }
    } catch (e) { await leave().catch(() => {}); throw e }
  }
}

const micro = (dollars: number) => Math.ceil(dollars * 1e6)
export class Budget {
  constructor(private store: Store, private now: () => number, private L: Pick<Limits, 'dollarsPerDay' | 'dollarsPerMonth'> = LIMITS) {}
  private keys(now: number) { return { day: `spent:${dayOf(now)}`, month: `spent:${dayOf(now).slice(0, 7)}` } }
  async spent() { const k = this.keys(this.now()), [d, m] = await Promise.all([this.store.get<number>(k.day), this.store.get<number>(k.month)]); return { day: Number(d ?? 0) / 1e6, month: Number(m ?? 0) / 1e6 } }
  async room(dollars: number): Promise<AskError | null> { const s = await this.spent(); return this.verdict(s.day + dollars, s.month + dollars) }
  private verdict(day: number, month: number): AskError | null {
    const slack = 1e-9
    if (month > this.L.dollarsPerMonth + slack) return askError('budget_month', toNextMonth(this.now()))
    if (day > this.L.dollarsPerDay + slack) return askError('budget_day', toMidnight(this.now()))
    return null
  }
  async reserve(dollars: number): Promise<{ error: AskError } | { error: null; lower: (most: number) => Promise<void>; settle: (real: number) => Promise<void> }> {
    const k = this.keys(this.now()), add = (n: number) => Promise.all([this.store.count(k.day, n, 3 * 86_400), this.store.count(k.month, n, 40 * 86_400)]), first = micro(dollars), [day, month] = await add(first)
    let held = first
    const error = this.verdict(day / 1e6, month / 1e6)
    if (error) { await add(-held); return { error } }
    const to = async (n: number) => { const d = n - held; held = n; if (d) await add(d) }
    return { error: null, lower: async most => { if (micro(most) < held) await to(micro(most)) }, settle: real => to(micro(real)) }
  }
}
