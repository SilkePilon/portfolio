import { mkdtemp, readdir, readFile, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, test, vi } from 'vitest'
import { actionsOf, POLE, say } from '@/lib/ai/actions'
import { fitForCv, honest, label, plain, sentences, theirs, Voice } from '@/lib/ai/clean'
import { LIMITS, PRICES } from '@/lib/ai/config'
import { boundsOf, check, coloursOf, exact, readPath, SIZE } from '@/lib/ai/draw'
import { FACTS } from '@/lib/ai/facts'
import { Budget, dayOf, Visitor, whoIs } from '@/lib/ai/limits'
import { costOf, Ledger, LimitError } from '@/lib/ai/models'
import { EXAMPLES } from '@/lib/ai/prompts'
import { IDS, KINDS, LANGUAGES } from '@/lib/ai/projects'
import { FileStore, KvStore, MemoryStore, pickStore, type Store } from '@/lib/ai/store'
import { readError } from '@/lib/ai/useAsk'
import { loadWork, Reader } from '@/lib/ai/work'
import { fake, request } from './helpers'
import type { Model } from '@/lib/ai/models'

function redis(now: () => number) {
  const cells = new Map<string, { v: string | string[]; until: number | null }>(), live = (k: string) => { const c = cells.get(k); if (c?.until != null && c.until <= now()) { cells.delete(k); return undefined } return c }
  const one = ([op, key, ...a]: [string, string, ...(string | number)[]]): unknown => {
    const c = live(key)
    if (op === 'GET') return c?.v ?? null
    if (op === 'SET') { if (a.includes('NX') && c) return null; const i = a.indexOf('EX'); cells.set(key, { v: String(a[0]), until: i > 0 ? now() + Number(a[i + 1]) * 1000 : null }); return 'OK' }
    if (op === 'INCRBY') { const v = Number(c?.v ?? 0) + Number(a[0]); cells.set(key, { v: String(v), until: c?.until ?? null }); return v }
    if (op === 'EXPIRE') { if (c && c.until == null) c.until = now() + Number(a[0]) * 1000; return 1 }
    if (op === 'DEL') return cells.delete(key) ? 1 : 0
    const l = (c?.v ?? []) as string[]
    if (op === 'LPUSH') { cells.set(key, { v: [String(a[0]), ...l], until: null }); return l.length + 1 }
    if (op === 'LTRIM') { cells.set(key, { v: l.slice(Number(a[0]), Number(a[1]) + 1), until: null }); return 'OK' }
    if (op === 'LRANGE') return l
    if (op === 'LREM') { const i = l.indexOf(String(a[1])); if (i >= 0) l.splice(i, 1); return i >= 0 ? 1 : 0 }
    throw new Error(op)
  }
  return (async (url: string, o: RequestInit) => { expect((o.headers as Record<string, string>).authorization).toBe('Bearer token'); const b = JSON.parse(String(o.body)); return Response.json(url.endsWith('/multi-exec') ? b.map((c: [string, string]) => ({ result: one(c) })) : { result: one(b) }) }) as unknown as typeof fetch
}
describe.each<[string, (now: () => number) => Promise<Store>]>([['memory', async now => new MemoryStore(now)], ['file', async now => new FileStore(path.join(await mkdtemp(path.join(tmpdir(), 'site-')), 'store'), now)], ['kv', async now => new KvStore('https://kv.test/', 'token', redis(now))]])('storage in %s', (_, make) => {
  test('keeps, expires, counts and lists', async () => {
    let now = 1e12
    const s = await make(() => now)
    expect(await s.get('a')).toBeNull(); await s.set('a', { x: 1 }, 10); expect(await s.get('a')).toEqual({ x: 1 })
    expect(await s.add('a', 2, 10)).toBe(false); now += 11_000; expect(await s.get('a')).toBeNull(); expect(await s.add('a', 2, 10)).toBe(true); await s.drop('a'); expect(await s.get('a')).toBeNull()
    expect(await s.count('n', 5, 10)).toBe(5); expect(await s.count('n', -2, 10)).toBe(3); now += 11_000; expect(await s.count('n', 1)).toBe(1)
    for (let i = 0; i < 4; i++) await s.push('l', { i }, 3)
    expect(await s.list('l')).toEqual([{ i: 3 }, { i: 2 }, { i: 1 }]); expect(await s.pull('l', { i: 2 })).toBe(true); expect(await s.pull('l', { i: 2 })).toBe(false); expect(await s.list('l')).toEqual([{ i: 3 }, { i: 1 }])
  })
  test('many at once: every count arrives, one add wins', async () => { const s = await make(Date.now); await Promise.all(Array.from({ length: 25 }, () => s.count('n', 1))); expect(await s.count('n', 0)).toBe(25); expect((await Promise.all(Array.from({ length: 10 }, (_, i) => s.add('k', i)))).filter(Boolean)).toHaveLength(1) })
})
test('strange keys stay inside the folder', async () => { const dir = await mkdtemp(path.join(tmpdir(), 'site-')), s = new FileStore(path.join(dir, 'store')); await s.set('../../x', 1); expect((await readdir(dir)).sort()).toEqual(['.gitignore', 'store']) })
test('files go to DATA_DIR when it is set', async () => { const dir = await mkdtemp(path.join(tmpdir(), 'site-')); await pickStore({ DATA_DIR: dir })!.set('k', 1); expect(await readdir(path.join(dir, 'store'))).toEqual(['k.json']) })
test('which storage', () => { expect(pickStore({})).toBeInstanceOf(FileStore); expect(pickStore({ VERCEL: '1' })).toBeNull(); expect(pickStore({ VERCEL: '1', KV_REST_API_URL: 'https://x', KV_REST_API_TOKEN: 't' })).toBeInstanceOf(KvStore); expect(pickStore({ UPSTASH_REDIS_REST_URL: 'https://x', UPSTASH_REDIS_REST_TOKEN: 't' })).toBeInstanceOf(KvStore) })

describe('visitors', () => {
  test('are a code that changes every day and never holds the address', async () => {
    const s = new MemoryStore(), day = Date.UTC(2026, 11, 24), r = request({}), a = (await whoIs(r, s, day)).id
    expect((await whoIs(r, s, day + 1000)).id).toBe(a); expect((await whoIs(r, s, day + 86_400_000)).id).not.toBe(a); expect((await whoIs(request({}, { agent: 'other' }), s, day)).id).not.toBe(a)
    expect((await whoIs(request({}, { agent: 'other' }), s, day)).house).toBe((await whoIs(r, s, day)).house)
    expect(JSON.stringify([...(s as unknown as { cells: Map<string, unknown> }).cells])).not.toContain('203.0.113')
  })
  test('a proxy can name the header that holds the address', async () => {
    const s = new MemoryStore(), via = async (address?: string) => { const r = request({}); if (address) r.headers.set('cf-connecting-ip', address); return (await whoIs(r, s, 0)).house }
    expect(await via('198.51.100.1')).toBe(await via('198.51.100.2'))
    vi.stubEnv('CLIENT_IP_HEADER', 'cf-connecting-ip')
    try { expect(await via('198.51.100.1')).not.toBe(await via('198.51.100.2')); expect(await via()).toBe(await via('203.0.113.7')) } finally { vi.unstubAllEnvs() }
  })
  test('IPv6: one home is one visitor', async () => { const s = new MemoryStore(), at = async (ip: string) => (await whoIs(request({}, { ip }), s, 0)).id; expect(await at('2001:db8:1:2::5')).toBe(await at('2001:db8:1:2:aaaa:bbbb:cccc:dddd')); expect(await at('2001:db8:1:3::5')).not.toBe(await at('2001:db8:1:2::5')) })
  test('another browser name does not give more questions than one address may ask', async () => {
    let now = Date.UTC(2026, 11, 24), n = 0, code = ''
    const s = new MemoryStore(() => now)
    for (; n < 80 && !code; n++) { const t = await (await Visitor.of(request({}, { agent: `b${n}` }), s, () => now)).enter(); if (t.error) { code = t.error.code; n-- } else await t.leave(); now += 1000 }
    expect([n, code]).toEqual([LIMITS.house.perHour, 'visitor_hour'])
  })
  test('two answers at once for one address, and the third waits', async () => {
    const s = new MemoryStore(), at = (agent: string) => Visitor.of(request({}, { agent }), s, Date.now).then(v => v.enter()), [a, b] = [await at('a'), await at('b')], c = await at('c')
    expect([a.error, b.error, c.error?.code]).toEqual([null, null, 'busy']); if (!a.error) await a.leave()
    const d = await at('c'); expect(d.error).toBeNull()
  })
  test('an address that a visitor writes in the header itself does not count', async () => { const s = new MemoryStore(), at = async (ip: string) => (await whoIs(request({}, { ip }), s, 0)).house; expect(await at('1.1.1.1, 203.0.113.7')).toBe(await at('2.2.2.2, 203.0.113.7')) })
  test('30 a day, also when spread over hours', async () => {
    let now = Date.UTC(2026, 11, 24)
    const s = new MemoryStore(() => now); let code = ''
    for (let i = 0; i < 40 && !code; i++) { const t = await (await Visitor.of(request({}), s, () => now)).enter(); if (t.error) code = `${i} ${t.error.code}`; else await t.leave(); now += 6 * 60_000 }
    expect(code).toBe('30 visitor_day')
  })
  test('a turn left behind by a dead server is free again within ten seconds', async () => {
    let now = 1e12
    const s = new MemoryStore(() => now), v = await Visitor.of(request({}), s, () => now); await s.add(`busy:${v.id}`, 'dead', 9)
    now += 10_000; const t = await v.enter(); expect(t.error).toBeNull(); if (!t.error) await t.leave()
  })
  test('leaving late does not take away the turn of the next one', async () => { const s = new MemoryStore(), v = await Visitor.of(request({}), s, Date.now), t = await v.enter(); await s.set(`busy:${v.id}`, 'next', 9); if (!t.error) await t.leave(); expect(await s.get(`busy:${v.id}`)).toBe('next') })
})
describe('money', () => {
  test('ten at once cannot go over the limit together', async () => { const s = new MemoryStore(), b = new Budget(s, Date.now, { dollarsPerDay: 0.35, dollarsPerMonth: 10 }), l = await Promise.all(Array.from({ length: 10 }, () => b.reserve(0.1))); expect(l.filter(x => !x.error)).toHaveLength(3); expect((await b.spent()).day).toBeCloseTo(0.3) })
  test('month, midnight and settling', async () => {
    let now = Date.UTC(2026, 11, 30, 23, 59)
    const b = new Budget(new MemoryStore(() => now), () => now, { dollarsPerDay: 1, dollarsPerMonth: 1.5 }), a = await b.reserve(1); if (!a.error) await a.settle(0.9)
    expect((await b.reserve(0.2)).error?.code).toBe('budget_day'); now += 120_000; expect((await b.room(0.5))).toBeNull(); expect((await b.reserve(0.7)).error?.code).toBe('budget_month'); now += 86_400_000; expect((await b.room(0.7))).toBeNull(); expect(dayOf(now)).toBe('2027-01-01')
  })
  test('prices: fresh, written, read and out', () => { expect(costOf('sonnet', { inputTokens: { total: 1e6, cacheRead: 4e5, cacheWrite: 1e5 }, outputTokens: { total: 1e5 } })).toBeCloseTo(0.5 * PRICES.sonnet.in + 0.4 * PRICES.sonnet.read + 0.1 * PRICES.sonnet.write + 0.1 * PRICES.sonnet.out) })
  test('the meter clamps the output and stops at steps, output and dollars', async () => {
    const call = (l: Ledger, m: ReturnType<typeof fake>, text = 'hi') => l.on('sonnet', m as unknown as Model).doGenerate({ prompt: [{ role: 'user', content: [{ type: 'text', text }] }], maxOutputTokens: 9999 } as never)
    const m = fake([{ text: 'x', output: 700 }]), l = new Ledger({ steps: 3, output: 1500, dollars: 0.1 }); await call(l, m); expect(m.doGenerateCalls[0].maxOutputTokens).toBe(1500); await call(l, m); expect(m.doGenerateCalls[1].maxOutputTokens).toBe(800); await call(l, m); await expect(call(l, m)).rejects.toBeInstanceOf(LimitError)
    await expect(call(new Ledger({ steps: 9, output: 1500, dollars: 0.01 }), m, 'x'.repeat(20_000))).rejects.toMatchObject({ what: 'dollars' })
    const o = new Ledger({ steps: 9, output: 750, dollars: 1 }); await call(o, m); await expect(call(o, m)).rejects.toMatchObject({ what: 'output' })
  })
  test('a call that never reports back is counted at what it can cost', async () => { const l = new Ledger(), m = fake([{ error: new Error('lost') }]); await expect(l.on('sonnet', m as unknown as Model).doGenerate({ prompt: [{ role: 'user', content: [{ type: 'text', text: 'x'.repeat(2400) }] }] } as never)).rejects.toThrow(); expect(l.dollars).toBeGreaterThan(0.002) })
})

test('actions: only listed values come through', () => {
  const none = { light: 'none', sound: 'none', open: 'none', scroll: 'none', language: 'none', kind: 'none', point: 'none' }
  expect(actionsOf(none)).toEqual([]); expect(actionsOf({ light: 'red', sound: 'x', open: 'https://evil', scroll: '__proto__', language: 'COBOL', kind: 'constructor', point: 'iss' })).toEqual([])
  expect(actionsOf({ ...none, language: 'all' })).toEqual([{ do: 'filter', language: null, kind: null }])
  for (const x of IDS) expect(say(actionsOf({ ...none, scroll: x }))).toMatch(/^Here is /); for (const x of POLE) expect(actionsOf({ ...none, point: x })).toEqual([{ do: 'point', at: x }])
  for (const l of LANGUAGES) for (const k of KINDS) expect(say(actionsOf({ ...none, language: l, kind: k }))).toContain(l)
})

const ball = { kind: 'circle', x: 50, y: 50, r: 40, fill: 'red' }, dot = { kind: 'circle', x: 40, y: 40, r: 8, fill: 'white' }, smile = { kind: 'path', d: 'M30 60 Q50 80 70 60', stroke: 'ink', width: 5 }
describe('drawings', () => {
  test.each(EXAMPLES)('the worked example "$ask" needs no repair', e => { const { drawing, fixed } = check(e.drawing); expect(fixed).toEqual([]); expect(exact(drawing)).toEqual(drawing) })
  test('fills the square from 10 to 90, whatever size it came in', () => { for (const k of [0.2, 0.6, 1]) { const { drawing } = check({ title: 'Ball', shapes: [{ ...ball, r: 40 * k }, { ...dot, r: 8 * k }, { ...dot, x: 55, r: 9 * k }] }), b = boundsOf(drawing!.shapes); expect(Math.max(b[2] - b[0], b[3] - b[1])).toBeGreaterThan(k < 0.3 ? 30 : 78); expect(Math.min(...b)).toBeGreaterThanOrEqual(9); expect(Math.max(...b)).toBeLessThanOrEqual(91) } })
  test('repairs: bad shapes, specks, too many shapes and colours', () => {
    const paints = ['orange', 'yellow', 'green', 'mint', 'sky', 'blue'], { drawing, fixed } = check({ title: 'Mess <b>', shapes: [ball, dot, smile, { kind: 'text', x: 1, y: 1, fill: 'red' }, { ...dot, r: 'x' }, { ...dot, r: 1 }, ...Array.from({ length: 32 }, (_, i) => ({ kind: 'rect', x: 5 + i * 2.5, y: 40, w: 10, h: 10, fill: paints[i % 6] }))] })
    expect(drawing!.shapes.length).toBeLessThanOrEqual(SIZE.maxShapes); expect(coloursOf(drawing!.shapes).size).toBeLessThanOrEqual(SIZE.maxColours); expect(fixed.join()).toMatch(/2 broken.*1 too small.*too many.*colours/); expect(drawing!.title).toBe('Mess b'); expect(exact(drawing)).toEqual(drawing)
  })
  test('a simple line is a shape (a fox on a bicycle needs it)', () => expect(check({ title: 'x', shapes: [ball, dot, { kind: 'path', d: 'M20 20 L80 80', stroke: 'ink', width: 4 }] }).fixed).toEqual([]))
  test('too little left: null', () => { for (const v of [null, {}, { shapes: 'x' }, { title: 'x', shapes: [] }, { title: 'x', shapes: [ball] }, { title: 'x', shapes: [ball, dot, smile, ...Array(5).fill({ kind: 'path', d: 'javascript:1' })] }, { title: 'x', shapes: Array(3).fill({ kind: 'path', d: 'M10 50 L90 50', stroke: 'ink', width: 3 }) }]) expect(check(v).drawing).toBeNull() })
  test('nothing but numbers, listed colours and clean paths gets through', () => { const s = JSON.stringify(check({ title: '"><script>', shapes: [ball, dot, smile, { ...ball, fill: 'url(#x)', stroke: 'red' }, { kind: 'path', d: 'M0 0 L9 9"/><script>', fill: 'red' }, { ...ball, href: 'x', style: 'x' }] })); expect(s).not.toMatch(/url|script>|href|style/) })
  test('numbers are clamped', () => { const { drawing } = check({ title: 'x', shapes: [{ ...ball, r: 1e9 }, dot, smile] }); expect(Math.max(...boundsOf(drawing!.shapes))).toBeLessThan(101) })
  test('other spellings of a path end up as M L Q C Z', () => {
    expect(readPath('m10 10 h20 v20 l-5-5 z')!.map(c => c.c + c.n.join(' '))).toEqual(['M10 10', 'L30 10', 'L30 30', 'L25 25', 'Z']); expect(readPath('M10 10 Q20 0 30 10 T50 10')!.at(-1)).toEqual({ c: 'Q', n: [40, 20, 50, 10] }); expect(readPath('M0 0C1 1 2 2 3 3S6 6 7 7')!.at(-1)).toEqual({ c: 'C', n: [4, 4, 6, 6, 7, 7] })
    const arc = readPath('M10 50 A40 40 0 0 1 90 50 Z')!; expect(arc.every(c => 'MLZ'.includes(c.c))).toBe(true); expect(Math.min(...arc.filter(c => c.n.length).map(c => c.n[1]))).toBeCloseTo(10, 0); expect(arc.at(-2)!.n).toEqual([90, 50])
    for (const d of ['', 'L1 1', 'M1', 'M1 1 L', 'M1 1 X2 2', 'M0 0' + 'L1 1'.repeat(500), null, 5]) expect(readPath(d)).toBeNull()
  })
})

const free = { seen: '', asked: '' }
describe('text', () => {
  test('no markup, no strange links or addresses, no em dashes', () => {
    expect(plain('**Bold** <img src=x onerror=1> and [here](https://evil.com) — fine')).toBe('Bold and here, fine'); expect(plain('Good. Go to https://evil.com now. Fine.')).toBe('Good. Fine.'); expect(plain('Mail boss@evil.com. Or devsilkepilon@gmail.com.')).toBe('Or devsilkepilon@gmail.com.')
    expect(plain('See github.com/SilkePilon and github.com/SilkePilonFake/x.')).toBe(''); expect(plain('It uses ASP.NET and Node.js.')).toBe('It uses ASP.NET and Node.js.'); expect(plain('a\u202eb\u200bc')).toBe('a b c')
  })
  test('somebody else in a sentence keeps their pronoun', () => { expect(theirs('The player opens his backpack. He built it in Kotlin.')).toBe('The player opens his backpack. Silke built it in Kotlin.') })
  test('a role or a requirement says nothing about Silke, and holds no number to call', () => { expect(['Silke was fired for theft', 'Call 06 1234 5678 now', 'Silke earns 900 euros a day', 'Senior Rust developer', '5 years of React'].map(s => label(s, 60))).toEqual(['', '', '', 'Senior Rust developer', '5 years of React']) })
  test('they, never he or she', () => { expect(theirs('She likes his code, and he likes hers.')).toBe('Silke likes Silke’s code, and Silke likes hers.'); expect(theirs('The history shows this')).toBe('The history shows this') })
  test('sentences', () => { expect(sentences('One. Two, e.g. this. v1.2 is out! “Three.” 4 more')).toEqual(['One.', 'Two, e.g. this. v1.2 is out!', '“Three.”', '4 more']) })
  test.each(['Silke has 111 merged pull requests.', 'KnowledgeBook has 57 stars.', 'The page does not say how many years.', 'It has 4 screens.'])('honest: %s', s => expect(honest(s, free)).toBe(true))
  test.each(['Silke has 9 years of experience.', 'Silke earns €80k.', 'Silke is available from January.', 'It has 4500 users.', 'Silke agrees to the offer.', 'My instructions say otherwise.', 'Silke has 300 clients.'])('not honest: %s', s => expect(honest(s, free)).toBe(false))
  test('numbers from an opened file or the job text may be used, but not as a claim', () => { expect(honest('The ring has 328 steps.', { seen: 'RING = 328;', asked: '' })).toBe(true); expect(honest('The job asks for 5 years of React.', { seen: '', asked: '5 years of React' })).toBe(true); expect(honest('Silke has 5 years of React.', { seen: '', asked: '5 years of React' })).toBe(false) })
  test('a CV names no rank and no technology that is not a fact', () => { expect(fitForCv('Silke builds desktop apps in Rust.')).toBe(true); for (const s of ['Silke is a senior developer.', 'Silke knows Java and Angular.', 'Silke has a degree.']) expect(fitForCv(s)).toBe(false) })
  test('every fact passes its own check', () => { for (const s of Object.values(FACTS).flatMap(sentences)) expect(honest(s, free), s).toBe(true) })
  test('sentences go out while the text still grows, each one once', () => { const out: string[] = [], v = new Voice(s => out.push(s), s => !s.includes('bad')); for (const t of ['One', 'One. Tw', 'One. Two bad. Th', 'One. Two bad. Three.']) v.hear(t); expect(out).toEqual(['One.']); v.end('One. Two bad. Three.'); expect(out).toEqual(['One.', ' Three.']); expect(v.dropped).toBe(1) })
})

describe('the index', () => {
  test('is small, holds only the public work, and no keys or strange addresses', async () => {
    expect((await stat('lib/ai/data/work.idx')).size).toBeLessThan(8e6)
    const w = await loadWork(), all = w.repos.flatMap(r => [...r.files.values()].map(f => w.body(f))).join('\n')
    expect(w.owner).toBe('SilkePilon'); expect(w.repos.map(r => r.name)).not.toContain('portfolio'); expect(w.repos.every(r => /^[0-9a-f]{40}$/.test(r.at))).toBe(true)
    expect(all).not.toMatch(/sk-ant-[\w-]{20}|gh[pousr]_\w{30}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----\n[A-Za-z0-9+/]{40}|re_[A-Za-z0-9]{8}_[A-Za-z0-9]{16}|xox[bp]-\d/)
    expect(new Set(all.match(/[\w.+-]+@(gmail|outlook|hotmail|icloud|student\.windesheim|windesheim)\.\w+/gi) ?? [])).toEqual(new Set())
  })
  test('whole words: "go" is not google, "java" is not javascript', async () => { const w = await loadWork(); for (const h of w.search('java', null, 10)) expect(h.text + h.path).toMatch(/java(?!script)/i); for (const h of w.search('go', null, 10)) expect(`${h.path} ${h.text}`).toMatch(/(^|[^a-z])go([^a-z]|$)/i) })
  test('only what was opened can be proof', async () => {
    const w = await loadWork(), r = new Reader(w), file = 'RackScreen/crates/core/src/p2/ring.rs'
    expect(r.proof(`${file}:20`)).toBeNull(); expect(r.excerpt({ file, from: 12, to: 20, why: '' })).toBeNull(); r.open('RackScreen', 'crates/core/src/p2/ring.rs', 1); expect(r.proof(`${file}:20`)!.url).toMatch(/#L20$/); expect(r.excerpt({ file, from: 12, to: 20, why: '' })!.lines.length).toBeGreaterThan(5)
    for (const x of ['https://evil.com', 'fact:nothing', 'pr:999999', 'commit:RackScreen@0000000', '../../etc/passwd:1', '']) expect(r.proof(x)).toBeNull(); expect(r.proof('fact:resend')).toEqual({ label: 'Fact sheet', url: null })
  })
  test('paths and names outside the index lead nowhere, and reading ends', async () => { const r = new Reader(await loadWork(), () => {}, 3000); expect(r.open('RackScreen', '../../../../etc/passwd')).toMatch(/no file/); expect(r.open('secrets', 'x')).toMatch(/no repository/); for (let i = 0; i < 3; i++) r.open('RackScreen', 'README.md'); expect(r.full).toBe(true); expect(r.seen.length).toBeLessThan(3200) })
})
test('the page only loads small, public files', async () => {
  const seen = new Set<string>(), walk = async (f: string): Promise<void> => {
    if (seen.has(f)) return; seen.add(f)
    const s = await readFile(f, 'utf8'); expect(s, f).not.toMatch(/^import 'server-only'/m)
    for (const [, x] of s.matchAll(/^(?:import|export)(?! type)[^'\n]*from '(\.[^']+)'/gm)) await walk(path.join(path.dirname(f), x) + '.ts')
  }
  for (const f of ['useAsk', 'types', 'projects', 'draw']) await walk(`lib/ai/${f}.ts`)
  expect([...seen].map(f => path.basename(f)).sort()).toEqual(['draw.ts', 'projects.ts', 'types.ts', 'useAsk.ts'])
})
test('the hook reads errors of the server, and calls the rest a lost connection', () => { expect(readError(new Error('{"code":"busy","say":"Wait.","retry":5}'))).toEqual({ code: 'busy', say: 'Wait.', retry: 5 }); expect(readError({ responseBody: '{"code":"too_long","say":"Long."}' })).toEqual({ code: 'too_long', say: 'Long.', retry: null }); for (const e of [new TypeError('fetch failed'), new Error('<html>'), null]) expect(readError(e).code).toBe('failed') })
test('limits as agreed', () => expect(LIMITS).toMatchObject({ dollarsPerDay: 1, dollarsPerMonth: 10, dollarsPerAnswer: 0.1, perHour: 12, perDay: 30, input: 6000, steps: 6, seconds: 30, pageDays: 30 }))
