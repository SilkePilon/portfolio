import { Marked, type Tokens } from 'marked'

export type Post = { slug: string; title: string; summary: string; date: string; board: string; draft: boolean; body: string }
type Coloured = (code: string, language: string) => Promise<[text: string, kind: string][][] | null>

const FIELDS = ['title', 'summary', 'date', 'board', 'draft'], NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/
export function parse(slug: string, file: string): Post {
  const wrong = (what: string) => new Error(`content/blog/${slug}.md: ${what}`), m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(file.replace(/^\uFEFF/, ''))
  if (!NAME.test(slug)) throw wrong('the file name may only have small letters, numbers and dashes')
  if (!m) throw wrong('it has to start with a block between two lines of ---')
  const f: Record<string, string> = {}
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue
    const [, key, value] = /^(\w+):\s*(.*?)\s*$/.exec(line) ?? []
    if (!key || !FIELDS.includes(key)) throw wrong(`"${line}" is not one of ${FIELDS.join(', ')}`)
    f[key] = value.replace(/^(["'])(.*)\1$/, '$2')
  }
  for (const k of ['title', 'summary', 'date']) if (!f[k]) throw wrong(`${k} is missing`)
  const day = new Date(f.date + 'T00:00:00Z'); if (!/^\d{4}-\d\d-\d\d$/.test(f.date) || Number.isNaN(+day) || day.toISOString().slice(0, 10) !== f.date) throw wrong(`date has to be a day such as 2026-12-26, not "${f.date}"`)
  return { slug, title: f.title, summary: f.summary, date: f.date, board: f.board || f.title, draft: f.draft === 'true', body: m[2].trim() }
}
export const newest = (a: Post, b: Post) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
export const day = (date: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'))
export const boardLines = (posts: Post[]) => posts.length > 1 ? posts.slice(0, 5).map(p => p.board) : posts.length ? [posts[0].board, day(posts[0].date)] : ['First post soon']

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escape = (s: string) => s.replace(/[&<>"']/g, c => ENTITIES[c])
const SHORT: Record<string, string> = { ts: 'typescript', js: 'javascript', sh: 'bash', shell: 'bash', yml: 'yaml', rs: 'rust', py: 'python', kt: 'kotlin', md: 'markdown', dockerfile: 'docker' }

export async function html(body: string, coloured: Coloured = async () => null) {
  const made = new Map<Tokens.Code, string>()
  const m = new Marked({
    gfm: true, async: true,
    async walkTokens(token) {
      if (token.type !== 'code') return
      const t = token as Tokens.Code, name = (t.lang ?? '').split(/\s/)[0].toLowerCase(), lines = await coloured(t.text, SHORT[name] ?? name)
      made.set(t, lines ? lines.map(l => l.map(([text, kind]) => (kind === 'plain' ? escape(text) : `<span data-k="${kind}">${escape(text)}</span>`)).join('')).join('\n') : escape(t.text))
    },
    renderer: {
      code(t) { return `<pre tabindex="0"><code>${made.get(t)}</code></pre>\n` },
      link({ href, title, tokens }) { return `<a href="${escape(href)}"${title ? ` title="${escape(title)}"` : ''}${/^https?:/.test(href) ? ' target="_blank" rel="noreferrer"' : ''}>${this.parser.parseInline(tokens)}</a>` },
      image({ href, title, text }) { return `<img src="${escape(href)}" alt="${escape(text)}"${title ? ` title="${escape(title)}"` : ''} loading="lazy" decoding="async">` },
    },
  })
  return m.parse(body)
}

export function feed(site: string, posts: { post: Post; html: string }[]) {
  const at = (path: string) => new URL(path, site).href, when = (date: string) => new Date(date + 'T08:00:00Z').toUTCString(), whole = (h: string) => h.replace(/ (href|src)="\/(?!\/)/g, ` $1="${at('/')}`).replaceAll(']]>', ']]]]><![CDATA[>')
  const items = posts.map(({ post: p, html: h }) => `    <item>
      <title>${escape(p.title)}</title>
      <link>${at('/blog/' + p.slug)}</link>
      <guid isPermaLink="true">${at('/blog/' + p.slug)}</guid>
      <pubDate>${when(p.date)}</pubDate>
      <description>${escape(p.summary)}</description>
      <content:encoded><![CDATA[${whole(h)}]]></content:encoded>
    </item>`)
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Silke Pilon</title>
    <link>${at('/blog')}</link>
    <description>What I learn while building things.</description>
    <language>en</language>
    <atom:link href="${at('/rss.xml')}" rel="self" type="application/rss+xml"/>${posts.length ? `\n    <lastBuildDate>${when(posts[0].post.date)}</lastBuildDate>` : ''}
${items.join('\n')}
  </channel>
</rss>
`
}
