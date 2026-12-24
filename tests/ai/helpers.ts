import { simulateReadableStream } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { ask, type Deps } from '@/lib/ai/answer'
import { human } from '@/lib/ai/guard'
import type { Model, Models } from '@/lib/ai/models'
import { MemoryStore } from '@/lib/ai/store'
import type { AskData } from '@/lib/ai/types'
import { loadWork } from '@/lib/ai/work'

type Finish = 'stop' | 'tool-calls' | 'length' | 'content-filter' | 'error'
export type Turn = { form?: unknown; text?: string; tools?: { name: string; input: unknown }[]; finish?: Finish; input?: number; output?: number; error?: Error; wait?: number }
const usage = (t: Turn) => ({ inputTokens: { total: t.input ?? 1000, noCache: t.input ?? 1000, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: t.output ?? 100, text: t.output ?? 100, reasoning: 0 } })
const finish = (t: Turn) => ({ unified: t.finish ?? (t.tools ? 'tool-calls' as const : 'stop' as const), raw: undefined })
const textOf = (t: Turn) => t.text ?? (t.form === undefined ? '' : JSON.stringify(t.form))
const pause = (ms: number | undefined, signal?: AbortSignal) => ms ? new Promise<void>((ok, no) => { const x = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(x); no(new DOMException('Stopped', 'AbortError')) }) }) : Promise.resolve()

export function fake(turns: Turn[]) {
  let at = 0
  const next = () => { const t = turns[Math.min(at++, turns.length - 1)]; if (!t) throw new Error('No turn left'); return t }
  return new MockLanguageModelV4({
    doGenerate: async o => {
      const t = next(); await pause(t.wait, o.abortSignal); if (t.error) throw t.error
      return { content: textOf(t) ? [{ type: 'text' as const, text: textOf(t) }] : [], finishReason: finish(t), usage: usage(t), warnings: [] }
    },
    doStream: async o => {
      const t = next(); await pause(t.wait, o.abortSignal); if (t.error) throw t.error
      const s = textOf(t), bits = s.match(/[\s\S]{1,40}/g) ?? []
      return { stream: simulateReadableStream({ chunks: [
        { type: 'stream-start' as const, warnings: [] },
        ...(t.tools ?? []).map((c, i) => ({ type: 'tool-call' as const, toolCallId: `c${at}-${i}`, toolName: c.name, input: JSON.stringify(c.input) })),
        ...(bits.length ? [{ type: 'text-start' as const, id: 't' }, ...bits.map(delta => ({ type: 'text-delta' as const, id: 't', delta })), { type: 'text-end' as const, id: 't' }] : []),
        { type: 'finish' as const, finishReason: finish(t), usage: usage(t) },
      ] }) }
    },
  })
}
export const EMPTY = { what: 'facts', light: 'none', sound: 'none', open: 'none', scroll: 'none', language: 'none', topic: 'none', point: 'none', search: [] as string[], repo: 'none', role: '', subject: '', decent: true }
export const sorted = (o: Partial<typeof EMPTY>): Turn => ({ form: { ...EMPTY, ...o } })
export const models = (haiku: Turn[], sonnet: Turn[] = []) => { const h = fake(haiku), s = fake(sonnet); return { haiku: h, sonnet: s, both: { haiku: h as unknown as Model, sonnet: s as unknown as Model } satisfies Models } }

export const request = (body: unknown, o: { ip?: string; agent?: string; method?: string; headers?: Record<string, string>; signal?: AbortSignal; path?: string } = {}) =>
  new Request('https://site.test/api/' + (o.path ?? 'ask'), { method: o.method ?? 'POST', signal: o.signal, headers: { 'content-type': 'application/json', 'x-forwarded-for': o.ip ?? '203.0.113.7', 'user-agent': o.agent ?? 'test', ...o.headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })

export type Part = { type: string; id?: string; data?: any; delta?: string } // eslint-disable-line @typescript-eslint/no-explicit-any
export async function read(r: Response) {
  const parts = (await r.text()).split('\n\n').map(l => l.replace(/^data: /, '')).filter(l => l && l !== '[DONE]').map(l => JSON.parse(l) as Part)
  const data = <K extends keyof AskData>(k: K) => parts.filter(p => p.type === `data-${k}`).map(p => p.data as AskData[K])
  return { parts, data, text: parts.filter(p => p.type === 'text-delta').map(p => p.delta).join(''), all: JSON.stringify(parts) }
}
export const TALK = 'talk-0001'
export async function run(text: string, m: Models, o: Partial<Deps> & { talk?: string; agent?: string; ip?: string; signal?: AbortSignal } = {}) {
  const store = o.store ?? new MemoryStore(), { response, done } = await ask(request({ talk: o.talk ?? TALK, text }, o), { models: m, work: loadWork, human, ...o, store })
  const answer = response.headers.get('content-type')?.includes('event-stream') ? await read(response) : { parts: [], data: () => [], text: '', all: '', error: await response.json() }
  await done
  return { status: response.status, error: null, ...answer, store } as Awaited<ReturnType<typeof read>> & { status: number; error: { code: string; say: string; retry: number | null } | null; store: NonNullable<Deps['store']> }
}
export const sent = (m: MockLanguageModelV4) => [...m.doGenerateCalls, ...m.doStreamCalls].map(c => ({
  rules: c.prompt.filter(x => x.role === 'system').map(x => x.content).join('\n'), material: JSON.stringify(c.prompt.filter(x => x.role !== 'system')), choice: c.toolChoice?.type, tools: c.tools?.length ?? 0, max: c.maxOutputTokens,
}))
export const spent = async (s: NonNullable<Deps['store']>) => { const day = new Date().toISOString().slice(0, 10); return Number(await s.get(`spent:${day}`) ?? 0) / 1e6 }
