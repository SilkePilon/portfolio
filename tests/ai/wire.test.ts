import { expect, test } from 'vitest'
import { pickModels } from '@/lib/ai/models'
import { MemoryStore } from '@/lib/ai/store'
import { sorted, run, spent, type Turn } from './helpers'

type Body = { model: string; stream?: boolean; max_tokens: number; system: { text: string; cache_control?: unknown }[]; messages: { role: string; content: { type: string; cache_control?: unknown }[] }[]; tools?: { name: string }[]; tool_choice?: { type: string }; thinking?: { type: string }; temperature?: number; output_config?: { effort?: string; format?: { type: string; schema: unknown } } }
type Block = { type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: unknown }
const KEY = 'sk-ant-test-0123456789'
function api(answers: { blocks: Block[]; stop: string; read?: number; write?: number }[]) {
  const calls: { url: string; body: Body; headers: Headers }[] = []
  const send = (async (url: string, o: RequestInit) => {
    const body = JSON.parse(String(o.body)) as Body, a = answers[calls.length]
    calls.push({ url: String(url), body, headers: new Headers(o.headers) })
    const usage = { input_tokens: 100, cache_read_input_tokens: a.read ?? 0, cache_creation_input_tokens: a.write ?? 0, output_tokens: 50 }, base = { id: 'msg_1', type: 'message', role: 'assistant', model: body.model }
    if (!body.stream) return Response.json({ ...base, content: a.blocks, stop_reason: a.stop, stop_sequence: null, usage })
    const events: object[] = [{ type: 'message_start', message: { ...base, content: [], stop_reason: null, stop_sequence: null, usage: { ...usage, output_tokens: 1 } } }]
    a.blocks.forEach((b, index) => events.push(
      { type: 'content_block_start', index, content_block: b.type === 'text' ? { type: 'text', text: '' } : { ...b, input: {} } },
      { type: 'content_block_delta', index, delta: b.type === 'text' ? { type: 'text_delta', text: b.text } : { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } }, { type: 'content_block_stop', index }))
    events.push({ type: 'message_delta', delta: { stop_reason: a.stop, stop_sequence: null }, usage: { output_tokens: 50 } }, { type: 'message_stop' })
    return new Response(events.map(e => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } })
  }) as typeof fetch
  return { calls, models: pickModels({ ANTHROPIC_API_KEY: KEY }, send)! }
}
const form = (v: unknown) => ({ blocks: [{ type: 'text' as const, text: JSON.stringify((v as Turn).form ?? v) }], stop: 'end_turn' })
const closed = (s: unknown): boolean => !s || typeof s !== 'object' || (((s as { type?: string }).type !== 'object' || (s as { additionalProperties?: unknown }).additionalProperties === false) && Object.values(s).every(closed))
const marks = (b: Body) => [...b.system, ...b.messages.flatMap(m => m.content)].filter(x => x.cache_control).length

test('no key, no models; the address is always the API itself', () => { expect(pickModels({})).toBeNull(); expect(pickModels({ ANTHROPIC_API_KEY: ' ' })).toBeNull(); expect(pickModels({ AI_GATEWAY_API_KEY: 'x', VERCEL_OIDC_TOKEN: 'x', VERCEL: '1' })).toBeNull() })

test('a code question with a look-up: cache, form, tools and cost', async () => {
  const w = api([form(sorted({ what: 'code', repo: 'RackScreen', search: ['ring'] })), { blocks: [{ type: 'tool_use', id: 't1', name: 'open', input: { repo: 'RackScreen', path: 'crates/core/src/p2/ring.rs', from: 1 } }], stop: 'tool_use', write: 6000 }, { ...form({ say: 'It draws arcs.', excerpts: [], sources: ['RackScreen/crates/core/src/p2/ring.rs:20'] }), read: 6000, write: 1500 }])
  const log: string[] = [], r = await run('How does RackScreen draw its dials?', w.models, { log: l => { log.push(l) } }), [sort, one, two] = w.calls.map(c => c.body)
  expect(r.text).toBe('It draws arcs.'); expect(r.data('sources')[0].list).toHaveLength(1)
  expect(w.calls.every(c => c.url === 'https://api.anthropic.com/v1/messages' && c.headers.get('x-api-key') === KEY)).toBe(true)
  expect(sort).toMatchObject({ model: 'claude-haiku-5-5', thinking: { type: 'disabled' }, output_config: { effort: 'low' } }); expect(sort.max_tokens).toBe(350)
  for (const b of [one, two]) {
    expect(b.model).toBe('claude-sonnet-5-6'); expect(b.stream).toBe(true); expect(b.thinking?.type ?? 'adaptive').toBe('adaptive'); expect(b.temperature).toBeUndefined(); expect(b.output_config?.effort).toBe('low')
    expect(b.tools!.map(t => t.name).sort()).toEqual(['files', 'history', 'open', 'search']); expect(b.tool_choice?.type).toBe('auto'); expect(b.max_tokens).toBeLessThanOrEqual(3000)
    expect(b.system[0].cache_control).toEqual({ type: 'ephemeral' }); expect(marks(b)).toBe(2)
  }
  expect(JSON.stringify(two.system)).toBe(JSON.stringify(one.system)); expect(JSON.stringify(two.tools)).toBe(JSON.stringify(one.tools)); expect(two.messages[0].content.map(({ cache_control: _, ...x }) => x)).toEqual(one.messages[0].content.map(({ cache_control: _, ...x }) => x)); expect(two.messages.at(-1)!.content.at(-1)!.cache_control).toBeTruthy()
  expect(await spent(r.store)).toBeCloseTo((100 * 0.1 + 50 * 0.5 + 100 * 2 + 6000 * 2.5 + 50 * 10 + 100 * 2 + 6000 * 0.1 + 1500 * 2.5 + 50 * 10) / 1e6, 6)
  expect(log.join() + r.all).not.toContain(KEY); expect(log.join()).not.toContain('dials')
})
test.each([['facts', { say: 'Yes.', sources: [], projects: [] }], ['cv', { say: 'Here.', role: 'Dev', summary: 'Silke builds apps in Rust.', projects: ['tide'], skills: ['rust'], email: { subject: 'Hi', body: 'Hi Silke,' } }], ['page', { say: 'Ready.', title: 'For you', text: 'Silke builds apps in Rust.', projects: ['tide'] }], ['fit', { say: 'No match.', role: 'Dev', company: '', rows: [], projects: [] }], ['draw', { ok: false, title: '', shapes: [] }]])('%s: native form, closed schema, never a forced tool', async (what, answer) => {
  const w = api([form(sorted({ what, subject: 'x' })), form(answer)]), r = await run('Something long enough to be a question about a role, with requirements in it.', w.models), b = w.calls[1].body
  expect(r.data('problem')).toEqual([])
  for (const { body } of w.calls) { expect(body.output_config!.format!.type).toBe('json_schema'); expect(closed(body.output_config!.format!.schema)).toBe(true); expect(body.tool_choice?.type ?? 'auto').toBe('auto') }
  expect(b.system[0].cache_control).toEqual({ type: 'ephemeral' })
})
test.each([['refusal', /safety check/], ['schema_enforcement_failed', /thrown away/], ['max_tokens', /more than one answer/]])('stop reason %s', async (stop, say) => {
  const w = api([form(sorted({})), { ...form({ say: 'Silke studies at Windesheim.', sources: ['fact:study'], projects: [] }), stop }]), r = await run('Where does Silke study?', w.models)
  expect(r.data('problem')[0].say).toMatch(say); expect(r.data('sources')).toEqual([])
})
test('a refusal while sorting ends it there', async () => { const w = api([{ blocks: [], stop: 'refusal' }]), r = await run('something', w.models); expect(w.calls).toHaveLength(1); expect(r.data('problem')[0].say).toMatch(/safety check/) })
test('a wrong key: a plain sentence, no cost, no key in the log', async () => {
  const log: string[] = [], m = pickModels({ ANTHROPIC_API_KEY: KEY }, (async () => Response.json({ type: 'error', error: { type: 'authentication_error', message: `invalid x-api-key ${KEY}` } }, { status: 401 })) as typeof fetch)!, store = new MemoryStore(), r = await run('hi there', m, { store, log: l => { log.push(l) } })
  expect(r.data('problem')[0].code).toBe('failed'); expect(await spent(store)).toBe(0); expect(r.all + log.join()).not.toContain('sk-ant'); expect(log.join()).toContain('401')
})
