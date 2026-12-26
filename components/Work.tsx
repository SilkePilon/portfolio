'use client'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { WorkBuild } from '@/engine/build/work'
import { Rows, type Shot } from '@/engine/rows'
import type { Case } from '@/engine/pole/case'
import { accentOf } from '@/lib/accents'
import { armed } from '@/lib/guard'
import { work } from '@/lib/work'
import { Back, Close, Out } from './icons'
import { Lines } from './Lines'

type Props = { on: boolean; night: boolean; calm: boolean; sound: (n: string, a?: number) => void; back: () => void; filter: string[] | null; onFilter: (f: null) => void; goto: { key: string; n: number } | null }

const ZOOM = 560, LIFT = 140, ASKED = 1500
const root = () => document.documentElement.dataset, building = () => !!root().build?.startsWith('work'), closed = () => ['wait', 'play', 'page'].includes(root().open ?? '')

export function Work({ on, night, calm, sound, back, filter, onFilter, goto }: Props) {
  const page = useRef<HTMLElement>(null), marks = useRef<HTMLDivElement>(null), finish = useRef(() => {})
  const scroller = useRef<HTMLDivElement>(null), film = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null)
  const rows = useRef<Rows | null>(null), [flat, setFlat] = useState(false), from = useRef<HTMLElement | null>(null), look = useRef<HTMLDivElement>(null), box = useRef<Case | null>(null), [at, setAt] = useState(0), [open, setOpen] = useState<{ shot: Shot; name: string } | null>(null)
  const seen = useRef(0), live = useRef({ sound, on }); live.current = { sound, on }
  const jump = (i: number) => { const s = scroller.current!, el = s.querySelectorAll<HTMLElement>('.row')[i]; if (el) s.scrollTo({ top: Math.max(0, el.offsetTop - (innerWidth <= 820 ? 72 : 150)), behavior: calm ? 'auto' : 'smooth' }) }

  useEffect(() => {
    let dead = false
    const c = document.createElement('canvas'), k = document.createElement('canvas'); film.current!.append(c); stage.current!.append(k)
    const s = scroller.current!, still = new URLSearchParams(location.search).has('still')
    let r: Rows
    try {
      r = new Rows(c, s, () => parseFloat(getComputedStyle(s).getPropertyValue('--pad')) || 75, {
        still, open: (shot, row) => { live.current.sound('open'); from.current = s.querySelectorAll<HTMLElement>('.strip')[row]; setOpen({ shot, name: work[row].name }) },
        active: i => { if (i !== seen.current && live.current.on) live.current.sound('index', i); seen.current = i; setAt(i); box.current?.show(work[i].model) },
      })
    } catch { setFlat(true); return () => { c.remove(); k.remove() } }
    s.querySelectorAll<HTMLElement>('.strip').forEach((el, i) => r.add(el, work[i].shots, i % 2 ? 1 : -1))
    rows.current = r
    const fit = () => { r.resize(s.clientWidth, s.clientHeight); const b = stage.current!.getBoundingClientRect(); if (b.width) box.current?.size(b.width, b.height); if (!b.width) box.current?.stop(); else if (live.current.on) box.current?.start() }
    void import('@/engine/pole/case').then(m => { if (dead) return; const x = new m.Case(k, { preserve: still, busy: () => r.busy, spot: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() }); box.current = x; x.calm = calm; x.show(work[seen.current].model); fit(); if (live.current.on) { x.arrive(); if (stage.current!.offsetWidth) x.start() } }).catch(() => {})
    const o = new ResizeObserver(fit); o.observe(s); o.observe(stage.current!); fit()
    return () => { dead = true; o.disconnect(); r.dispose(); box.current?.dispose(); box.current = null; c.remove(); k.remove() }
  }, [calm])

  useEffect(() => { let warm = false; const t = setInterval(() => { if (root().open || root().build) return; if (!warm) { warm = true; rows.current?.warm(); return } clearInterval(t); if (stage.current?.offsetWidth) box.current?.warm() }, 900); return () => clearInterval(t) }, [calm])
  useEffect(() => { if (rows.current) rows.current.dark = night ? 1 : 0 }, [night])
  useLayoutEffect(() => { if (on && !root().still) root().build = 'work-wait' }, [on])
  useEffect(() => {
    const r = rows.current, clear = () => { if (building()) delete root().build }; if (!r) { clear(); return }
    if (!on) { box.current?.stop(); box.current?.leave(); const t = setTimeout(() => r.stop(), 700); return () => clearTimeout(t) }
    const plain = calm || !building() || (!!goto && Date.now() - goto.n < ASKED)
    scroller.current!.scrollTop = 0; r.measure(); r.enter(calm, plain ? 0 : 1); r.start(); box.current?.arrive(); if (stage.current!.offsetWidth) box.current?.start()
    if (plain) { clear(); return }
    let run: WorkBuild | null = null, over = false, timer = 0
    const seen = [...scroller.current!.querySelectorAll<HTMLElement>('.strip')].flatMap((e, i) => { const b = e.getBoundingClientRect(); return b.height && b.top < innerHeight - 40 ? [i] : [] }).slice(0, 2), q = new URLSearchParams(location.search), held = q.get('build'); r.hold(seen)
    const end = () => { if (over) return; over = true; clearTimeout(timer); watch.disconnect(); r.free(); clear(); run?.stop() }; finish.current = end
    const begin = () => { r.measure(); run = new WorkBuild(page.current!, marks.current!, r, seen, { accent: accentOf(q.get('p')), sound: (n, a) => live.current.sound(n, a), done: end }); if (held === null) run.play(); else { run.at(+held); (window as unknown as { build: WorkBuild }).build = run; document.title = 'ready' } }
    const watch = new MutationObserver(() => { if (closed()) return; watch.disconnect(); timer = window.setTimeout(begin, LIFT) })
    if (closed()) watch.observe(document.documentElement, { attributeFilter: ['data-open'] }); else timer = window.setTimeout(begin, ZOOM)
    return end
  }, [on, calm]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => (on ? armed(() => !building(), () => finish.current()) : undefined), [on])
  useEffect(() => { if (goto) { const i = work.findIndex(w => w.key === goto.key); if (i >= 0) setTimeout(() => jump(i), on ? 0 : 900) } }, [goto]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rows.current?.measure() }, [filter])
  useEffect(() => { if (!on) setOpen(null) }, [on])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(null) }
      if (e.key === 'Tab') { e.preventDefault(); look.current?.querySelector('button')?.focus() }
    }
    addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); from.current?.focus({ preventScroll: true }) }
  }, [open])

  return <section className="work" ref={page} data-flat={flat} aria-hidden={!on} inert={!on} aria-label="My work">
    <div className="sheet">
      <div className="film" ref={film} />
      <div className="scroll" ref={scroller}>
        <header><button type="button" className="round" onClick={back} aria-label="Back to the start"><Back /></button><Lines as="h1">Work and projects</Lines></header>
        {filter && <p className="filter">Showing {filter.length ? work.filter(w => filter.includes(w.key)).length : 'no'} of {work.length} projects. <button type="button" onClick={() => onFilter(null)}>Show all</button></p>}
        {work.map((w, i) => <article key={w.key} className="row" style={{ '--n': i } as CSSProperties} data-off={!!filter && !filter.includes(w.key)}>
          <h2>{w.name}</h2><p>{w.line} <a href={w.link} target="_blank" rel="noreferrer">See the code<Out size={13} /></a></p>
          <div className="strip" tabIndex={0} role="group" aria-label={`Pictures of ${w.name}. Arrow keys move, Enter opens.`}><ul className="sr">{w.shots.map(s => <li key={s.id}>{s.alt}</li>)}</ul>{flat && w.shots.map(s => <img key={s.id} src={s.src + '-s.webp'} alt="" loading="lazy" width={s.w} height={s.h} onClick={() => setOpen({ shot: s, name: w.name })} />)}</div>
        </article>)}
        <footer><p>More on <a href="https://github.com/SilkePilon" target="_blank" rel="noreferrer">GitHub</a>, or write to <a href="mailto:devsilkepilon@gmail.com">devsilkepilon@gmail.com</a>.</p></footer>
      </div>
    </div>
    <aside>
      <div className="case" ref={stage} />
      <nav aria-label="Projects"><ol style={{ '--at': at } as CSSProperties}>{work.map((w, i) => <li key={w.key} data-off={!!filter && !filter.includes(w.key)}><button type="button" aria-current={at === i} onClick={() => jump(i)}><span>{w.name}</span><i>{w.shots.length}</i></button></li>)}</ol></nav>
    </aside>
    <div className="marks whole" ref={marks} aria-hidden="true" />
    {open && <div ref={look} className="look" role="dialog" aria-modal="true" aria-label={open.name} onClick={() => setOpen(null)}>
      <figure onClick={e => e.stopPropagation()} style={{ '--w': open.shot.w, '--h': open.shot.h } as CSSProperties}>{open.shot.loop && !calm ? <video src={open.shot.src + '.mp4'} poster={open.shot.src + '.webp'} autoPlay loop muted playsInline /> : <img src={open.shot.src + '.webp'} alt={open.shot.alt} />}<figcaption>{open.shot.alt}.</figcaption></figure>
      <button type="button" className="round" aria-label="Close" autoFocus onClick={() => setOpen(null)}><Close /></button>
    </div>}
  </section>
}
