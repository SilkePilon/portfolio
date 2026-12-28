import type { Health, Notice, Site, Status, Trouble } from '@/engine/pole/part'
import { links } from './facts'

export const DAYS = 30
export const STALE = 5 * 60_000
const KEEP = 30_000
const HEALTH: Record<string, Health> = { UP: 'up', DOWN: 'down', DEGRADED: 'degraded', MAINTENANCE: 'maintenance' }
const WORST: Health[] = ['down', 'degraded', 'maintenance', 'unknown', 'up']

type Day = { countOfUp: number; countOfDown: number; countOfDegraded: number; countOfMaintenance: number }
export type Bars = { data: Record<string, { name: string; currentStatus: string; uptime: string; uptimeData: Day[] }> }
export type Events = { notifications: { eventURL: string; eventTitle: string; eventDate: string; eventType: string; eventStatus: string }[] }
export type Page = { tags: string[]; members: Record<string, string[]> }

// The page data of Kener is a SvelteKit payload: one flat list in which objects and arrays hold positions in that list.
export function pageOf(body: string): Page {
  const nodes = (JSON.parse(body.split('\n')[0]) as { nodes: ({ data?: unknown[] } | null)[] }).nodes
  for (const n of nodes) {
    const d = n?.data, top = d?.[0] as Record<string, number> | undefined; if (!d || !top || !('monitorTags' in top)) continue
    const list = (at: number) => ((d[at] ?? []) as number[]).map(i => String(d[i]))
    return { tags: list(top.monitorTags), members: Object.fromEntries(Object.entries((d[top.monitorGroupMembersByTag] ?? {}) as Record<string, number>).map(([k, at]) => [k, list(at)])) }
  }
  throw new Error('no monitors on the status page')
}

const dayOf = (d: Day): Health => (d.countOfDown ? 'down' : d.countOfDegraded ? 'degraded' : d.countOfMaintenance ? 'maintenance' : d.countOfUp ? 'up' : 'unknown')
const phases: Record<string, Notice['phase']> = { RESOLVED: 'past', COMPLETED: 'past', SCHEDULED: 'soon' }
const names = (l: { name: string }[]) => (l.length > 3 ? `${l.length} services` : l.map(t => t.name).join(', ').replace(/, ([^,]*)$/, ' and $1'))

function titleOf(health: Health, trouble: Trouble[], notices: Notice[]) {
  if (health === 'unknown') return 'No answer from the status page'
  if (health === 'up') return 'Everything is up'
  if (!trouble.length) return notices.findLast(n => n.phase === 'now')?.title ?? 'Something is wrong'
  const down = trouble.every(t => t.health === 'down'), planned = trouble.every(t => t.health === 'maintenance')
  return planned ? `Maintenance on ${names(trouble)}` : down ? `${names(trouble)} ${trouble.length > 1 ? 'are' : 'is'} down` : `Problems with ${names(trouble)}`
}

export function statusOf(page: Page, bars: Bars, events: Events): Status {
  const health = (tag: string): Health => HEALTH[bars.data[tag]?.currentStatus] ?? 'unknown', bad = (h: Health) => h !== 'up' && h !== 'unknown'
  const off = (tag: string) => (page.members[tag] ?? []).filter(m => bad(health(m))).map((m): Trouble => ({ name: bars.data[m].name, health: health(m) }))
  // A group can wait for its next check while a member is already down, so members count as well.
  const group = (tag: string): Health => { const h = health(tag), l = off(tag); return bad(h) || !l.length ? h : l.every(t => t.health === 'maintenance') ? 'maintenance' : 'degraded' }
  const sites = page.tags.map((tag): Site => {
    const b = bars.data[tag], uptime = parseFloat(b?.uptime)
    return { tag, name: b?.name ?? tag, health: group(tag), uptime: Number.isFinite(uptime) ? uptime : null, days: (b?.uptimeData ?? []).slice(-DAYS).map(dayOf), off: off(tag).map(t => t.name) }
  })
  const trouble = sites.flatMap((s): Trouble[] => (s.off.length ? off(s.tag) : bad(s.health) ? [{ name: s.name, health: s.health }] : []))
  const notices = events.notifications.filter(e => /^\/(incidents|maintenances)\/\d+$/.test(e.eventURL)).map((e): Notice => ({ title: e.eventTitle, url: links.status + e.eventURL, kind: e.eventType === 'maintenance' ? 'maintenance' : 'incident', phase: phases[e.eventStatus] ?? 'now', at: e.eventDate }))
  const seen: Health[] = [...sites.map(s => s.health), ...trouble.map(t => t.health), ...notices.filter(n => n.phase === 'now').map((n): Health => (n.kind === 'maintenance' ? 'maintenance' : 'degraded'))]
  const all = WORST.find(h => seen.includes(h)) ?? 'unknown', mute = sites.filter(s => s.health === 'unknown')
  return { health: all, title: all === 'unknown' && mute.length < sites.length ? `No data for ${names(mute)}` : titleOf(all, trouble, notices), sites, trouble, notices }
}

export const SILENT: Status = { health: 'unknown', title: titleOf('unknown', [], []), sites: [], trouble: [], notices: [] }

let kept: { at: number; good: number; body: Status } | null = null, busy: Promise<Status> | null = null

async function ask(): Promise<Status> {
  const get = async (path: string) => { const r = await fetch(links.status + path, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`${path.split('?')[0]}: ${r.status}`); return r }
  const page = pageOf(await (await get('/__data.json')).text()), tags = encodeURIComponent([...new Set([...page.tags, ...Object.values(page.members).flat()])].join())
  const [bars, events] = await Promise.all([get(`/dashboard-apis/monitor-bars?tags=${tags}&days=${DAYS}`).then(r => r.json() as Promise<Bars>), get(`/dashboard-apis/notifications?tags=${tags}`).then(r => r.json() as Promise<Events>)])
  return statusOf(page, bars, events)
}

export async function status(): Promise<Status> {
  if (kept && Date.now() - kept.at < KEEP) return kept.body
  busy ??= ask().then(body => { const at = Date.now(); kept = { at, good: at, body }; return body }, e => {
    console.warn('The status page did not answer.', (e as Error).message)
    const at = Date.now(), fresh = kept && at - kept.good < STALE; kept = { at, good: kept?.good ?? 0, body: fresh ? kept!.body : SILENT }; return kept.body
  }).finally(() => { busy = null })
  return busy
}
