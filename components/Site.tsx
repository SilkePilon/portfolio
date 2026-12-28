'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Hover, Scene } from '@/engine/pole/scene'
import type { Id } from '@/engine/pole/pole'
import { Hint } from '@/engine/pole/hint'
import { Marks } from '@/engine/pole/marks'
import { BEATS, type Kind } from '@/engine/pole/opening'
import { HomeBuild } from '@/engine/build/home'
import { Sound } from '@/engine/sound'
import { ACCENT, ACCENTS, accentOf, paints, type AccentId } from '@/lib/accents'
import { between } from '@/lib/between'
import { links, weeks } from '@/lib/facts'
import { SIGNS, signOf, type SignId } from '@/lib/signs'
import { PATIENCE } from '@/lib/light'
import { pageOf, type Page } from '@/lib/site'
import { guard } from '@/lib/guard'
import type { Sticker } from '@/lib/stickers'
import { useMusic } from '@/lib/useMusic'
import { useStatus } from '@/lib/useStatus'
import { work } from '@/lib/work'
import { Blog } from './Blog'
import { ContactCard, GitCard, MeCard, MusicCard, ResendCard, StatusCard } from './cards'
import { Down, Github, Linkedin, Mail, Moon, SoundOff, SoundOn, Sun, Up } from './icons'
import { Lines } from './Lines'
import { Tiles } from './Tiles'
import { Work } from './Work'
import { AskPanel, type SiteTools } from './Ask'

let engine: Promise<typeof import('@/engine/pole/scene')> | null = null
const load = () => (engine ??= import('@/engine/pole/scene'))
if (typeof window !== 'undefined' && pageOf(location.pathname) !== 'blog') load().catch(() => {})
const SEEN = 700
const FONTS = 2000
const TAP = 10
const REST = 600
const ASKS = 0.5
const FADE = 170

type Card = 'me' | 'contact' | 'resend' | 'status' | 'git' | 'music'
const cardOf = (h: Hover): Card | null => !h ? null : h.id === 'signal' ? (['status', 'git', 'music'] as const)[h.sub ?? 0] : h.id === 'me' || h.id === 'work' || h.id === 'ask' ? null : h.id
const place: Record<Card, { at: [Id, number | null] | null; side: 'left' | 'below' }> = { me: { at: null, side: 'below' }, contact: { at: ['contact', null], side: 'below' }, resend: { at: ['resend', null], side: 'below' }, status: { at: ['signal', 0], side: 'left' }, git: { at: ['signal', 1], side: 'left' }, music: { at: ['signal', 2], side: 'left' } }

export function Site({ board, children }: { board: string[]; children: ReactNode }) {
  const path = usePathname(), router = useRouter(), [next, setNext] = useState<Page | null>(null), page = next ?? pageOf(path), onWork = page === 'work', away = page !== 'home', titles = board.join('\n'), [pole, setPole] = useState(page !== 'blog')
  const stage = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), sounds = useRef<Sound | null>(null), paving = useRef<HTMLDivElement>(null), cardEl = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), flat = useRef<HTMLDivElement>(null), under = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null), front = useRef<HTMLElement>(null), above = useRef<HTMLDivElement>(null), below = useRef<HTMLDivElement>(null), built = useRef<HomeBuild | null>(null)
  const [ready, setReady] = useState(false), [night, setNight] = useState(false), [loud, setLoud] = useState(true), [calm, setCalm] = useState(false), [deaf, setDeaf] = useState(false)
  const [card, setCard] = useState<Card | null>(null), [shown, setShown] = useState<Card | null>(null), [ask, setAsk] = useState(false), [seed, setSeed] = useState<{ text: string; n: number } | null>(null), [fill, setFill] = useState<{ text: string; n: number } | null>(null)
  const [tag, setTag] = useState<string | null>(null), [hand, setHand] = useState(false), tagEl = useRef<HTMLDivElement>(null), [low, setLow] = useState(false), [count, setCount] = useState(0), [miss, setMiss] = useState(0), [note, setNote] = useState(''), awake = useRef(() => {}), spot = useRef<[number, number]>([0, 0])
  const [filter, setFilter] = useState<string[] | null>(null), [goto, setGoto] = useState<{ key: string; n: number } | null>(null)
  const [tried, setTried] = useState(''), [trying, setTrying] = useState(false)
  const music = useMusic(ready), status = useStatus(pole), live = useRef({ card, ask, away, page, inCard: false, shown, known: false, status }); live.current = { ...live.current, card, ask, away, page, shown, status }
  const play = useCallback((n: string, a?: number) => sounds.current?.play(n, a), [])

  const later = useRef(0), go = useCallback((to: '/' | '/work' | '/blog') => {
    clearTimeout(later.current)
    const from = pageOf(location.pathname); if (location.pathname === to) { setNext(null); return }
    if (from !== 'blog' && to !== '/blog') { history.pushState(null, '', to); return }
    setNext(pageOf(to)); if (from === 'blog') later.current = window.setTimeout(() => router.push(to, { scroll: false }), FADE); else router.push(to, { scroll: false })
  }, [router])
  useEffect(() => { setNext(null); return () => clearTimeout(later.current) }, [path])
  const light = useCallback((on: boolean) => { setNight(on); document.documentElement.dataset.night = on ? '1' : ''; scene.current?.setNight(on); try { localStorage.setItem('light', on ? 'night' : 'day') } catch {} }, [])
  const noise = useCallback((on: boolean) => { setLoud(on); sounds.current?.set(on); if (on) setTimeout(() => sounds.current?.play('hover'), 60) }, [])

  const dip = useCallback((on: boolean) => { const s = scene.current; if (!s || s.isDown === on) return; s.down(on); setLow(on); setCard(null); sounds.current?.play(on ? 'whoosh' : 'back') }, [])

  useEffect(() => { if (!miss) return; const t = setTimeout(() => setMiss(0), 2600); return () => clearTimeout(t) }, [miss])
  useLayoutEffect(() => beside(tagEl.current, spot.current), [tag, hand])
  useEffect(() => {
    const root = document.documentElement.dataset, snd = (sounds.current = new Sound())
    setCalm(!!root.still); setNight(root.night === '1'); setLoud(snd.on); try { live.current.known ||= !!sessionStorage.getItem('worked') } catch {}
    const wake = () => snd.wake(), kinds = ['pointerdown', 'pointerup', 'keydown'] as const; if (snd.on && !root.still) wake(); for (const k of kinds) addEventListener(k, wake); return () => { for (const k of kinds) removeEventListener(k, wake); snd.close() }
  }, [])
  useLayoutEffect(() => {
    if (pole || page === 'blog') return
    const root = document.documentElement.dataset, w = window as unknown as { late?: number }; root.open = 'wait'; w.late = window.setTimeout(() => { if (root.open === 'wait') root.open = 'late' }, PATIENCE); setPole(true)
  }, [pole, page])
  useEffect(() => {
    if (!pole) return
    let dead = false, off = () => {}, s: Scene | undefined, timer = 0
    const root = document.documentElement.dataset, q = new URLSearchParams(location.search), still = q.has('still'), quiet = !!root.still, dark = root.night === '1', held = q.get('open')
    setTrying(q.has('p') || q.has('me'))
    const main = stage.current!.closest('main')!, accent = accentOf(q.get('p')), marks = new Marks(flat.current!, under.current!, accent), kinds: Record<string, Kind> = {}
    if (q.has('p')) for (const [k, v] of Object.entries(paints(accent))) document.documentElement.style.setProperty(k, v)
    let quick = true, over = false, swung = false, asked = false, moved = -1e9
    const small = matchMedia('(max-width: 820px)'), lay = (home: number | null) => {
      const phone = small.matches, k = home?.toFixed(5), shift = home !== null && phone ? `translateY(calc(${(1 - home).toFixed(5)} * 17svh))` : ''
      if (panel.current) panel.current.style.transform = home === null ? '' : phone ? `translateY(calc(${k} * (66svh + 40px) - 40px))` : `translateX(calc(100vw - var(--wide) - ${k} * (100vw - var(--half))))`
      for (const e of [stage.current, flat.current]) if (e && e.style.transform !== shift) e.style.transform = shift
      stage.current?.style.setProperty('--cut', home === null ? '0' : (1 - home).toFixed(4))
    }
    const say = (v: string) => { root.open = v }, done = () => { delete root.open; setReady(true) }
    const free = guard(() => !['wait', 'play', 'page'].includes(root.open ?? '') || (over && !built.current), () => { snd.wake(); built.current?.stop(); built.current = null; if (s?.opening) { quick = true; s.skip() } else if (!over) { over = true; clearTimeout((window as unknown as { late?: number }).late); say('late') } })
    const freeze = (t: number) => { for (const a of document.getAnimations()) { const e = (a.effect as KeyframeEffect).target; if (!(a instanceof CSSTransition) || e?.closest('.marks,.under')) continue; a.pause(); a.currentTime = Math.max(0, t) * 1000 } built.current?.at(Math.max(0, t - BEATS.page[0])); document.title = 'ready' }
    const snd = sounds.current!
    const hint = new Hint(tip.current!, { words: matchMedia('(hover: none)').matches ? 'Tap me' : 'Click me', calm: quiet, tap: () => s?.poke('work') })
    const idle = () => { const l = live.current; return over && !root.open && !still && !l.known && !l.away && !l.ask && !l.card && !l.inCard && !s!.hover && !s!.carrying && !s!.isDown && !s!.travel && !(small.matches && scrollY > 60) }
    const canvas = document.createElement('canvas'); stage.current!.append(canvas)
    const fonts = Promise.race([Promise.allSettled([...[500, 600, 700].map(w => `${w} 40px "Host Grotesk Variable"`), '800 40px "Overpass Variable"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, FONTS))])
    const hold = (then: () => void) => { const left = (performance.getEntriesByType('paint')[0]?.startTime ?? 0) + SEEN - performance.now(); if (left > 0 && root.open === 'wait') timer = window.setTimeout(then, left); else then() }
    Promise.all([load(), fonts]).then(([m]) => {
      if (dead) return
      const el = stage.current!
      s = new m.Scene(canvas, {
        hover: h => { const l = live.current; document.documentElement.style.cursor = h && !l.inCard ? 'pointer' : ''; if (!l.inCard) setCard(c => (c === 'me' && !h ? c : cardOf(h))) },
        keep: (from, at) => {
          const c = cardEl.current; if (!c || !live.current.card || performance.now() - moved > REST) return false
          const b = el.getBoundingClientRect(); return between([b.left + from.x, b.top + from.y], [b.left + at.x, b.top + at.y], c.getBoundingClientRect())
        },
        press: h => {
          snd.wake()
          if (h.id === 'work') { snd.play('whoosh'); go('/work') } else if (h.id === 'me') { snd.play('whoosh'); go('/blog') } else if (h.id === 'ask') { snd.play('press'); setAsk(a => !a) }
          else { snd.play('sign'); if (h.id === 'contact') location.href = 'mailto:' + links.mail; if (h.id === 'resend') window.open(links.n8n, '_blank', 'noreferrer'); if (h.id === 'signal' && !h.sub) window.open(links.status, '_blank', 'noreferrer') }
        },
        sticker: st => setTag(st ? st.name || 'A visitor' : null),
        sound: (n, a) => snd.play(n, a),
        shot: sh => {
          if (!sh) { marks.clear(); return }
          if (root.open === 'wait') say('play')
          marks.draw(sh)
          for (const h of sh.hands) if (h.kind !== kinds[h.id]) { const was = kinds[h.id]; kinds[h.id] = h.kind; if (was) snd.play(h.kind === 'cross' ? 'corner' : h.kind === 'grab' ? 'grab' : 'drop') }
          if (sh.t > ASKS && !asked && held === null) { asked = true; setDeaf(snd.blocked) }
          if (sh.home > 0 && !swung) { swung = true; snd.play('swing') }
          lay(sh.home)
          if (sh.page > 0 && root.open === 'play') { say('page'); const b = (built.current = new HomeBuild(front.current!, above.current!, below.current!, { accent, sound: (n, a) => snd.play(n, a) })); if (held === null) b.play(); else (window as unknown as { build: HomeBuild }).build = b }
          if (held !== null && document.title !== 'ready') freeze(sh.t)
        },
        ready: () => {
          over = true; lay(null)
          if (quick) { const lift = root.open === 'wait' && !still; say(lift ? 'lift' : 'cut'); if (!lift) setReady(true); timer = window.setTimeout(done, 450); return }
          void Promise.resolve(built.current?.over).then(() => { built.current = null; if (!dead && root.open === 'page') done() })
        },
        frame: () => {
          const l = live.current, v = s!.pole.view
          if (paving.current) { const px = (el.clientHeight / v.tall) * 0.86, m = (n: number) => (((n % 124) + 124) % 124).toFixed(2); paving.current.style.transform = `rotate(${(-v.roll * 0.55).toFixed(3)}deg) scale(${(4.8 / Math.max(1.2, v.tall) * 0.35 + 0.65).toFixed(4)}) translate3d(${m((-0.1 - v.look.x) * px)}px,${m((v.look.y + 0.2) * px)}px,0)` }
          const seen = 1 - Math.min(1, Math.max(0, (s!.travel - 0.72) / 0.26)); canvas.style.opacity = String(seen); canvas.style.visibility = seen ? 'visible' : 'hidden'
          hint.step(idle(), () => s!.corners('work'), el.clientWidth, el.clientHeight)
          if (l.shown && cardEl.current) put(cardEl.current, s!, l.shown, el)
          if (l.page === 'blog' && s!.travel === 1) s!.stop()
          window.dispatchEvent(new CustomEvent('stage-frame'))
        },
      }, { night: dark, calm: quiet, preserve: still, small: small.matches, accent, me: signOf(q.get('me')), board: titles.split('\n'), data: { weeks, track: null, status: live.current.status } })
      scene.current = s; (window as unknown as { scene: Scene }).scene = s
      const fit = () => { const b = el.getBoundingClientRect(); s!.resize(b.width, b.height) }
      const ro = new ResizeObserver(fit); ro.observe(el); fit()
      const inUi = (t: EventTarget | null) => t instanceof Element && !!t.closest('.card,.ask,a,button,input,textarea,.work,.home')
      const move = (e: PointerEvent) => { spot.current = [e.clientX, e.clientY]; beside(tagEl.current, spot.current); const l = live.current; l.inCard = e.target instanceof Element && !!e.target.closest('.card'); if (e.pointerType === 'touch') return; moved = performance.now(); const b = el.getBoundingClientRect(); if (l.inCard) return; s!.pointer(e.clientX - b.left, e.clientY - b.top, !inUi(e.target)) }
      let finger: { id: number; x: number; y: number } | null = null
      const stick = () => { s!.step(0.001); if (!s!.press()) { snd.play('wait'); setMiss(Date.now()) } setHand(s!.carrying) }
      const down = (e: PointerEvent) => {
        snd.wake(); finger = null; if (e.button !== 0 || live.current.away) return
        if (live.current.card === 'me' && e.target instanceof Element && !e.target.closest('.card,.name')) setCard(null)
        const touch = e.pointerType === 'touch'; live.current.inCard = e.target instanceof Element && !!e.target.closest('.card')
        if (inUi(e.target)) { if (touch && !live.current.inCard) s!.pointer(0, 0, false); return }
        if (touch) { finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; return }
        const b = el.getBoundingClientRect(); s!.pointer(e.clientX - b.left, e.clientY - b.top, true)
        if (s!.carrying) stick(); else if (s!.press()) e.preventDefault()
      }
      const up = (e: PointerEvent) => {
        const f = finger; finger = null; if (!f || f.id !== e.pointerId || Math.hypot(e.clientX - f.x, e.clientY - f.y) > TAP || live.current.away) return
        const b = el.getBoundingClientRect(), was = s!.hover; s!.pointer(e.clientX - b.left, e.clientY - b.top, true)
        if (s!.carrying) { stick(); return }
        s!.step(0.001); const h = s!.hover; if (h && (h.id === 'work' || h.id === 'me' || h.id === 'ask' || (was?.id === h.id && was.sub === h.sub))) s!.press()
      }
      const leave = (e: PointerEvent) => { if (e.pointerType !== 'touch') s!.pointer(0, 0, false) }, stop = () => { finger = null }, key = () => snd.wake()
      addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', stop); document.documentElement.addEventListener('pointerleave', leave); addEventListener('keydown', key)
      off = () => { ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); document.documentElement.removeEventListener('pointerleave', leave); removeEventListener('keydown', key) }
      let roll = 0, rolled = 0
      const wheel = (e: WheelEvent) => {
        if (!s!.carrying) { if (live.current.away || live.current.card === 'contact' || small.matches || e.ctrlKey || (e.target instanceof Element && e.target.closest('.ask,.home,.card'))) return; const now = performance.now(); if (now - rolled > 260) roll = 0; rolled = now; roll += e.deltaY; if (Math.abs(roll) > 60 && s!.isDown !== roll > 0) { dip(roll > 0); roll = 0 } return }
        e.preventDefault(); if (e.shiftKey) s!.sizeHand(-Math.sign(e.deltaY || e.deltaX) * 0.02); else s!.turnHand(Math.sign(e.deltaY) * -0.09) }
      addEventListener('wheel', wheel, { passive: false }); const was = off; off = () => { was(); removeEventListener('wheel', wheel) }
      fetch('/api/stickers').then(r => (r.ok ? r.json() : null)).then((b: { stickers?: Sticker[] } | null) => { if (b?.stickers && !dead) { s!.stickers(b.stickers); setCount(b.stickers.length) } }).catch(() => {})
      clearTimeout((window as unknown as { late?: number }).late)
      const run = () => { if (still) { for (let i = 0; i < 20; i++) s!.step(0.05); s!.draw() } else s!.start() }
      const cover = () => { if (still || s!.opening) return; if (small.matches && !live.current.away && scrollY > innerHeight * 0.66) s!.stop(); else s!.start() }
      awake.current = cover; addEventListener('scroll', cover, { passive: true }); const rest = off; off = () => { rest(); removeEventListener('scroll', cover) }
      if (live.current.away) { hold(() => { s!.skip(); s!.go('work', true); run() }); return }
      if (root.open === 'wait' && scrollY <= 40 && !quiet) {
        quick = false
        s.enter(); if (held !== null) s.openAt(+held); hold(run)
      } else { quick = root.open === 'wait'; hold(() => { s!.skip(); run() }) }
    }).catch(e => { if (dead) return; console.warn('The pole could not be drawn.', e); over = true; if (root.open) say('late') })
    return () => { dead = true; clearTimeout(timer); built.current?.stop(); built.current = null; free(); off(); marks.clear(); hint.clear(); s?.dispose(); scene.current = null; canvas.remove() }
  }, [go, dip, tried, pole, titles])

  useEffect(() => { if (away) built.current?.stop(); if (scene.current?.opening) scene.current.skip(); scene.current?.go(page === 'work' ? 'work' : page === 'blog' ? 'me' : null); if (scene.current) awake.current(); if (onWork) { live.current.known = true; try { sessionStorage.setItem('worked', '1') } catch {} } if (away) { setHand(false); setLow(false); setCard(null); setAsk(false) } if (page !== 'blog') document.title = onWork ? 'Work, Silke Pilon' : 'Silke Pilon' }, [page, onWork, away])
  useEffect(() => { if (music || status) scene.current?.data({ weeks, track: music?.track ?? null, status }) }, [music, status])
  useEffect(() => { if (card) { setShown(card); return } const t = setTimeout(() => setShown(null), 240); return () => clearTimeout(t) }, [card])
  useEffect(() => { if (!shown) live.current.inCard = false }, [shown])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = e.target instanceof Element && !!e.target.closest('input,textarea')
      if (e.key === 'Escape') { if (scene.current?.carrying) { scene.current.drop(); setHand(false) } else if (live.current.ask) setAsk(false); else if (live.current.away) go('/'); else { live.current.inCard = false; if (scene.current) scene.current.held = null; setCard(null); dip(false) } }
      if (e.key === '/' && !typing) { e.preventDefault(); if (live.current.away) go('/'); setAsk(true) }
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [go])

  const hold = (h: Hover) => { if (scene.current) scene.current.held = h; setCard(cardOf(h)); if (h) play('hover') }
  const tools = useMemo<SiteTools>(() => ({
    light, sound: noise, open: p => go(p === 'home' ? '/' : `/${p}`),
    scroll: key => { go('/work'); setFilter(f => (f && !f.includes(key) ? null : f)); setGoto({ key, n: Date.now() }) },
    filter: keys => { setFilter(keys); if (keys) go('/work') },
    point: h => { go('/'); if (scene.current) scene.current.held = h; setCard(cardOf(h)); setTimeout(() => { if (scene.current?.held === h) { scene.current.held = null; setCard(null) } }, 3200) },
    play, scene: () => scene.current, hand: () => { setMiss(0); setHand(true); dip(true); if (innerWidth <= 820) scrollTo({ top: 0, behavior: 'smooth' }) },
    low: say => { setNote(say); dip(true); if (innerWidth <= 820) scrollTo({ top: 0, behavior: 'smooth' }) }, stuck: (by = 1) => setCount(c => Math.max(0, c + by)), ask: () => setAsk(true),
  }), [go, light, noise, play, dip])
  useEffect(() => { if (ask) dip(false) }, [ask, dip])
  const askNow = (text: string) => { setAsk(true); setSeed({ text, n: Date.now() }) }

  const off = useRef(0), name = {
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'touch') return; clearTimeout(off.current); if (live.current.card !== 'me') play('hover'); setCard('me') },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === 'touch') return; off.current = window.setTimeout(() => { if (!live.current.inCard) setCard(c => (c === 'me' ? null : c)) }, 130) },
    onPointerUp: (e: React.PointerEvent) => { if (e.pointerType === 'touch') setCard(c => (c === 'me' ? null : 'me')) },
    onFocus: (e: React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) setCard('me') }, onBlur: () => setCard(c => (c === 'me' ? null : c)),
  }
  const C = shown
  return <main className="site" data-page={page} data-ready={ready} data-calm={calm} data-focus={!!card}>
    <div className="paving" aria-hidden="true"><div ref={paving} /></div>
    <div className="panel" ref={panel} aria-hidden="true" />
    <div className="home-under" ref={below} aria-hidden="true" />
    <section className="home" ref={front} aria-hidden={away} inert={away}>
      <Lines as="h1">I’m <button type="button" className="name" {...name}>Silke</button>. I build developer tools.<br /><span className="soft">Mostly in <em>Rust</em>, <em>TypeScript</em> and <em>plastic</em>.</span></Lines>
      <div className="about">
        <Lines as="h2" start={3}>About</Lines>
        <Lines start={4}>I’m a software developer in the Netherlands. As a contractor for <a href="https://resend.com" target="_blank" rel="noreferrer"><Tiles of={['resend']} />Resend</a> I maintain their official <a href={links.n8n} target="_blank" rel="noreferrer"><Tiles of={['n8n']} from={1} />n8n node</a>: 111 merged pull requests and about 6,000 downloads a month.</Lines>
        <Lines start={7}>Next to that I study at <a href="https://www.windesheim.com" target="_blank" rel="noreferrer"><Tiles of={['windesheim']} from={1} />Windesheim</a> and build <span className="keep"><Tiles of={['website']} />websites</span> for clients.</Lines>
        <Lines start={8}>In my own time I make apps for <span className="keep"><Tiles of={['linux', 'gtk', 'rust']} />Linux,</span> run a <span className="keep"><Tiles of={['kubernetes', 'argo', 'rack']} from={1} />homelab</span> and design things for my <span className="keep"><Tiles of={['printer']} />3D printer.</span> I write about it on my <a href="/blog" onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); play('whoosh'); scene.current?.poke('me'); go('/blog') }}><Tiles of={['blog']} />blog</a>. <a href="/work" onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); play('whoosh'); scene.current?.poke('work'); go('/work') }}><Tiles of={['work']} from={1} />See my work</a></Lines>
      </div>
      <div className="stack">
        <Lines as="h2" start={11}>What I use</Lines>
        <Lines start={12}>I write most things in <span className="keep"><Tiles of={['rust']} />Rust</span> and <span className="keep"><Tiles of={['typescript', 'react']} from={1} />TypeScript,</span> plus <span className="keep"><Tiles of={['kotlin']} />Kotlin</span> for my watch and <span className="keep"><Tiles of={['python']} from={1} />Python</span> for parts I print. My servers run <span className="keep"><Tiles of={['kubernetes', 'argo']} from={2} />Kubernetes</span> on <span className="keep"><Tiles of={['linux']} from={1} />Linux.</span></Lines>
      </div>
      <form className="quick" onSubmit={e => { e.preventDefault(); const i = e.currentTarget.elements.namedItem('q') as HTMLTextAreaElement; const v = i.value.trim(); i.value = ''; tall(i); i.blur(); if (v) askNow(v); else setAsk(true) }}>
        <label><span className="sr">Ask about my work</span><textarea name="q" rows={1} autoComplete="off" placeholder="Ask about my work, or paste a job ad" onChange={e => tall(e.currentTarget)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} /></label><kbd>/</kbd>
      </form>
      <footer className="feet">
        <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={20} /></a><a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={20} /></a><a href={'mailto:' + links.mail} aria-label="Email"><Mail size={20} /></a>
        <button type="button" onClick={() => noise(!loud)} aria-label={loud ? 'Turn sound off' : 'Turn sound on'}>{loud ? <SoundOn size={20} /> : <SoundOff size={20} />}</button>
        <button type="button" onClick={() => { play('switch'); light(!night) }} aria-label={night ? 'Switch to day' : 'Switch to night'}>{night ? <Sun size={20} /> : <Moon size={20} />}</button>
      </footer>
    </section>
    <Work on={onWork} night={night} calm={calm} sound={play} back={() => { play('back'); go('/') }} filter={filter} onFilter={setFilter} goto={goto} />
    <Blog on={page === 'blog'} path={pageOf(path) === 'blog' ? path : null} night={night} sound={play} home={() => { play('back'); go('/') }}>{children}</Blog>
    <div className="stage" ref={stage}><div className="under" ref={under} aria-hidden="true" /></div>
    <div className="marks" ref={flat} aria-hidden="true" />
    <div className="marks whole" ref={above} aria-hidden="true" />
    <div className="marks hint" ref={tip} aria-hidden="true" />
    <button type="button" className="hear" data-on={deaf} tabIndex={-1} onClick={() => { setDeaf(false); noise(true) }}><SoundOff size={20} />Turn on sound</button>
    <div className="keys">{([['me', null, 'Read my blog'], ['contact', null, 'Email Silke'], ['resend', null, 'Work at Resend'], ['work', null, 'My work'], ['signal', 0, 'Status of my sites'], ['signal', 1, 'A year of code'], ['signal', 2, 'Music'], ['ask', null, 'Ask']] as [Id, number | null, string][]).map(([id, sub, label]) => <button key={label} type="button" tabIndex={away ? -1 : 0} onFocus={e => { if (e.currentTarget.matches(':focus-visible')) hold({ id, sub }) }} onBlur={() => hold(null)} onClick={() => scene.current?.press()}>{label}</button>)}</div>
    {C && <div ref={cardEl} className="card" data-kind={C} data-side={place[C].side} data-on={!!card} onPointerEnter={e => { if (e.pointerType === 'touch') return; live.current.inCard = true; clearTimeout(off.current); const at = place[C].at; if (at && scene.current) scene.current.held = { id: at[0], sub: at[1] }; setCard(C) }} onPointerLeave={e => { if (e.pointerType === 'touch') return; live.current.inCard = false; if (scene.current) scene.current.held = null; if (!scene.current?.hover) setCard(null) }}>
      <div className="card-in" key={C}>{C === 'me' ? <MeCard /> : C === 'contact' ? <ContactCard sound={play} on={card === 'contact'} /> : C === 'resend' ? <ResendCard /> : C === 'status' ? <StatusCard status={status} /> : C === 'git' ? <GitCard /> : <MusicCard music={music} />}</div><i className="tip" />
    </div>}
    {!away && !hand && <div className="wall" data-low={low} data-card={!!card}>
      {low ? <><button type="button" onClick={() => dip(false)} aria-label="Back up to the signs"><Up size={17} /></button><button type="button" onClick={() => { setAsk(true); setFill({ text: 'Make me a sticker of ', n: Date.now() }) }}>Make a sticker</button></>
        : <button type="button" onClick={() => dip(true)}>{count ? `${count} ${count === 1 ? 'sticker' : 'stickers'} from visitors` : 'Leave a sticker'}<Down size={16} /></button>}
    </div>}
    {tag && !hand && <div className="tag" ref={tagEl} role="status">{tag}</div>}
    {hand && <div className="place" key={miss} data-miss={!!miss} role="status">{miss ? <span>No room there. Try the pole, or an empty spot on the cabinet.</span> : null}<span className="fine">Click where it should stick. Scroll to turn it, shift and scroll to resize.</span><span className="thumb">Tap where it should stick.</span><button type="button" onClick={() => { scene.current?.drop(); setHand(false) }}>Cancel</button></div>}
    <p className="sr" role="status">{note}</p>
    {trying && !away && <Choices pick={setTried} />}
    <AskPanel open={ask && !away} close={() => setAsk(false)} seed={seed} fill={fill} tools={tools} calm={calm} />
    <noscript><p>This page draws its signpost with JavaScript. My work is on GitHub at SilkePilon, and my address is devsilkepilon@gmail.com.</p></noscript>
  </main>
}

function tall(el: HTMLTextAreaElement) { el.style.height = '0'; el.style.height = el.scrollHeight + 'px' }
function beside(el: HTMLElement | null, [x, y]: [number, number]) { if (el) el.style.transform = `translate3d(${Math.min(innerWidth - el.offsetWidth - 12, x + 14)}px,${Math.min(innerHeight - 44, y + 18)}px,0)` }
function put(el: HTMLElement, s: Scene, kind: Card, stage: HTMLElement) {
  const { at, side } = place[kind], named = at ? null : document.querySelector('.name')!.getBoundingClientRect(), r = at ? s.at(...at) : named!, b = at ? stage.getBoundingClientRect() : { left: 0, top: 0, bottom: named!.bottom + 14 + el.offsetHeight + 10 }, w = el.offsetWidth, h = el.offsetHeight, W = innerWidth, H = innerHeight
  if (W <= 820) { el.style.transform = `translate3d(${(W - w) / 2}px,${b.bottom - h - 14}px,0)`; return }
  let x: number, y: number
  if (side === 'left') { const cy = b.top + (r.top + r.bottom) / 2; x = b.left + r.left - w - 20; y = Math.min(H - h - 16, Math.max(16, cy - h * 0.5)); el.style.setProperty('--tip', `${Math.min(h - 40, Math.max(40, cy - y))}px`) }
  else { const cx = b.left + r.left + (r.right - r.left) * 0.6; x = Math.max(16, cx - w * (at ? 0.68 : 0.24)); y = b.top + r.bottom + (at ? 2 : 10); el.style.setProperty('--tip', `${cx - x}px`) }
  el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
}
function Choices({ pick }: { pick: (query: string) => void }) {
  const [now, set] = useState<{ me: SignId; p: AccentId } | null>(null)
  useEffect(() => { const q = new URLSearchParams(location.search), p = q.get('p') ?? ''; set({ me: signOf(q.get('me')), p: Object.hasOwn(ACCENTS, p) ? (p as AccentId) : ACCENT }) }, [])
  if (!now) return null
  const go = (to: typeof now) => { const q = `/?me=${to.me}&p=${to.p}`; history.replaceState(null, '', q); set(to); pick(q) }
  return <div className="choices">
    <div role="group" aria-label="Try a top sign">{(Object.keys(SIGNS) as SignId[]).map(id => <button key={id} type="button" aria-pressed={now.me === id} onClick={() => now.me === id || go({ ...now, me: id })}>{SIGNS[id]}</button>)}</div>
    <div role="group" aria-label="Try a colour">{(Object.keys(ACCENTS) as AccentId[]).map(id => <button key={id} type="button" aria-pressed={now.p === id} onClick={() => now.p === id || go({ ...now, p: id })}><i style={{ background: ACCENTS[id].tint.plate }} />{ACCENTS[id].name}</button>)}</div>
  </div>
}
void work
