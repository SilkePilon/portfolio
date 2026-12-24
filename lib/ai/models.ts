import 'server-only'
import { createAnthropic } from '@ai-sdk/anthropic'
import { wrapLanguageModel } from 'ai'
import { LIMITS, MODELS, PRICES, type ModelName } from './config'

export type Model = ReturnType<typeof wrapLanguageModel>
export type Models = Record<ModelName, Model>

export function pickModels(env: Record<string, string | undefined> = process.env, send?: typeof fetch): Models | null {
  const apiKey = env.ANTHROPIC_API_KEY?.trim()
  if (!apiKey) return null
  const claude = createAnthropic({ apiKey, baseURL: 'https://api.anthropic.com/v1', ...(send ? { fetch: send } : {}) })
  return { sonnet: claude(MODELS.sonnet) as Model, haiku: claude(MODELS.haiku) as Model }
}

type Usage = { inputTokens: { total?: number; cacheRead?: number; cacheWrite?: number }; outputTokens: { total?: number } }
export function costOf(name: ModelName, u: Usage) {
  const p = PRICES[name], read = u.inputTokens.cacheRead ?? 0, write = u.inputTokens.cacheWrite ?? 0, fresh = Math.max(0, (u.inputTokens.total ?? 0) - read - write)
  return (fresh * p.in + read * p.read + write * p.write + (u.outputTokens.total ?? 0) * p.out) / 1e6
}
export const tokensOf = (characters: number) => Math.ceil(characters / 2.4)

export class Halted extends Error { constructor(readonly why: 'refused' | 'broken' | 'cut') { super(`Result thrown away: ${why}`); this.name = 'Halted' } }
export function whole(finishReason: string | undefined) {
  if (finishReason !== 'stop') throw new Halted(finishReason === 'content-filter' ? 'refused' : finishReason === 'length' ? 'cut' : 'broken')
}

export class LimitError extends Error { constructor(readonly what: 'steps' | 'output' | 'dollars') { super(`Answer limit reached: ${what}`); this.name = 'LimitError' } }

type Open = { name: ModelName; input: number; size: number; heard: number }
const sizeOf = (p: { prompt: unknown; tools?: unknown; responseFormat?: unknown }) => JSON.stringify([p.prompt, p.tools, p.responseFormat]).length

export class Ledger {
  calls = 0
  readonly notes: string[] = []
  private paid = 0
  private tokens = 0
  private open = new Map<object, Open>()
  private last = new Map<ModelName, { size: number; tokens: number; cached: number }>()
  constructor(private L: { steps: number; output: number; dollars: number } = { steps: LIMITS.steps, output: LIMITS.output, dollars: LIMITS.dollarsPerAnswer }) {}
  private guess = (o: Open) => o.input + (tokensOf(o.heard) * PRICES[o.name].out) / 1e6
  private input(name: ModelName, p: { prompt: unknown; tools?: unknown; responseFormat?: unknown; toolChoice?: { type: string } }) {
    const size = sizeOf(p), l = this.last.get(name), price = PRICES[name]
    if (!l || size < l.size) return (tokensOf(size) * price.write) / 1e6
    const cached = p.toolChoice?.type === 'none' ? 0 : l.cached
    return (cached * price.read + (l.tokens - cached + tokensOf(size - l.size)) * price.write) / 1e6
  }
  room(output: number, dollars: number) { this.L = { ...this.L, output, dollars: Math.min(dollars, this.L.dollars) } }
  get dollars() { let d = this.paid; for (const o of this.open.values()) d += this.guess(o); return d }
  get output() { let t = this.tokens; for (const o of this.open.values()) t += tokensOf(o.heard); return t }
  get outputLeft() { return Math.max(0, this.L.output - this.output) }
  get stepsLeft() { return Math.max(0, this.L.steps - this.calls) }
  get dollarsLeft() { return Math.max(0, this.L.dollars - this.dollars) }

  on(name: ModelName, model: Model): Model {
    const start = (p: Parameters<typeof sizeOf>[0]) => { const o: Open = { name, input: this.input(name, p), size: sizeOf(p), heard: 0 }; this.calls++; this.open.set(o, o); return o }
    const done = (o: Open, u: Usage | null) => {
      if (!this.open.delete(o)) return
      const known = u?.inputTokens.total != null && u.outputTokens.total != null
      this.paid += known ? costOf(name, u) : this.guess(o)
      this.tokens += known ? u.outputTokens.total! : tokensOf(o.heard)
      const write = u?.inputTokens.cacheWrite ?? 0, read = u?.inputTokens.cacheRead ?? 0
      if (known) this.last.set(name, { size: o.size, tokens: u.inputTokens.total!, cached: read + write })
      this.notes.push(known ? `${name} ${u.inputTokens.total! - write - read}+${write}w+${read}r>${u.outputTokens.total}` : `${name} unknown`)
    }
    const failed = (o: Open, e: unknown) => { if ((e as { statusCode?: number })?.statusCode) this.open.delete(o); else done(o, null) }
    return wrapLanguageModel({
      model,
      middleware: {
        specificationVersion: 'v4',
        transformParams: async ({ params }) => {
          if (this.stepsLeft < 1) throw new LimitError('steps')
          const forOutput = Math.floor((this.dollarsLeft - this.input(name, params)) / (PRICES[name].out / 1e6))
          if (forOutput < 100) throw new LimitError('dollars')
          if (this.outputLeft < 100) throw new LimitError('output')
          return { ...params, maxOutputTokens: Math.min(params.maxOutputTokens ?? Infinity, this.outputLeft, forOutput) }
        },
        wrapGenerate: async ({ doGenerate, params }) => {
          const o = start(params)
          try { const r = await doGenerate(); done(o, r.usage); return r } catch (e) { failed(o, e); throw e }
        },
        wrapStream: async ({ doStream, params }) => {
          const o = start(params)
          try {
            const r = await doStream()
            return { ...r, stream: r.stream.pipeThrough(new TransformStream({
              transform(part, out) {
                if (part.type === 'text-delta' || part.type === 'reasoning-delta' || part.type === 'tool-input-delta') o.heard += part.delta.length
                if (part.type === 'finish') done(o, part.usage)
                out.enqueue(part)
              },
              flush() { done(o, null) },
            })) }
          } catch (e) { failed(o, e); throw e }
        },
      },
    })
  }
}
