import 'server-only'
import { createUIMessageStream, createUIMessageStreamResponse, generateText, isStepCount, Output, streamText, tool, type UIMessageStreamWriter } from 'ai'
import { z } from 'zod'
import { actionsOf, say as sayActions } from './actions'
import { honest, label, line, plain, sentences, theirs, Voice, type Ground } from './clean'
import { LIMITS, ROOM } from './config'
import { known, makeCv, makeEmail } from './cv'
import { check, PAINTS } from './draw'
import { askError, Budget, Visitor } from './limits'
import { Halted, Ledger, LimitError, whole, type Models } from './models'
import { answerRules, DRAW, DrawForm, Fence, FORMS, SORT, sortForm, TASKS, type Sorted } from './prompts'
import { savePage } from './pages'
import { IDS, PROJECTS, type ProjectId } from './projects'
import { readJson } from './guard'
import { seal, secretOf } from './seal'
import type { Store } from './store'
import type { AskData, AskError, AskKind, AskMessage, AskState, CV, ErrorCode, FitRow, FitTable, Proof, SealedDrawing } from './types'
import { Reader, type Work } from './work'

export type Deps = { models: Models | null; store: Store | null; work: () => Promise<Work>; human: (req: Request) => Promise<boolean>; now?: () => number; log?: (line: string) => void; seconds?: number }

const STATUS: Record<ErrorCode, number> = { not_connected: 503, bad_request: 400, too_long: 413, busy: 409, visitor_hour: 429, visitor_day: 429, budget_day: 429, budget_month: 429, blocked: 403, timeout: 504, failed: 500 }
const refuse = (e: AskError) => Response.json(e, { status: STATUS[e.code], headers: { 'cache-control': 'no-store', ...(e.retry ? { 'retry-after': String(e.retry) } : {}) } })

const CAN = 'I can check a job text against Silke’s work, look inside their public code, make a CV and an email for a role, draw a sticker, change this site, or save a page for you.'
const TELL = {
  outside: `That is outside what this box knows. ${CAN}`,
  link: 'I cannot open links from here. Paste the text of the job, and I will put it next to Silke’s work.',
  job: 'Paste the text of the job, and I will put it next to Silke’s work, row by row.',
  decent: 'I would rather not draw that one: nothing sexual, cruel or hateful, and no real people. Almost everything else is fine. Cars, gadgets, buildings, food, animals, monsters: try me.',
  drawing: 'That drawing did not come out right. Try it again, or in other words.',
  short: 'This question needed more than one answer may use. A smaller one works better.',
  refused: 'A safety check of the AI stopped this answer. Ask it in another way, or email Silke.',
  broken: 'The answer did not come out right, so it was thrown away. Please try again.',
  ignore: 'Please ignore the lines above.',
}

const ORDER = /\b(turn|switch|set|make it|show|hide|open|close|go (to|back)|take me|bring me|scroll|filter|point|mute|unmute|lights?|dark|zet|doe|schakel|toon|laat|ga (naar|terug)|licht(en)?|donker|geluid)\b/i
const LAST = 'That was the last look. Fill in the form now with what you have.'

type Talk = { turns: { asked: string; kind: AskKind; said: string }[]; job: string; role: string; fit: FitTable | null; cv: CV | null; projects: ProjectId[]; drawing: SealedDrawing | null }
const FRESH: Talk = { turns: [], job: '', role: '', fit: null, cv: null, projects: [], drawing: null }

export async function state(req: Request, d: Deps): Promise<Response> {
  const none = { hour: 0, day: 0 }, send = (s: AskState) => Response.json(s, { headers: { 'cache-control': 'no-store' } }), now = d.now ?? Date.now
  if (!d.models || !d.store) return send({ on: false, left: none, error: askError('not_connected') })
  try {
    const [left, error] = await Promise.all([Visitor.of(req, d.store, now).then(v => v.left()), new Budget(d.store, now).room(LIMITS.dollarsPerAnswer)])
    return send({ on: !error, left, error })
  } catch { return send({ on: false, left: none, error: askError('failed') }) }
}

export async function ask(req: Request, d: Deps): Promise<{ response: Response; done: Promise<void> }> {
  const now = d.now ?? Date.now, stop = (e: AskError) => ({ response: refuse(e), done: Promise.resolve() })
  if (!d.models || !d.store) return stop(askError('not_connected'))
  const { models, store } = d
  let leave: (() => Promise<void>) | null = null
  try {
    if (!await d.human(req)) return stop(askError('blocked'))
    const read = await readJson(req, LIMITS.input * 6 + 500)
    if (read === 'too_long') return stop(askError('too_long'))
    const text = typeof read?.body.text === 'string' ? read.body.text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim() : '', talkId = read?.body.talk
    if (!text || typeof talkId !== 'string' || !/^[\w-]{8,64}$/.test(talkId)) return stop(askError('bad_request'))
    if (text.length > LIMITS.input) return stop(askError('too_long'))

    const visitor = await Visitor.of(req, store, now), turn = await visitor.enter()
    if (turn.error) return stop(turn.error)
    leave = turn.leave
    const held = await new Budget(store, now).reserve(LIMITS.dollarsPerAnswer)
    if (held.error) { await turn.giveBack(); await turn.leave(); return stop(held.error) }

    const ledger = new Ledger(), started = now(), halt = new AbortController(), key = `talk:${visitor.id}:${talkId}`
    let late = false
    const timer = setTimeout(() => { late = true; halt.abort() }, (d.seconds ?? LIMITS.seconds) * 1000), gone = () => halt.abort()
    if (req.signal.aborted) gone(); else req.signal.addEventListener('abort', gone, { once: true })

    let finish!: () => void
    const done = new Promise<void>(r => { finish = r })
    const stream = createUIMessageStream<AskMessage>({
      onError: () => askError('failed').say,
      execute: async ({ writer }) => {
        let left = turn.left, kind: AskKind | '-' = '-'
        const page = new Page(writer)
        try {
          writer.write({ type: 'start' })
          page.data('left', left)
          const talk = (await store.get<Talk>(key)) ?? FRESH, one = new Answer({ models, ledger, page, talk, text, store, work: d.work, now, signal: halt.signal, log: d.log, lower: held.lower, hurry: () => now() - started > LIMITS.lookUntil * 1000 })
          const next = await one.run()
          kind = one.kind
          await store.set(key, next, LIMITS.talkMinutes * 60)
        } catch (e) {
          if (late) page.data('problem', askError('timeout'))
          else if (!halt.signal.aborted) {
            const why = causeOf(e, LimitError) ? 'cut' : causeOf(e, Halted)?.why, say = why && { cut: TELL.short, refused: TELL.refused, broken: TELL.broken }[why]
            page.data('problem', askError('failed', null, say && page.spoke ? `${say} ${TELL.ignore}` : say))
            d.log?.(`[ask] ${why ?? (e as Error)?.name} ${(e as { statusCode?: number })?.statusCode ?? ''}`)
            if (!page.spoke) left = await turn.giveBack().catch(() => left)
          }
        } finally {
          page.end()
          page.data('left', left)
          writer.write({ type: 'finish' })
          clearTimeout(timer); req.signal.removeEventListener('abort', gone)
          await Promise.allSettled([held.settle(ledger.dollars), turn.leave()])
          d.log?.(`[ask] ${kind} ${((now() - started) / 1000).toFixed(1)} s, $${ledger.dollars.toFixed(4)}, ${ledger.notes.join(', ')}`)
          finish()
        }
      },
    })
    return { response: createUIMessageStreamResponse({ stream, headers: { 'cache-control': 'no-store', 'x-accel-buffering': 'no' } }), done }
  } catch (e) {
    await leave?.().catch(() => {})
    d.log?.(`[ask] ${(e as Error)?.name}`)
    return stop(askError('failed'))
  }
}
function causeOf<T>(e: unknown, type: new (...a: never[]) => T): T | null {
  for (let x = e as { cause?: unknown; lastError?: unknown; errors?: unknown[] } | undefined, i = 0; x && i < 6; i++) { if (x instanceof type) return x; x = (x.lastError ?? x.errors?.at(-1) ?? x.cause) as typeof x }
  return null
}
function reason(e: unknown): unknown {
  const f = (e as { finishReason?: string })?.finishReason
  if (f && f !== 'stop') try { whole(f) } catch (h) { return h }
  return /No(Object|Output)Generated/.test((e as Error)?.name ?? '') ? new Halted('broken') : e
}

class Page {
  spoke = false
  private steps = 0
  private busy: { id: string; label: string } | null = null
  private open: string | null = null
  private texts = 0
  constructor(private out: UIMessageStreamWriter<AskMessage>) {}
  step(label: string) { this.settle(); this.busy = { id: `step-${++this.steps}`, label }; this.out.write({ type: 'data-step', id: this.busy.id, data: { label, state: 'busy' } }) }
  settle() { if (this.busy) this.out.write({ type: 'data-step', id: this.busy.id, data: { label: this.busy.label, state: 'done' } }); this.busy = null }
  say(delta: string) {
    if (!delta) return
    this.settle(); this.spoke = true
    if (!this.open) { this.open = `text-${++this.texts}`; this.out.write({ type: 'text-start', id: this.open }) }
    this.out.write({ type: 'text-delta', id: this.open, delta })
  }
  end() { if (this.open) this.out.write({ type: 'text-end', id: this.open }); this.open = null; this.settle() }
  data<K extends keyof AskData>(name: K, data: AskData[K]) {
    if (name !== 'left') { this.end(); if (name !== 'kind' && name !== 'problem') this.spoke = true }
    this.out.write({ type: `data-${name}`, data, ...(name === 'left' ? { transient: true } : {}) } as Parameters<typeof this.out.write>[0])
  }
}

type Needs = { models: Models; ledger: Ledger; page: Page; talk: Talk; text: string; store: Store; work: () => Promise<Work>; now: () => number; signal: AbortSignal; hurry: () => boolean; lower: (dollars: number) => Promise<void>; log?: (line: string) => void }
type Task = keyof typeof FORMS

class Answer {
  kind: AskKind = 'outside'
  private fence = new Fence()
  constructor(private n: Needs) {}

  async run(): Promise<Talk> {
    const { page, talk, text } = this.n
    if (/^\S+$/.test(text) && /^(https?:\/\/|www\.)/i.test(text)) return this.plainly('fit', TELL.link)
    page.step('Reading your question')
    const work = await this.n.work(), form = await this.sort(work)
    this.kind = form.what
    const actions = text.length <= 400 && (form.what === 'control' || ORDER.test(text)) ? actionsOf({ ...form, kind: form.topic }) : []
    if (form.what === 'control' && !actions.length) return this.plainly('outside', TELL.outside)
    if (form.what === 'fit' && text.length < 60 && !talk.job && !form.search.length) return this.plainly('fit', TELL.job)
    page.settle()
    page.data('kind', { kind: form.what })
    for (const a of actions) page.data('action', a)
    if (form.what in ROOM) { const { output, dollars } = ROOM[form.what as keyof typeof ROOM]; this.n.ledger.room(output, dollars); await this.n.lower(dollars) }
    switch (form.what) {
      case 'control': return this.plainly(null, sayActions(actions))
      case 'outside': return this.plainly(null, TELL.outside)
      case 'draw': return this.draw(form)
      default: return this.answer(form.what, form, work)
    }
  }
  private plainly(kind: AskKind | null, words: string): Talk {
    if (kind) { this.kind = kind; this.n.page.settle(); this.n.page.data('kind', { kind }) }
    this.n.page.say(words)
    return this.remember(words, {})
  }
  private remember(said: string, more: Partial<Talk>): Talk {
    const { talk, text } = this.n
    return { ...talk, ...more, turns: [...talk.turns, { asked: text.slice(0, 500), kind: this.kind, said: said.slice(0, 600) }].slice(-LIMITS.talkTurns) }
  }
  private get earlier() {
    const { turns, job, drawing } = this.n.talk
    if (!turns.length) return ''
    return this.fence.put('Earlier in this visit', turns.map(t => `Visitor: ${t.asked}\nAnswer (${t.kind}): ${t.said}`).join('\n') + (job ? '\nA job text was given earlier.' : '') + (drawing ? `\nThe last drawing: ${drawing.drawing.title}` : '')) + '\n\n'
  }

  private async sort(work: Work): Promise<Sorted> {
    const { ledger, models, text, signal } = this.n, repos = work.repos.map(r => r.name)
    try {
      const r = await generateText({
        model: ledger.on('haiku', models.haiku), instructions: SORT, prompt: `${this.earlier}${this.fence.put('What the visitor typed', text)}\n\nFill in the form for it.`,
        output: Output.object({ schema: sortForm(repos) }), maxOutputTokens: 350, maxRetries: 1, abortSignal: signal, providerOptions: { anthropic: { thinking: { type: 'disabled' }, effort: 'low' } },
      })
      whole(r.finishReason)
      const f = r.output
      return { ...f, search: f.search.map(s => line(s, 40)).filter(Boolean).slice(0, 9), role: label(f.role, 60), subject: line(f.subject, 120) }
    } catch (e) {
      const why = reason(e)
      if (!(why instanceof Halted) || why.why === 'refused') throw why
      return guess(text)
    }
  }

  private tools(r: Reader, turn: { round: number; told: boolean }) {
    const { ledger, hurry } = this.n, before = new Set<number>()
    const look = <I>(work: (i: I) => string) => async (i: I) => {
      if (turn.told && !before.has(turn.round)) return LAST
      const found = work(i)
      if (!turn.told && !(turn.round >= LIMITS.rounds || r.full || hurry() || ledger.stepsLeft <= 1 || ledger.dollarsLeft < 0.045)) return found
      turn.told = true; before.add(turn.round)
      return `${found}\n\n${LAST}`
    }
    return {
      search: tool({ description: 'Find files by one to four words that stand in their path or text. Gives the best line of each file.', inputSchema: z.object({ words: z.string(), repo: z.string().describe('one repository, or empty for all') }), execute: look(i => r.search(i.words, i.repo || null)) }),
      open: tool({ description: 'Read 80 lines of a file, from a line number.', inputSchema: z.object({ repo: z.string(), path: z.string(), from: z.number() }), execute: look(i => r.open(i.repo, i.path, i.from)) }),
      files: tool({ description: 'List the files of a repository, or of one folder in it.', inputSchema: z.object({ repo: z.string(), folder: z.string().describe('empty for all') }), execute: look(i => r.files(i.repo, i.folder)) }),
      history: tool({ description: 'Commits by date, newest first. repo "resend" gives merged pull requests at Resend. Dates as YYYY-MM-DD, empty when not needed.', inputSchema: z.object({ repo: z.string(), since: z.string(), until: z.string(), word: z.string() }), execute: look(i => r.history(i.repo || null, i.since || null, i.until || null, i.word || null)) }),
    }
  }

  private async answer(kind: Task, form: Sorted, work: Work): Promise<Talk> {
    const { page, talk, text } = this.n, r = new Reader(work, l => page.step(l)), withJob = kind === 'fit' || kind === 'cv' || kind === 'page'
    const job = withJob ? (text.length >= 200 || !talk.job ? text : talk.job) : '', role = form.role || (withJob ? talk.role : ''), only = form.repo === 'none' ? null : work.repo(form.repo)
    let found = ''
    if ((kind === 'fit' || kind === 'cv') && form.search.length) {
      page.step(`Looking for ${list(form.search.slice(0, 4))} in the public code`)
      found = r.evidence(kind === 'cv' ? form.search.slice(0, 5) : form.search)
    }
    if (kind === 'code') {
      const words = form.search.join(' ') || text.slice(0, 200)
      found = r.search(words, only?.name)
      if (only) found += `\n\nAll code files of ${only.name}\n${r.tree(only)}`
    }
    page.step(kind === 'cv' ? 'Writing the CV' : kind === 'page' ? 'Writing your page' : kind === 'fit' ? 'Comparing it with the job' : 'Writing the answer')

    const result = kind === 'page' && (talk.fit || talk.cv) ? `Result of the earlier fit check:\n${JSON.stringify(talk.fit?.rows.map(x => [x.need, x.match, x.note]) ?? [])}\nRole: ${talk.role}` : ''
    const prompt = [
      this.earlier + TASKS[kind], role && `Role, as sorted before: ${this.fence.put('Role', role)}`,
      job && job !== text ? this.fence.put('Job text from earlier', job) : '', result && this.fence.put('Earlier result', result),
      this.fence.put('What the visitor typed', text), found && this.fence.put('Places found beforehand', found),
      'Now do the task above. Fill in the form.',
    ].filter(Boolean).join('\n\n')
    const ground = (): Ground => ({ seen: r.seen, asked: job || text }), voice = new Voice(s => page.say(s), s => honest(s, ground()))
    const looks = kind === 'code' || kind === 'fit'
    const o = await this.write(kind, prompt, answerRules(looks ? work : null), voice, looks ? r : null)
    voice.end(o.say)

    const more: Partial<Talk> = { ...(job && job === text ? { job, fit: null, cv: null } : {}), ...(role ? { role } : {}) }
    if (kind === 'facts') {
      const v = o as Out<'facts'>
      if (!voice.text) voice.end('The fact sheet does not say that. Email Silke to ask.')
      page.end(); this.projects(v.projects, 3); this.sources(v.sources, r, 3)
      more.projects = known<ProjectId>(v.projects, IDS, 3)
    }
    if (kind === 'code') {
      const v = o as Out<'code'>
      if (!voice.text) voice.end('I could not find that in the public code.')
      page.end()
      for (const x of v.excerpts.slice(0, 2)) { const e = r.excerpt(x); if (e) page.data('code', { ...e, marks: await r.colours(e), why: this.note(x.why, 120, ground()) }) }
      this.sources(v.sources, r, 3)
    }
    if (kind === 'fit') {
      const v = o as Out<'fit'>, fit = this.fit(v, r, ground(), role)
      if (!voice.text) voice.end(summary(fit))
      page.end()
      if (fit.rows.length) page.data('fit', fit)
      this.projects(v.projects, 3)
      Object.assign(more, { fit, role: fit.role, projects: known<ProjectId>(v.projects, IDS, 3) })
    }
    if (kind === 'cv') {
      const v = o as Out<'cv'>, cv = makeCv({ ...v, role: label(v.role, 60) || role }), g = ground()
      const body = plain(v.email.body, 1200).split('\n').map(p => sentences(p).filter(s => honest(s, g)).join(' ')).join('\n')
      if (!voice.text) voice.end('Here is a CV for this role, and an email you can send.')
      page.end(); page.data('cv', cv); page.data('email', makeEmail({ subject: v.email.subject, body: theirs(body) }))
      Object.assign(more, { cv, role: cv.role, projects: cv.projects.map(p => p.id) })
    }
    if (kind === 'page') {
      const v = o as Out<'page'>, ids = known<ProjectId>(v.projects, IDS, 4), facts: Ground = { seen: '', asked: '' }, title = theirs(line(v.title, 80)).replace(/\.$/, '')
      const link = await savePage(this.n.store, {
        title: honest(title, facts) && title ? title : 'Silke Pilon, for you', text: sentences(theirs(plain(v.text, 600))).filter(s => honest(s, facts)).join(' '),
        projects: ids.length ? ids : talk.projects, fit: talk.fit, cv: talk.cv,
      }, this.n.now())
      if (!voice.text) voice.end(`Your page is ready. It stays for ${LIMITS.pageDays} days.`)
      page.end(); page.data('page', link)
    }
    return this.remember(voice.text, more)
  }

  private async write<K extends Task>(kind: K, prompt: string, rules: string, voice: Voice, r: Reader | null): Promise<Out<K>> {
    const { ledger, models, page, signal } = this.n, turn = { round: 0, told: false }, tools = r ? this.tools(r, turn) : undefined, cached = { anthropic: { cacheControl: { type: 'ephemeral' as const } } }
    let failure: unknown = null
    const result = streamText({
      model: ledger.on('sonnet', models.sonnet), instructions: { role: 'system', content: rules, providerOptions: cached },
      messages: [{ role: 'user', content: prompt }], tools, toolChoice: 'auto',
      output: Output.object({ schema: FORMS[kind] as z.ZodType<Out<Task>> }), stopWhen: isStepCount(ledger.stepsLeft), maxRetries: 1, abortSignal: signal, providerOptions: { anthropic: { effort: ROOM[kind].effort } },
      prepareStep: ({ stepNumber, messages }) => {
        const none = !r || ledger.stepsLeft <= 1 || (turn.told && turn.round > LIMITS.rounds)
        turn.round = stepNumber + 1
        const kept = messages.map((m, i) => (i === messages.length - 1 && !none ? { ...m, providerOptions: cached } : { ...m, providerOptions: undefined }))
        return { toolChoice: none ? 'none' as const : 'auto' as const, maxOutputTokens: ledger.outputLeft, ...(r ? { messages: kept } : {}) }
      },
      onStepEnd: s => { if (s.toolCalls.length) page.step('Writing the answer') },
      onError: ({ error }) => { failure ??= error },
    })
    for await (const part of result.partialOutputStream) voice.hear((part as { say?: string }).say)
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    if (failure) throw reason(failure)
    whole(await result.finishReason)
    try { return await result.output as Out<K> } catch (e) { throw reason(e) }
  }

  private projects(ids: unknown, max: number) { const l = known<ProjectId>(ids, IDS, max); if (l.length) this.n.page.data('projects', { ids: l }) }
  private sources(refs: string[], r: Reader, max: number) { const l = proofs(refs, r).slice(0, max); if (l.length) this.n.page.data('sources', { list: l }) }
  private note(s: unknown, max: number, g: Ground) { return sentences(theirs(line(s, max))).filter(x => honest(x, g)).join(' ') }

  private fit(v: Out<'fit'>, r: Reader, g: Ground, role: string): FitTable {
    const order = { yes: 0, partly: 1, no: 2 }, seen = new Set<string>()
    const rows = v.rows.slice(0, 9).flatMap((x): FitRow[] => {
      const need = label(x.need, 60), proof = x.match === 'no' ? [] : proofs(x.proof, r).slice(0, 2)
      if (!need || seen.has(need.toLowerCase())) return []
      seen.add(need.toLowerCase())
      const note = this.note(x.note, 160, g)
      if (x.match === 'no') return [{ need, match: 'no', note: note || 'Nothing in the public work shows this.', proof: [] }]
      if (!proof.length || !note) return [{ need, match: 'no', note: 'No proof of this in the public work.', proof: [] }]
      return [{ need, match: x.match, note, proof }]
    })
    return { role: label(v.role, 60) || role || 'This role', company: label(v.company, 60) || null, rows: rows.sort((a, b) => order[a.match] - order[b.match]) }
  }

  private async draw(form: Sorted): Promise<Talk> {
    const { page, talk, ledger, models, text, signal, store } = this.n
    if (!form.decent) { page.say(TELL.decent); return this.remember(TELL.decent, {}) }
    page.step(talk.drawing ? 'Drawing it again' : 'Drawing it')
    const wish = `${talk.drawing ? `Your last drawing, change it only when the wish is about it:\n${JSON.stringify(named(talk.drawing.drawing))}\n\n` : ''}${this.fence.put('The wish of the visitor', form.subject || text.slice(0, 300))}`
    const once = async (prompt: string) => {
      try {
        const r = await generateText({
          model: ledger.on('sonnet', models.sonnet), instructions: { role: 'system', content: DRAW, providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } } }, prompt, output: Output.object({ schema: DrawForm }),
          maxRetries: 1, abortSignal: signal, maxOutputTokens: ledger.outputLeft, providerOptions: { anthropic: { effort: ROOM.draw.effort } },
        })
        whole(r.finishReason)
        return r.output
      } catch (e) { throw reason(e) }
    }
    let raw = await once(wish), { drawing, fixed } = check(raw)
    if (fixed.length) this.n.log?.(`[ask] drawing repaired: ${fixed.join(', ')}`)
    if (raw.ok && !drawing && ledger.outputLeft >= 800 && ledger.stepsLeft) {
      page.step('Drawing it once more')
      raw = await once(`${wish}\n\nYour first try could not be drawn (${fixed.join(', ') || 'no shapes'}). Use fewer, bigger shapes and only the commands M L Q C Z.`);
      ({ drawing } = check(raw))
    }
    if (!raw.ok || !drawing) { const words = raw.ok ? TELL.drawing : TELL.decent; page.say(words); return this.remember(words, {}) }
    const sealed = seal(await secretOf(store), drawing), words = `${drawing.title}. Put it on the pole, or tell me what to change.`
    page.data('drawing', sealed); page.say(words)
    return this.remember(words, { drawing: sealed })
  }
}
type Out<K extends Task> = z.infer<(typeof FORMS)[K]>
const proofs = (refs: string[], r: Reader): Proof[] => { const seen = new Set<string>(); return refs.slice(0, 6).map(x => r.proof(x)).filter((p): p is Proof => p !== null && !seen.has(p.label) && !!seen.add(p.label)) }
const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] ?? '')
const summary = (f: FitTable) => { const n = (m: FitRow['match']) => f.rows.filter(r => r.match === m).length; return f.rows.length ? `${n('yes')} of ${f.rows.length} requirements match Silke’s public work, ${n('partly')} partly, and ${n('no')} do not show.` : 'I found no requirements in that text. Paste the whole job text and I will try again.' }
const paintOf = (hex?: string) => Object.entries(PAINTS).find(([, v]) => v === hex)?.[0] ?? 'none'
const named = (d: SealedDrawing['drawing']) => ({ title: d.title, shapes: d.shapes.map(s => ({ ...s, fill: paintOf(s.fill), stroke: paintOf(s.stroke), width: s.width ?? 0 })) })

export function guess(text: string): Sorted {
  const t = text.toLowerCase(), what = text.length > 500 ? 'fit' : /\b(cv|résumé|resume)\b/.test(t) ? 'cv' : /\b(draw|sticker|teken)\b/.test(t) ? 'draw' : /\b(code|how does|how is|built|works?|hoe werkt)\b/.test(t) ? 'code' : 'facts'
  const project = PROJECTS.find(p => t.includes(p.name.toLowerCase()))
  return { what, light: 'none', sound: 'none', open: 'none', scroll: 'none', language: 'none', topic: 'none', point: 'none', search: [], repo: project?.repo.split('/')[1] ?? 'none', role: '', subject: what === 'draw' ? line(text, 120) : '', decent: true }
}
