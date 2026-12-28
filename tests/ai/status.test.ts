import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dots, health, type Look } from '../../engine/pole/dots'
import { pageOf, statusOf, type Bars, type Events, type Page } from '../../lib/status'

const day = (up = 1, down = 0) => ({ countOfUp: up, countOfDown: down, countOfDegraded: 0, countOfMaintenance: 0 })
const page: Page = { tags: ['docs', 'tools'], members: { tools: ['git', 'n8n'] } }
const NAMES: Record<string, string> = { docs: 'Docs', tools: 'Homelab tools', git: 'Forgejo', n8n: 'n8n' }
const bars = (now: Record<string, string> = {}): Bars => ({ data: Object.fromEntries(Object.entries(NAMES).map(([t, name]) => [t, { name, currentStatus: now[t] ?? 'UP', uptime: '99.5', uptimeData: [day(0), day(), day(5, 1)] }])) })
const none: Events = { notifications: [] }
const event = (eventStatus: string, o = {}): Events => ({ notifications: [{ eventURL: '/incidents/4', eventTitle: 'Power is out', eventDate: '2026-12-28T10:00:00.000Z', eventType: 'incident', eventStatus, ...o }] })
const payload = JSON.stringify({ type: 'data', nodes: [null, { type: 'data', data: [{ siteName: 1 }, 'Status'] }, { type: 'data', data: [{ monitorTags: 1, monitorGroupMembersByTag: 4 }, [2, 3], 'docs', 'tools', { tools: 5 }, [6, 7], 'git', 'n8n'] }] })

describe('the status of my sites', () => {
  it('finds the sites in the page data', () => { expect(pageOf(payload + '\n')).toEqual(page); expect(() => pageOf('{"type":"data","nodes":[null]}')).toThrow() })
  it('is up when everything is up', () => {
    const s = statusOf(page, bars(), none)
    expect([s.health, s.title, s.trouble]).toEqual(['up', 'Everything is up', []])
    expect(s.sites[0]).toEqual({ tag: 'docs', name: 'Docs', health: 'up', uptime: 99.5, days: ['unknown', 'up', 'down'], off: [] })
  })
  it('names what is down, also inside a group', () => {
    const s = statusOf(page, bars({ tools: 'DEGRADED', n8n: 'DOWN' }), none)
    expect([s.health, s.title, s.sites[1].off]).toEqual(['down', 'n8n is down', ['n8n']])
    expect(statusOf(page, bars({ docs: 'DOWN', n8n: 'DOWN' }), none).title).toBe('Docs and n8n are down')
    expect(statusOf(page, bars({ docs: 'DOWN', n8n: 'DEGRADED' }), none).title).toBe('Problems with Docs and n8n')
    expect(statusOf(page, bars({ docs: 'MAINTENANCE' }), none)).toMatchObject({ health: 'maintenance', title: 'Maintenance on Docs' })
  })
  it('shows an incident while the checks still pass, and not after it', () => {
    expect(statusOf(page, bars(), event('INVESTIGATING'))).toMatchObject({ health: 'degraded', title: 'Power is out', notices: [{ phase: 'now', url: 'https://status.silkepilon.dev/incidents/4' }] })
    expect(statusOf(page, bars(), event('RESOLVED'))).toMatchObject({ health: 'up', notices: [{ phase: 'past' }] })
    expect(statusOf(page, bars(), event('SCHEDULED', { eventURL: '/maintenances/2', eventType: 'maintenance' }))).toMatchObject({ health: 'up', notices: [{ phase: 'soon', kind: 'maintenance' }] })
  })
  it('only links to the status page', () => expect(statusOf(page, bars(), event('IDENTIFIED', { eventURL: 'https://evil.test' })).notices).toEqual([]))
  it('never says all clear for a site without data', () => {
    expect(statusOf(page, { data: {} }, none)).toMatchObject({ health: 'unknown', title: 'No answer from the status page' })
    const part = bars(); delete part.data.docs
    expect(statusOf(page, part, none)).toMatchObject({ health: 'unknown', title: 'No data for docs', sites: [{ tag: 'docs', health: 'unknown', days: [] }, { health: 'up' }] })
    expect(statusOf(page, bars({ docs: 'NO_DATA', n8n: 'DOWN' }), none).title).toBe('n8n is down')
  })
  it('marks a group as soon as a member is down', () => {
    expect(statusOf(page, bars({ n8n: 'DOWN' }), none).sites[1]).toMatchObject({ health: 'degraded', off: ['n8n'] })
    expect(statusOf(page, bars({ n8n: 'MAINTENANCE' }), none)).toMatchObject({ health: 'maintenance', sites: [{}, { health: 'maintenance' }] })
  })
})

describe('asking the status page', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules() })
  it('asks once, keeps the answer through a hiccup and then admits it', async () => {
    vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => {})
    let ok = true
    const ask = vi.fn(async (url: string) => { if (!ok) throw new Error('offline'); return new Response(url.includes('__data') ? payload : JSON.stringify(url.includes('monitor-bars') ? bars() : none)) })
    vi.stubGlobal('fetch', ask)
    const { status } = await import('../../lib/status')
    expect((await Promise.all([status(), status()])).map(s => s.health)).toEqual(['up', 'up']); expect(ask).toHaveBeenCalledTimes(3)
    ok = false
    vi.advanceTimersByTime(60_000); expect((await status()).health).toBe('up')
    vi.advanceTimersByTime(5 * 60_000); expect((await status()).health).toBe('unknown')
    ok = true
    vi.advanceTimersByTime(31_000); expect((await status()).health).toBe('up')
  })
})

describe('the status light', () => {
  const look: Look = { t: 1, dt: 1 / 24, over: false, calm: true }, draw = (s: Parameters<typeof health>[0], o: Partial<Look> = {}) => { const d = new Dots(38, 38); health(s)(d, { ...look, ...o }); return [...d.px].join() }
  it('looks different for every state', () => {
    const all = [null, statusOf(page, bars(), none), ...['DOWN', 'DEGRADED', 'MAINTENANCE'].map(s => statusOf(page, bars({ docs: s }), none)), statusOf(page, { data: {} }, none)]
    expect(new Set(all.map(s => draw(s))).size).toBe(6)
  })
  it('counts the sites when you point at it', () => { const s = statusOf(page, bars(), none); expect(draw(s, { over: true })).not.toBe(draw(s)) })
})
