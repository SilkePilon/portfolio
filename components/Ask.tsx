'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Hover, Scene } from '@/engine/pole/scene'
import type { AskMessage, AskPart, CV, CodeExcerpt, CodeMark, EmailDraft, FitTable, PoleItem, SealedDrawing, SiteAction, Step, StickerError, StickerPosted } from '@/lib/ai/types'
import { PROJECTS, project } from '@/lib/ai/projects'
import { useAsk } from '@/lib/ai/useAsk'
import { Check, Close, Mail, Out, Stop, Up } from './icons'
import { StickerArt } from './StickerArt'
import type { Spot } from '@/lib/stickers'

export type SiteTools = {
  light: (night: boolean) => void; sound: (on: boolean) => void; open: (p: 'work' | 'home' | 'blog') => void
  scroll: (key: string) => void; filter: (keys: string[] | null) => void; point: (h: Hover) => void
  play: (n: string, a?: number) => void; scene: () => Scene | null; hand: () => void; stuck: (by?: number) => void
  low: (say: string) => void
  ask: () => void
}
const spot: Record<PoleItem, Hover> = { blog: { id: 'me', sub: null }, contact: { id: 'contact', sub: null }, work: { id: 'work', sub: null }, resend: { id: 'resend', sub: null }, signal: { id: 'signal', sub: 0 }, status: { id: 'signal', sub: 0 }, git: { id: 'signal', sub: 1 }, music: { id: 'signal', sub: 2 }, ask: { id: 'ask', sub: null } }
const ideas = ['Would Silke fit our team?', 'How does RackScreen draw its dials?', 'Draw a goose driving a taxi', 'Turn off the lights']

const MOST = 6000

export function AskPanel({ open, close, seed, fill, tools, calm }: { open: boolean; close: () => void; seed: { text: string; n: number } | null; fill: { text: string; n: number } | null; tools: SiteTools; calm: boolean }) {
  const box = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null), list = useRef<HTMLDivElement>(null), free = useRef(true), [text, setText] = useState('')
  const act = useCallback((a: SiteAction) => {
    if (a.do === 'light') { tools.play('switch'); tools.light(a.to === 'night') }
    else if (a.do === 'sound') tools.sound(a.on)
    else if (a.do === 'open') { tools.play(a.page === 'home' ? 'back' : 'whoosh'); tools.open(a.page) }
    else if (a.do === 'scroll') { const k = project(a.project).picture; if (k) tools.scroll(k) }
    else if (a.do === 'filter') tools.filter(a.language || a.kind ? PROJECTS.filter(p => (!a.language || p.language === a.language) && (!a.kind || p.kinds.includes(a.kind))).flatMap(p => p.picture ?? []) : null)
    else tools.point(spot[a.at])
  }, [tools])
  const { ask, stop, messages, status, error, left, look } = useAsk({ onAction: act }), busy = status === 'busy', long = text.trim().length
  const send = (t: string) => { const v = t.trim(); if (!v || busy || v.length > MOST) return; tools.play('go'); setText(''); free.current = true; ask(v) }

  useEffect(() => { if (!seed) return; if (busy || seed.text.trim().length > MOST) setText(seed.text); else send(seed.text) }, [seed]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open && !left) void look() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (fill) setText(fill.text) }, [fill])
  useEffect(() => {
    if (!open) return
    const was = document.activeElement as HTMLElement | null, t = setTimeout(() => { const f = field.current; f?.focus({ preventScroll: true }); f?.setSelectionRange(f.value.length, f.value.length) }, 120)
    return () => { clearTimeout(t); if (!document.activeElement || document.activeElement === document.body || box.current?.contains(document.activeElement)) was?.focus({ preventScroll: true }) }
  }, [open])
  useEffect(() => { const a = tools.scene()?.pole.parts.ask as { mode?: (m: 'rest' | 'wait' | 'answer') => void } | undefined; a?.mode?.(busy ? 'wait' : messages.length ? 'answer' : 'rest'); if (!busy || !open) return; const t = setInterval(() => tools.play('wait'), 620); return () => clearInterval(t) }, [busy, open, messages.length, tools])
  useEffect(() => {
    const l = list.current, q = l && [...l.querySelectorAll('.mine')].at(-1); if (!l) return
    const top = q ? q.getBoundingClientRect().top - l.getBoundingClientRect().top + l.scrollTop - 8 : 0
    if (free.current) l.scrollTo({ top: Math.min(top, l.scrollHeight), behavior: calm ? 'auto' : 'smooth' })
  }, [messages, error, calm])
  useLayoutEffect(() => { const f = field.current; if (f) { f.style.height = '0'; f.style.height = Math.min(168, f.scrollHeight) + 'px' } }, [text])
  useEffect(() => {
    if (!open) return
    const go = () => { const s = tools.scene(), el = box.current; if (!s || !el || innerWidth <= 820) return; const r = s.at('ask'), h = el.offsetHeight, y = Math.min(innerHeight - 20 - h, Math.max(20, (r.top + r.bottom) / 2 - h * 0.72)); el.style.setProperty('--x', `${Math.max(16, r.left - 18 - el.offsetWidth)}px`); el.style.setProperty('--y', `${y}px`); el.style.setProperty('--tip', `${Math.min(h - 38, Math.max(38, (r.top + r.bottom) / 2 - y))}px`) }
    go(); addEventListener('stage-frame', go); return () => removeEventListener('stage-frame', go)
  }, [open, tools])

  return <div ref={box} className="ask" role="dialog" aria-label="Ask about my work" data-on={open} inert={!open}>
    <header><b>Ask</b><span>{left ? `${Math.min(left.hour, left.day)} questions left` : ''}</span><button type="button" onClick={close} aria-label="Close"><Close size={17} /></button></header>
    <div className="talk" ref={list} aria-live="polite" onWheel={() => { free.current = false }} onTouchMove={() => { free.current = false }}>
      {!messages.length && <><p className="hello">I answer from Silke’s public code and work. I can check a job ad, look things up in the code, write a CV for your role, change this site, or draw a sticker for the pole.</p>
        <ul className="ideas">{ideas.map(i => <li key={i}><button type="button" onClick={() => send(i)}>{i}</button></li>)}</ul></>}
      {messages.map((m, i) => <Message key={m.id} m={m} busy={busy && i === messages.length - 1} tools={tools} close={close} />)}
      {busy && <p className="busy"><i /><i /><i /></p>}
      {error && <p className="oops">{error.say}</p>}
    </div>
    {long > MOST && <p className="over" role="status">That is {long.toLocaleString('en')} characters. I can read {MOST.toLocaleString('en')} at once, so leave a part out.</p>}
    <form onSubmit={e => { e.preventDefault(); send(text) }}>
      <textarea ref={field} value={text} rows={1} placeholder={messages.length ? 'Ask another question' : 'Ask, or paste a job ad'} aria-label="Your question" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text) } }} />
      {busy ? <button type="button" onClick={stop} aria-label="Stop"><Stop size={18} /></button> : <button type="submit" disabled={!long || long > MOST} aria-label="Send"><Up size={18} /></button>}
    </form>
    <i className="tip" />
  </div>
}

function Message({ m, busy, tools, close }: { m: AskMessage; busy: boolean; tools: SiteTools; close: () => void }) {
  if (m.role === 'user') return <p className="mine">{m.parts.map(p => (p.type === 'text' ? p.text : '')).join('')}</p>
  const steps = m.parts.flatMap(p => (p.type === 'data-step' ? [p.data] : []))
  return <div className="answer"><Steps list={steps} busy={busy} />{m.parts.map((p, i) => (p.type === 'data-step' ? null : <Part key={i} p={p} tools={tools} close={close} />))}</div>
}

function Steps({ list, busy }: { list: Step[]; busy: boolean }) {
  const line = (s: Step, i: number) => <p key={i} className="step" data-state={s.state}><i />{s.label}</p>
  if (busy) { const now = list.filter(s => s.state === 'busy'); return <>{(now.length ? now : list).slice(-3).map(line)}</> }
  return list.length > 1 ? <details className="steps"><summary>{list.length} steps</summary>{list.map(line)}</details> : null
}

function Part({ p, tools, close }: { p: AskPart; tools: SiteTools; close: () => void }) {
  switch (p.type) {
    case 'text': return <>{p.text.split(/\n{2,}/).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</>
    case 'data-fit': return <Fit t={p.data} />
    case 'data-code': return <Code c={p.data} />
    case 'data-cv': return <Cv cv={p.data} />
    case 'data-email': return <Draft e={p.data} />
    case 'data-drawing': return <Sticker d={p.data} tools={tools} close={close} />
    case 'data-projects': return <ul className="chips">{p.data.ids.map(id => { const w = project(id); return <li key={id}>{w.picture ? <button type="button" onClick={() => tools.scroll(w.picture!)}>{w.name}</button> : <a href={'https://github.com/' + w.repo} target="_blank" rel="noreferrer">{w.name}</a>}</li> })}</ul>
    case 'data-action': { const w = p.data.do === 'scroll' ? project(p.data.project) : null; return w && !w.picture ? <a className="open" href={'https://github.com/' + w.repo} target="_blank" rel="noreferrer">{w.name} on GitHub<Out size={15} /></a> : null }
    case 'data-page': return <a className="open" href={p.data.path} target="_blank" rel="noreferrer">{p.data.title}<Out size={15} /></a>
    case 'data-sources': return p.data.list.length ? <p className="from">From {p.data.list.map((s, i) => <span key={i}>{i ? ', ' : ''}{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a> : s.label}</span>)}</p> : null
    default: return null
  }
}

const word = { yes: 'Yes', partly: 'Partly', no: 'No' }
const Fit = ({ t }: { t: FitTable }) => <section className="fit"><h3>{t.role}{t.company ? ` at ${t.company}` : ''}</h3><ul>{t.rows.map((r, i) => <li key={i} data-match={r.match}><b>{r.need}</b><em>{word[r.match]}</em><p>{r.note} {r.proof.map((q, j) => <span key={j}>{q.url ? <a href={q.url} target="_blank" rel="noreferrer">{q.label}</a> : q.label} </span>)}</p></li>)}</ul></section>
const Code = ({ c }: { c: CodeExcerpt }) => <figure className="code"><figcaption><a href={c.url} target="_blank" rel="noreferrer" title={c.path}><b>{end(c.path)}</b><Out size={13} /></a><span>{c.repo}</span></figcaption><pre>{c.lines.map((l, i) => <code key={i}><i>{c.from + i}</i>{l ? tint(l, c.marks?.[i]) : ' '}{'\n'}</code>)}</pre><p>{c.why}</p></figure>
const end = (path: string) => { const p = path.split('/'); while (p.length > 1 && p.join('/').length > 32) p.shift(); return p.join('/') }
const tint = (line: string, marks: CodeMark[] = []) => { let at = 0; const parts = marks.map(([n, kind], i) => { const t = line.slice(at, at += n); return kind === 'plain' ? t : <span key={i} data-kind={kind}>{t}</span> }); return <>{parts}{line.slice(at)}</> }
const Draft = ({ e }: { e: EmailDraft }) => <section className="draft"><b>{e.subject}</b><p>{e.body}</p><a className="open" href={e.href}><Mail size={16} />Open in your mail app</a></section>
const Cv = ({ cv }: { cv: CV }) => {
  const print = () => { const w = document.createElement('iframe'); w.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden'; document.body.append(w); w.contentDocument!.write(sheet(cv)); w.contentDocument!.close(); setTimeout(() => { w.contentWindow!.print(); setTimeout(() => w.remove(), 60000) }, 250) }
  return <section className="cv"><b>CV for {cv.role}</b><p>{cv.summary}</p><ul>{cv.work.map((w, i) => <li key={i}>{w.what}, {w.where}</li>)}</ul><button type="button" className="open" onClick={print}>Save as PDF</button></section>
}
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const sheet = (c: CV) => `<!doctype html><meta charset="utf-8"><title>CV ${esc(c.name)}</title><style>@page{size:A4;margin:18mm}body{font:10.500pt/1.5 "Host Grotesk Variable",Helvetica,Arial,sans-serif;color:#111;margin:0}h1{font-size:23pt;font-weight:600;letter-spacing:-.02em;margin:0}h2{font-size:10.500pt;margin:20pt 0 6pt;font-weight:600}p{margin:4pt 0}ul{margin:2pt 0 8pt;padding-left:13pt}.g{color:#666}section{break-inside:avoid}a{color:inherit}</style><h1>${esc(c.name)}</h1><p class="g">${esc(c.role)}<br>${[c.contact.mail, c.contact.github, c.contact.linkedin, c.contact.site].map(esc).join(', ')}</p><p>${esc(c.summary)}</p><h2>Work</h2>${c.work.map(w => `<section><b>${esc(w.what)}, ${esc(w.where)}</b> <span class="g">${esc(w.when ?? '')}</span><ul>${w.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></section>`).join('')}<h2>Projects</h2>${c.projects.map(p => `<p><b>${esc(p.name)}</b> <span class="g">${[p.year, p.language].filter(Boolean).join(', ')}</span><br>${esc(p.line)}</p>`).join('')}<h2>Skills</h2><p>${c.skills.map(s => esc(s.name)).join(', ')}</p>`

function Sticker({ d, tools, close }: { d: SealedDrawing; tools: SiteTools; close: () => void }) {
  const [name, setName] = useState(''), [state, set] = useState<'new' | 'placing' | 'saving' | 'done'>('new'), [say, setSay] = useState(''), [key, setKey] = useState<{ id: string; key: string } | null>(null)
  const save = async (at: Spot) => {
      const s = tools.scene(); if (!s) return
      set('saving'); tools.play('press'); s.stuck({ id: 'saving', name: name.trim() || null, drawing: d.drawing, spot: at, at: new Date().toISOString() })
      const r = await fetch('/api/stickers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, name: name.trim() || null, spot: at }) }).catch(() => null)
      const b = r ? await r.json().catch(() => null) as StickerPosted | StickerError | null : null
      if (r?.ok && b && 'sticker' in b) { set('done'); setKey({ id: b.sticker.id, key: b.key }); s.kept('saving', b.sticker); tools.stuck() } else { set('new'); s.unstick('saving'); setSay(b && 'say' in b ? b.say : 'That did not work. Try again in a moment.'); tools.ask() }
  }
  const place = () => {
    const s = tools.scene(); if (!s) return
    set('placing'); setSay(''); close(); tools.hand()
    s.carry(d.drawing, at => { if (at) void save(at); else set('new') })
  }
  const find = () => {
    const at = tools.scene()?.spare(); if (!at) { setSay('There is no free place left. Try to put it on yourself.'); return }
    setSay(''); close(); tools.low('Your sticker is on the pole.'); void save(at)
  }
  const down = async () => { if (!key) return; const r = await fetch('/api/stickers', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(key) }).catch(() => null); if (r?.ok) { tools.scene()?.unstick(key.id); setKey(null); set('new'); tools.stuck(-1) } }
  return <section className="sticker">
    <StickerArt drawing={d.drawing} size={148} />
    {state === 'done' ? <p><Check size={16} /> It is on the pole for everyone to see. <button type="button" onClick={down}>Take it off</button></p>
      : <><label><span>Your name, shown on hover</span><input value={name} maxLength={24} placeholder="Optional" onChange={e => setName(e.target.value)} /></label><button type="button" className="open" disabled={state !== 'new'} onClick={place}>{state === 'saving' ? 'Sticking' : 'Put it on the pole'}</button><p><button type="button" disabled={state !== 'new'} onClick={find}>Find a place for me</button></p></>}
    {say && <p className="oops" ref={el => el?.scrollIntoView({ block: 'nearest' })}>{say}</p>}
  </section>
}
