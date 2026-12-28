import 'server-only'
import { IDS, KINDS, LANGUAGES, project, type Kind, type Language, type ProjectId } from './projects'
import type { PoleItem, SiteAction } from './types'

export const POLE = ['blog', 'contact', 'work', 'resend', 'signal', 'status', 'git', 'music', 'ask'] as const satisfies readonly PoleItem[]
export type SiteForm = { light: string; sound: string; open: string; scroll: string; language: string; kind: string; point: string }
const has = <T extends string>(l: readonly T[], v: string): v is T => (l as readonly string[]).includes(v)

export function actionsOf(f: SiteForm): SiteAction[] {
  const out: SiteAction[] = [], language = has<Language>(LANGUAGES, f.language) ? f.language : null, kind = has<Kind>(KINDS, f.kind) ? f.kind : null, scroll = has<ProjectId>(IDS, f.scroll) ? f.scroll : null
  if (f.light === 'day' || f.light === 'night') out.push({ do: 'light', to: f.light })
  if (f.sound === 'on' || f.sound === 'off') out.push({ do: 'sound', on: f.sound === 'on' })
  if (f.open === 'work' || f.open === 'home' || f.open === 'blog') out.push({ do: 'open', page: f.open })
  if (language || kind || f.language === 'all' || f.kind === 'all') out.push({ do: 'filter', language, kind })
  if (scroll) out.push({ do: 'scroll', project: scroll })
  if (has<PoleItem>(POLE, f.point)) out.push({ do: 'point', at: f.point })
  return out
}
const ITEM: Record<PoleItem, string> = { blog: 'the blog board', contact: 'the contact sign', work: 'the work sign', resend: 'the Resend sign', signal: 'the lights', status: 'the light with the status of my sites', git: 'the display with a year of code', music: 'the music display', ask: 'the Ask box' }
export const say = (l: SiteAction[]) => l.map(a => {
  switch (a.do) {
    case 'light': return a.to === 'day' ? 'It is day now.' : 'It is night now.'
    case 'sound': return a.on ? 'Sound is on.' : 'Sound is off.'
    case 'open': return a.page === 'work' ? 'Here is the work.' : a.page === 'blog' ? 'Here is the blog.' : 'Back to the start.'
    case 'filter': return a.language || a.kind ? `Showing the ${[a.language, a.kind].filter(Boolean).join(' ')} projects.` : 'Showing all projects again.'
    case 'scroll': return `Here is ${project(a.project).name}.`
    case 'point': return `That is ${ITEM[a.at]}.`
  }
}).join(' ')
