import 'server-only'
import { resend } from '../facts'
import { fitForCv, line, plain, sentences, theirs } from './clean'
import { CONTACT, SKILLS, SKILL_IDS, type SkillId } from './facts'
import { IDS, project, urlOf, type ProjectId } from './projects'
import type { CV, EmailDraft } from './types'

const SUMMARY = 'Software developer in the Netherlands. Contractor at Resend, where they maintain the official n8n node, and maker of open source tools in Rust and TypeScript.'
const WORK: CV['work'] = [
  { what: 'Contractor', where: 'Resend', when: `First pull request ${resend.first}`, lines: ['Maintains Resend’s official n8n node.', `${resend.prs} merged pull requests and ${resend.commits} commits, the most of any contributor.`, `About ${resend.downloads} npm downloads a month.`] },
  { what: 'Freelance developer', where: 'Websites and web apps for clients', when: null, lines: ['Usance Interieurs, interior design.', 'Groepshike, a scouting hike at HIT Harderwijk.'] },
  { what: 'Student', where: 'Windesheim, university of applied sciences', when: null, lines: [] },
]
export const known = <T extends string>(ids: unknown, all: readonly T[], max: number): T[] => [...new Set(Array.isArray(ids) ? ids : [])].filter((x): x is T => all.includes(x as T)).slice(0, max)

export type CvPick = { role: string; summary: string; projects: string[]; skills: string[] }
export function makeCv(p: CvPick): CV {
  const good = sentences(theirs(plain(p.summary, 420))).filter(fitForCv).slice(0, 3), ids = known<ProjectId>(p.projects, IDS, 5), skills = known<SkillId>(p.skills, SKILL_IDS, 10)
  const projects = ids.length ? ids : (['n8n', 'opengaussian', 'rackscreen', 'mcp'] satisfies ProjectId[])
  return {
    name: 'Silke Pilon', role: line(p.role, 60) || 'Software developer', summary: good.length ? good.join(' ') : SUMMARY, work: WORK,
    projects: projects.map(id => { const x = project(id); return { id, name: x.name, year: x.year, language: x.language, line: x.line, url: urlOf(x) } }),
    skills: (skills.length ? skills : SKILL_IDS.slice(0, 8)).map(id => ({ name: SKILLS[id].name, from: [...SKILLS[id].from] })), contact: CONTACT,
  }
}

export function makeEmail(e: { subject: string; body: string }): EmailDraft {
  const subject = line(e.subject, 90) || 'A question about your work', body = plain(e.body, 1200) || 'Hi Silke,\n\nI saw your site and would like to talk about a role with you.'
  return { to: CONTACT.mail, subject, body, href: `mailto:${CONTACT.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` }
}
