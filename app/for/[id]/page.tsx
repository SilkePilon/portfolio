import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { readPage } from '@/lib/ai/pages'
import { project, urlOf } from '@/lib/ai/projects'
import { store } from '@/lib/ai/store'
import type { CV, FitTable } from '@/lib/ai/types'
import s from './page.module.css'

type Props = { params: Promise<{ id: string }> }
const find = cache((id: string) => readPage(store(), id, Date.now()).catch(() => null))
const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date(iso))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).id)
  return { title: p ? `${p.title}, Silke Pilon` : 'Page not found, Silke Pilon', robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

export default async function Page({ params }: Props) {
  const p = await find((await params).id)
  if (!p) notFound()
  return <main className={s.page}>
    <header className={s.top}>
      <h1>{p.title}</h1>
      {p.text && <p className={s.lead}>{p.text}</p>}
      <p className={s.links}><a href="/">silkepilon.dev</a><a href="mailto:devsilkepilon@gmail.com">Email Silke</a></p>
    </header>
    {p.projects.length > 0 && <section>
      <h2>Projects to look at</h2>
      <ul className={s.list}>{p.projects.map(project).map(x => <li key={x.id}><a href={urlOf(x)}>{x.name}</a><p>{x.line}</p></li>)}</ul>
    </section>}
    {p.fit && p.fit.rows.length > 0 && <Fit t={p.fit} />}
    {p.cv && <Cv cv={p.cv} />}
    <footer className={s.foot}>An AI put this page together on {day(p.made)} from Silke’s public work and a short list of facts. It goes away on {day(p.expires)}.</footer>
  </main>
}

const WORD = { yes: 'Yes', partly: 'Partly', no: 'No' }
function Fit({ t }: { t: FitTable }) {
  return <section>
    <h2>{t.role}{t.company ? ` at ${t.company}` : ''}, next to the work</h2>
    <table className={s.fit}>
      <thead><tr><th scope="col">The job asks for</th><th scope="col">Match</th><th scope="col">What shows it</th></tr></thead>
      <tbody>{t.rows.map(r => <tr key={r.need} data-match={r.match}><th scope="row">{r.need}</th><td>{WORD[r.match]}</td><td>{r.note}{r.proof.map(q => (q.url ? <a key={q.label} href={q.url}>{q.label}</a> : <span key={q.label}>{q.label}</span>))}</td></tr>)}</tbody>
    </table>
  </section>
}
function Cv({ cv }: { cv: CV }) {
  return <section className={s.cv}>
    <h2>{cv.name}</h2>
    <p className={s.role}>CV for the role of {cv.role}</p>
    <p>{cv.summary}</p>
    <h3>Work and study</h3>
    <ul className={s.list}>{cv.work.map(w => <li key={w.where}><b>{w.what}, {w.where}</b>{w.when && <span>{w.when}</span>}{w.lines.map(l => <p key={l}>{l}</p>)}</li>)}</ul>
    <h3>Projects</h3>
    <ul className={s.list}>{cv.projects.map(x => <li key={x.id}><a href={x.url}>{x.name}</a>{x.year && <span>{x.year}</span>}<p>{x.line}</p></li>)}</ul>
    <h3>Skills, and where they come from</h3>
    <ul className={s.list}>{cv.skills.map(k => <li key={k.name}><b>{k.name}</b><p>{k.from.join(', ')}</p></li>)}</ul>
    <p className={s.links}><a href={`mailto:${cv.contact.mail}`}>{cv.contact.mail}</a>{[cv.contact.github, cv.contact.linkedin, cv.contact.site].map(u => <a key={u} href={/^https?:/.test(u) ? u : `https://${u}`}>{u.replace(/^https?:\/\//, '')}</a>)}</p>
  </section>
}
