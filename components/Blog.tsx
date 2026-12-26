'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Assembly } from '@/engine/blog/assembly'
import type { Stage } from '@/engine/blog/stage'
import { accentOf } from '@/lib/accents'
import { armed } from '@/lib/guard'

type Props = { on: boolean; path: string | null; night: boolean; sound: (n: string, a?: number) => void; home: () => void; children: ReactNode }
type Engine = { Stage: typeof Stage; Assembly: typeof Assembly }
type Way = 'full' | 'post' | 'back'

const LIST = '/blog', FONTS = 2000, LEAVE = 560, TIDY = 420
let engine: Promise<Engine> | null = null, met = false
const load = () => (engine ??= Promise.all([import('@/engine/blog/stage'), import('@/engine/blog/assembly')]).then(([a, b]) => ({ Stage: a.Stage, Assembly: b.Assembly })))
const root = () => document.documentElement.dataset
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const WAITS = ['wait', 'turn', 'play']

export function Blog({ on, path, night, sound, home, children }: Props) {
  const box = useRef<HTMLElement>(null), page = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), aside = useRef<HTMLElement>(null), under = useRef<HTMLDivElement>(null), marks = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null), run = useRef<Assembly | null>(null), before = useRef<string | null>(null), since = useRef(-1e9), quick = useRef(false), live = useRef({ night, sound }); live.current = { night, sound }

  const seat = useCallback(() => {
    const s = stage.current; if (!s) return
    const host = innerWidth <= 820 ? page.current?.querySelector<HTMLElement>('.bench-spot') : aside.current; if (!host) { s.canvas.remove(); return }
    if (s.canvas.parentElement !== host) host.append(s.canvas)
    s.size(host.clientWidth, host.clientHeight)
  }, [])

  useEffect(() => {
    if (!on || stage.current) return
    let dead = false; const q = new URLSearchParams(location.search)
    load().then(({ Stage }) => {
      if (dead || stage.current) return
      const c = document.createElement('canvas'), s = new Stage(c, getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#009a66', { night: live.current.night, calm: !!root().still, preserve: q.has('still') }); stage.current = s; seat(); if (!root().build && !root().still) c.animate([{ opacity: 0 }, { opacity: 1 }], 300)
      const at = (e: MouseEvent) => { const b = c.getBoundingClientRect(); return s.point(e.clientX - b.left, e.clientY - b.top) }
      c.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const was = s.hover, now = at(e); c.style.cursor = now ? 'pointer' : ''; if (now && !was) live.current.sound('hover') })
      c.addEventListener('pointerleave', () => s.leave())
      c.addEventListener('click', e => { if (at(e) && s.press()) live.current.sound('drop'); if ((e as PointerEvent).pointerType === 'touch') setTimeout(() => s.leave(), 1400) })
      ;(window as unknown as { bench: Stage }).bench = s
    }).catch(e => console.warn('The bench could not be drawn.', e))
    return () => { dead = true }
  }, [on, seat])
  useEffect(() => { const o = new ResizeObserver(() => { if (!run.current) seat() }); o.observe(aside.current!); o.observe(page.current!); return () => { o.disconnect(); stage.current?.dispose(); stage.current?.canvas.remove(); stage.current = null } }, [seat])
  useEffect(() => { stage.current?.night(night) }, [night, on])

  useLayoutEffect(() => {
    const r = root(), old = before.current
    if (!on) { if (WAITS.includes(r.build ?? '')) delete r.build; before.current = null; return }
    if (r.still) { before.current = path; seat(); return }
    if (!path) { since.current = performance.now(); r.build = 'wait'; return }
    const late = !met && !r.build; met = true; clearTimeout((window as unknown as { slow?: number }).slow); before.current = path; seat(); if (late) return
    const way: Way = path !== LIST ? 'post' : old && old !== LIST ? 'back' : 'full'
    let dead = false; r.build = way === 'full' ? 'wait' : 'turn'; quick.current = false; page.current!.scrollTop = 0
    const over = () => { run.current = null; if (!dead) { delete r.build; page.current?.focus({ preventScroll: true }) } }
    const fonts = Promise.race([Promise.allSettled([460, 500, 520].map(w => document.fonts.load(`${w} 20px "Host Grotesk Variable"`))), wait(FONTS)])
    const due = way === 'full' ? Math.max(0, since.current + LEAVE - performance.now(), old === LIST ? TIDY : 0) : 0, there = async () => { for (let i = 0; i < 60 && !stage.current; i++) await wait(50) }
    void Promise.all([load().catch(() => null), fonts, wait(due), way === 'full' ? there() : null]).then(([m]) => {
      if (dead) return; if (!m || quick.current) { over(); return }
      seat(); const q = new URLSearchParams(location.search), held = q.get('build')
      const a = new m.Assembly(page.current!, paper.current!, marks.current!, under.current!, { way, stage: stage.current, accent: accentOf(q.get('p')), sound: (n, v) => live.current.sound(n, v), done: over }); run.current = a; (window as unknown as { build: Assembly }).build = a
      if (held === null) { a.play(); r.build = 'play' } else { a.at(+held); r.build = 'play'; document.title = 'ready' }
    })
    return () => { dead = true; run.current?.stop(); run.current = null }
  }, [on, path, seat])

  useEffect(() => {
    if (!on) return
    return armed(() => !WAITS.includes(root().build ?? ''), () => { quick.current = true; if (run.current) run.current.stop(); else delete root().build })
  }, [on])

  return <section className="blog" ref={box} aria-hidden={!on} inert={!on} aria-label="Blog" onClick={e => { const a = (e.target as Element).closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; const to = a.getAttribute('href'); if (to === '/') { e.preventDefault(); home() } else if (to?.startsWith('/blog')) sound(to === LIST ? 'back' : 'open') }}>
    <div className="blog-paper" ref={paper} />
    <aside ref={aside} aria-hidden="true" />
    <div className="blog-under" ref={under} aria-hidden="true" />
    <div className="blog-page" ref={page} tabIndex={-1}>{children}</div>
    <div className="marks" ref={marks} aria-hidden="true" />
  </section>
}
