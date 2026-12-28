'use client'
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Spring } from '@/engine/spring'
import { calendar, say, until, year } from '@/lib/activity'
import { contributions, links, resend, weeks } from '@/lib/facts'
import { Ring, stand, wrap } from '@/lib/ring'
import type { Health, Notice, Site, Status } from '@/engine/pole/part'
import type { Music } from '@/lib/spotify'
import { Check, Copy, Github, Linkedin, Mail, Merge, Out } from './icons'

const css = (v: Record<string, string | number>) => v as CSSProperties
function useNow(ms = 1000) { const [n, set] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => set(new Date()), ms); return () => clearInterval(t) }, [ms]); return n }

export function MeCard({ photo = true }: { photo?: boolean }) {
  return <div className="c-me">
    {photo && <img src="/me/portrait.webp" alt="Portrait of Silke" width={132} height={156} />}
    <div><b>Silke Pilon</b><p>Software developer in the Netherlands</p>
      <ul><li>Contractor at Resend</li><li>Student at Windesheim</li><li>Websites for clients</li></ul></div>
  </div>
}

const GRID = calendar.slice(Math.max(0, weeks.length - 26), weeks.length).flat()
const ways = [
  { key: 'mail', name: 'Email', href: `mailto:${links.mail}`, lead: '', address: links.mail, icon: Mail },
  { key: 'github', name: 'GitHub', href: links.github, lead: 'github.com/', address: 'SilkePilon', icon: Github },
  { key: 'linkedin', name: 'LinkedIn', href: links.linkedin, lead: 'linkedin.com/in/', address: 'silke-pilon', icon: Linkedin },
] as const
const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
export function ContactCard({ sound, on }: { sound: (n: string, a?: number) => void; on: boolean }) {
  const [at, set] = useState(0), [copied, setCopied] = useState(false), cards = useRef<(HTMLAnchorElement | null)[]>([]), live = useRef({ sound, on }); live.current = { sound, on }
  const ring = useRef(new Ring()), wake = useRef(() => {}), grab = useRef<{ x: number; y: number; id: number; way: 'x' | 'y' | null; from: number; pull: number; t: number; v: number } | null>(null), slid = useRef(false)
  const turned = (by: number) => { wake.current(); if (by) { const i = wrap(ring.current.at, 3); set(i); live.current.sound('key', i) } }
  useLayoutEffect(() => {
    const r = ring.current, s = new Spring(r.goal, 300, 30), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let raf = 0, last = 0
    const put = () => cards.current.forEach((c, i) => { if (!c) return; const p = stand(i, s.x, 3); c.style.transform = `translateX(${p.x.toFixed(2)}px) translateZ(${p.z.toFixed(2)}px) rotateY(${p.turn.toFixed(2)}deg)`; c.style.filter = p.light > 0.999 ? '' : `brightness(${p.light.toFixed(3)})`; c.style.zIndex = String(p.order) })
    const step = (n: number) => {
      raf = 0; const by = r.rest(n); if (by) turned(by)
      s.to = calm && !r.held ? r.at : r.goal; s.k = r.held ? 1400 : 300; s.c = r.held ? 75 : 30
      if (calm) s.set(s.to); else s.step(last ? Math.min(0.05, (n - last) / 1000) : 0.016)
      last = n; if (s.still && !r.off) { s.set(s.to); last = 0 } else if (!raf) raf = requestAnimationFrame(step)
      put()
    }
    wake.current = () => { if (!raf) raf = requestAnimationFrame(step) }; put()
    const wheel = (e: WheelEvent) => {
      const el = e.target instanceof Element ? e.target : null; if (!live.current.on || e.ctrlKey || (!el?.closest('.card') && (el?.closest('.ask,.home') || matchMedia('(max-width: 820px)').matches))) return
      e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; turned(r.wheel(d * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1), performance.now()))
    }
    const key = (e: KeyboardEvent) => { const by = NEXT[e.key]; if (!by || !live.current.on || e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof Element && e.target.closest('input,textarea'))) return; e.preventDefault(); r.drag(by); turned(r.drop()) }
    addEventListener('wheel', wheel, { passive: false }); addEventListener('keydown', key)
    return () => { cancelAnimationFrame(raf); removeEventListener('wheel', wheel); removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const drop = (e: PointerEvent<HTMLElement>) => { const g = grab.current; grab.current = null; if (g?.way) turned(ring.current.drop(e.timeStamp - g.t > 80 ? 0 : g.v)) }
  const drag = (e: PointerEvent<HTMLElement>) => {
    const g = grab.current; if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (!g.way) { if (Math.hypot(dx, dy) < 7) return; g.way = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; g.from = g.way === 'x' ? dx : dy; slid.current = true; e.currentTarget.setPointerCapture(g.id) }
    const pull = (g.from - (g.way === 'x' ? dx : dy)) / 130, dt = Math.max(1, e.timeStamp - g.t); g.v = g.v * 0.5 + ((pull - g.pull) / dt) * 500; g.pull = pull; g.t = e.timeStamp
    ring.current.drag(pull); wake.current()
  }
  const w = ways[at], pick = (i: number) => { const r = ring.current; r.drag(wrap(i - r.at + 1, 3) - 1); turned(r.drop()) }
  const copy = async () => { await navigator.clipboard.writeText(w.key === 'mail' ? links.mail : w.href).catch(() => {}); setCopied(true); sound('switch'); setTimeout(() => setCopied(false), 1100) }
  return <div className="c-con">
    <button type="button" className="pill" onClick={copy} data-copied={copied} aria-label={`Copy ${w.name} address`}>
      <span className="pill-in" key={copied ? 'c' : w.key}>{copied ? <><Check size={16} />Copied</> : <><w.icon size={16} /><span><i>{w.lead}</i>{w.address}</span><Copy size={14} /></>}</span>
    </button>
    <div className="ring" onPointerDown={e => { slid.current = false; if (!e.button) grab.current = { x: e.clientX, y: e.clientY, id: e.pointerId, way: null, from: 0, pull: 0, t: e.timeStamp, v: 0 } }} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
      {ways.map((v, i) => <a key={v.key} ref={e => { cards.current[i] = e }} href={v.href} target={v.key === 'mail' ? undefined : '_blank'} rel="noreferrer" draggable={false} className={`mini mini-${v.key}`} tabIndex={i === at ? 0 : -1} aria-hidden={i !== at} aria-label={`Open ${v.name}`}
        onClick={e => { if (slid.current) e.preventDefault(); else if (i !== at) { e.preventDefault(); pick(i) } }}>
        {v.key === 'mail' && <><header>New message</header><p><i>To</i>{links.mail}</p><p><i>Subject</i>Hello Silke</p><p className="body">Hi Silke,<br /><span className="caret" /></p><span className="send">Send</span></>}
        {v.key === 'github' && <><div className="cells">{GRID.map((d, k) => <i key={k} data-c={d?.tone ?? 0} />)}</div><img src="/me/portrait.webp" alt="" draggable={false} /><b>SilkePilon</b><p>{contributions.toLocaleString('en')} contributions in {year}</p></>}
        {v.key === 'linkedin' && <><div className="bar" /><img src="/me/portrait.webp" alt="" draggable={false} /><b>Silke Pilon</b><p>Software developer, contractor at Resend</p><span className="send">Connect</span></>}
      </a>)}
    </div>
  </div>
}

const pulls: [number, string][] = [[245, 'Let runs finish when stopping an automation'], [243, 'Keep status code and description with Continue'], [240, 'Send failed items to the error output'], [239, 'Stop HTML-escaping the email subject']]
export function ResendCard() {
  return <div className="c-res">
    <b>I maintain Resend’s n8n node</b>
    <p>{resend.prs} pull requests merged since {resend.first}. About {resend.downloads} downloads a month.</p>
    <ul>{pulls.map(([n, t], i) => <li key={n} style={css({ '--n': i })}><Merge size={15} /><span>{t}</span><i>{n}</i></li>)}</ul>
    <a href={links.n8n} target="_blank" rel="noreferrer">Open the repository<Out size={14} /></a>
  </div>
}

const STATE: Record<Health, string> = { up: 'Up', degraded: 'Problems', down: 'Down', maintenance: 'Paused', unknown: 'No data' }
const RANK: Health[] = ['down', 'degraded', 'maintenance', 'unknown', 'up']
const uptime = (n: number | null) => (n === null ? 'No data' : `${n >= 100 ? 100 : Math.min(99.99, n).toFixed(n < 99 ? 1 : 2)}%`)
const when = (n: Notice, now: number) => (n.phase === 'soon' ? `planned for ${new Date(n.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : n.phase === 'past' ? `ended ${ago(n.at, now)}` : `started ${ago(n.at, now)}`)
export function StatusCard({ status }: { status: Status | null }) {
  const now = useNow(30000).getTime()
  if (!status) return <div className="c-status"><b>Checking</b><p>Asking the status page how my sites are doing.</p></div>
  const { notices } = status, on = notices.filter(n => n.phase === 'now'), next = notices.find(n => n.phase === 'soon') ?? notices.findLast(n => n.phase === 'past'), told = on.length ? on.slice(-2).reverse() : next ? [next] : []
  const sites = [...status.sites].sort((a: Site, b: Site) => RANK.indexOf(a.health) - RANK.indexOf(b.health))
  return <div className="c-status">
    <b>{status.title}</b>
    {!on.length && <p>{sites.length ? 'My sites and homelab over the last 30 days.' : 'It runs in my homelab too, so it may be down as well.'}</p>}
    {told.map(n => <p key={n.url}><a href={n.url} target="_blank" rel="noreferrer">{n.title}</a>, {when(n, now)}</p>)}
    {sites.length > 0 && <ul>{sites.map((s, i) => <li key={s.tag} data-health={s.health} style={css({ '--n': i })}><a href={`${links.status}/monitors/${encodeURIComponent(s.tag)}`} target="_blank" rel="noreferrer">
      <span>{s.name}</span><span className="days" aria-hidden="true">{s.days.map((d, k) => <i key={k} data-health={d} />)}</span><em>{s.health === 'up' ? uptime(s.uptime) : STATE[s.health]}</em>
      {s.off.length > 0 && <small>{s.off.join(', ')}</small>}
    </a></li>)}</ul>}
    <a className="more" href={links.status} target="_blank" rel="noreferrer">Open the status page<Out size={14} /></a>
  </div>
}

const HALVES = [{ from: 0, weeks: calendar.slice(0, 26) }, { from: 26, weeks: calendar.slice(26) }]
const Weeks = memo(function Weeks({ from, weeks }: (typeof HALVES)[number]) {
  return weeks.map((w, i) => { const one = w.find(d => d?.date.getUTCDate() === 1); return <g key={i} style={css({ '--n': from + i })}>
    {one && <text x={i * 10} y={9}>{say(one.date, { month: 'short' }).slice(0, 3)}</text>}
    {w.map((d, k) => d && <rect key={k} x={i * 10} y={18 + k * 10} width={8} height={8} rx={2} data-tone={d.count === null ? 'later' : d.tone} />)}
  </g> })
})
export function GitCard() {
  const [on, set] = useState<{ week: number; day: number } | null>(null), d = on && calendar[on.week][on.day]
  const point = (e: PointerEvent<HTMLElement>) => {
    const svg = e.target instanceof Element ? e.target.closest('svg') : null; if (!svg) return
    const b = svg.getBoundingClientRect(), k = b.width / svg.viewBox.baseVal.width, week = +svg.dataset.from! + Math.floor((e.clientX - b.left + k) / k / 10), day = Math.floor(((e.clientY - b.top + k) / k - 18) / 10), there = calendar[week]?.[day]
    set(was => (there && there.count !== null ? (was?.week === week && was.day === day ? was : { week, day }) : null))
  }
  return <div className="c-git">
    <b>{(d?.count ?? contributions).toLocaleString('en')}</b><p>{d ? `${d.count === 1 ? 'contribution' : 'contributions'} on ${say(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : `contributions on GitHub in ${year}`}</p>
    <div className="year" onPointerDown={point} onPointerMove={point} onPointerLeave={e => { if (e.pointerType !== 'touch') set(null) }}>
      {HALVES.map(h => { const w = on ? on.week - h.from : -1; return <svg key={h.from} data-from={h.from} viewBox={`0 0 ${h.weeks.length * 10} 86`} style={css({ '--w': h.weeks.length })} aria-hidden="true"><Weeks {...h} />{on && w >= 0 && w < h.weeks.length && <rect className="here" x={w * 10 - 0.5} y={17.5 + on.day * 10} width={9} height={9} rx={2.4} />}</svg> })}
    </div>
    <footer><span>Up to {say(until)}</span><span className="tones">Less{[0, 1, 2, 3, 4].map(t => <i key={t} data-tone={t} />)}More</span></footer>
  </div>
}

const time = (ms: number) => `${Math.floor(ms / 6e4)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
const SpotifyMark = () => <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.500a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm4.8 15.100c-.2.3-.6.4-.9.2-2.5-1.5-5.6-1.8-9.2-1-.4.1-.7-.1-.8-.5s.1-.7.5-.8c4-.9 7.4-.5 10.2 1.2.3.2.4.6.2.900Zm1.3-2.900c-.3.4-.8.5-1.2.300-2.8-1.7-7.1-2.2-10.4-1.2-.4.1-.9-.1-1-.600-.1-.4.1-.9.6-1 3.8-1.1 8.5-.6 11.7 1.4.4.2.5.7.3 1.100Zm.1-3c-3.4-2-9-2.2-12.2-1.2-.5.2-1.1-.1-1.3-.700-.2-.5.1-1.1.700-1.3 3.7-1.1 9.9-.9 13.8 1.4.5.3.7 1 .4 1.5-.3.4-.9.6-1.4.300Z" /></svg>
export function MusicCard({ music }: { music: Music | null }) {
  const now = useNow(500).getTime(), t = music?.track
  if (!t) return <div className="c-music empty"><div className="flatline" /><b>{!music ? 'Listening' : music.problem ? 'No answer from Spotify' : music.connected ? 'Nothing playing' : 'Nothing playing yet'}</b><p>{!music ? 'Asking Spotify what plays.' : music.problem ? 'The song I am playing shows up here when it answers again.' : music.connected ? 'It is quiet here right now.' : 'The song I am playing will show up here.'}</p></div>
  const p = Math.min(t.length, t.progress + (t.playing ? now - t.at : 0))
  return <div className="c-music">
    <div className="now">{t.cover ? <img src={t.cover} alt={`Cover of ${t.album ?? t.title}`} width={96} height={96} /> : <span className="nocover" />}
      <div><b>{t.title}</b><p>{t.artist}</p><p className="when">{t.playing ? 'Playing now' : music.played ? `Played ${ago(music.played, now)}` : 'Paused'}</p></div></div>
    {t.playing || !music.played ? <div className="line"><span>{time(p)}</span><i><u style={{ transform: `scaleX(${p / t.length})` }} /></i><span>{time(t.length)}</span></div> : null}
    <a href={t.url ?? 'https://open.spotify.com'} target="_blank" rel="noreferrer"><SpotifyMark />Listen on Spotify</a>
  </div>
}
function ago(iso: string, now: number) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 6e4)), day = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 }, days = day(now) - day(Date.parse(iso))
  return m < 2 ? 'just now' : m < 60 ? `${m} minutes ago` : m < 120 ? 'an hour ago' : !days || m < 360 ? `${Math.floor(m / 60)} hours ago` : days === 1 ? 'yesterday' : `${days} days ago`
}
