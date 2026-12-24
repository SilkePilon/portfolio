import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { brotliDecompress } from 'node:zlib'
import { LIMITS } from './config'
import { FACTS, RESEND_REPO } from './facts'
import { PROJECTS } from './projects'
import { marks } from './colour'
import type { CodeExcerpt, Proof } from './types'

type Row = [id: string, day: string, title: string]
type File = { repo: Repo; path: string; from: number; to: number }
export type Repo = { name: string; about: string; language: string; pushed: string; at: string; log: Row[]; files: Map<string, File> }
export type Hit = { repo: string; path: string; line: number; text: string; score: number }
type Head = { made: string; owner: string; resend: Row[]; repos: (Omit<Repo, 'files'> & { files: [string, number, number][] })[] }

const CODE = /\.(rs|ts|tsx|js|jsx|mjs|py|kt|kts|sh|sql|wgsl|glsl)$/, TEST = /(^|[/._-])(tests?|spec|mock|e2e|__tests__)([/._-]|$)/i, LIST = /(^|\/)(package\.json|Cargo\.toml|pyproject\.toml|requirements.*\.txt|libs\.versions\.toml)$/
const DEFINES = /^\s*(pub(\([^)]*\))?\s+|export\s+(default\s+)?|async\s+|private\s+|public\s+|abstract\s+|override\s+|suspend\s+)*(fn|function|class|struct|enum|trait|impl|def|interface|type|const|fun|object|mod|let)\b/, IMPORT = /^\s*(use|import|from|mod|require|#include)\b/
const COMMON = new Set('a an and are as at be by can code do does file files for from get has have how in into is it its made make makes many me my of on or project see show silke silkes that the their them they this to use used uses using was what when where which who why with work works you your de het een en van hoe wat werkt voor met'.split(' '))
const LANGUAGE: Record<string, string> = { rs: 'rust', ts: 'typescript', tsx: 'tsx', js: 'javascript', jsx: 'jsx', mjs: 'javascript', py: 'python', kt: 'kotlin', kts: 'kotlin', md: 'markdown', yml: 'yaml', yaml: 'yaml', sh: 'bash', mdx: 'mdx', graphql: 'graphql', glsl: 'glsl', vert: 'glsl', frag: 'glsl', swift: 'swift', java: 'java', c: 'c', h: 'c', cpp: 'cpp', service: 'systemd', nix: 'nix', tf: 'terraform', dockerfile: 'docker', makefile: 'make', justfile: 'just', wgsl: 'wgsl', json: 'json', toml: 'toml', css: 'css', html: 'html', sql: 'sql' }
const tidyPath = (p: unknown) => String(p ?? '').trim().replace(/^\.?\//, '')
const isWord = (c: number) => (c > 47 && c < 58) || (c > 96 && c < 123)
export const wordsOf = (q: string) => [...new Set(q.toLowerCase().split(/[^\p{L}\p{N}.+#_-]+/u).map(w => w.replace(/^[.-]+|[.-]+$/g, '')).filter(w => w.length > 1 && !COMMON.has(w)))].slice(0, 6)

export class Work {
  readonly made: string
  readonly owner: string
  readonly resend: Row[]
  readonly repos: Repo[]
  private low: string
  private files: File[] = []
  private names = new Map<string, Repo>()
  constructor(head: Head, private text: string) {
    this.made = head.made; this.owner = head.owner; this.resend = head.resend
    this.repos = head.repos.map(r => {
      const repo: Repo = { ...r, files: new Map() }
      for (const [p, from, to] of r.files) { const f = { repo, path: p, from, to }; repo.files.set(p, f); this.files.push(f) }
      this.names.set(r.name.toLowerCase(), repo)
      return repo
    })
    for (const p of PROJECTS) { const r = this.names.get(p.repo.split('/')[1].toLowerCase()); if (r) { this.names.set(p.name.toLowerCase(), r); this.names.set(p.id, r) } }
    this.low = text.replaceAll('\u0130', 'i').toLowerCase()
  }
  static unpack(plain: string) { const cut = plain.indexOf('\n'); return new Work(JSON.parse(plain.slice(0, cut)), plain.slice(cut + 1)) }

  repo(name: unknown) { return this.names.get(String(name ?? '').toLowerCase().trim().replace(/^silkepilon\//, '')) ?? null }
  body(f: File) { return this.text.slice(f.from, f.to) }
  lines(f: File) { return this.body(f).split('\n') }
  url(r: Repo, p: string, from?: number, to?: number) { return `https://github.com/${this.owner}/${r.name}/blob/${r.at}/${p.split('/').map(encodeURIComponent).join('/')}${from ? `#L${from}${to && to > from ? `-L${to}` : ''}` : ''}` }
  private fileAt(pos: number) { let a = 0, b = this.files.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.files[m].from <= pos) a = m; else b = m - 1 } return this.files[a] }

  private stands(i: number, long: number) {
    const lower = (k: number) => { const c = this.text.charCodeAt(k); return (c > 96 && c < 123) || (c > 47 && c < 58) }, upper = (k: number) => { const c = this.text.charCodeAt(k); return c > 64 && c < 91 }, word = (k: number) => isWord(this.low.charCodeAt(k)), end = i + long
    if (long < 3) return !(i > 0 && word(i - 1)) && !word(end)
    if (i > 0 && word(i - 1) && !(upper(i) && lower(i - 1))) return false
    if (long === 4 && this.low.startsWith('javascript', i)) return false
    if (long > 4 || !word(end) || (upper(end) && lower(end - 1))) return true
    return this.low[end] === 's' && !word(end + 1)
  }

  search(query: string, only?: Repo | null, max = 12): Hit[] {
    const words = wordsOf(query)
    if (!words.length) return []
    const found = new Map<File, { at: number[]; words: Set<string> }>()
    const [first, last] = only ? [Math.min(...[...only.files.values()].map(f => f.from)), Math.max(...[...only.files.values()].map(f => f.to))] : [0, this.low.length]
    for (const w of words) for (let i = this.low.indexOf(w, first), n = 0; i >= 0 && i < last && n < 6000; i = this.low.indexOf(w, i + w.length), n++) {
      if (!this.stands(i, w.length)) continue
      const f = this.fileAt(i); let e = found.get(f)
      if (!e) found.set(f, e = { at: [], words: new Set() })
      if (e.at.length < 60) e.at.push(i)
      e.words.add(w)
    }
    const all = only ? only.files.size : this.files.length, spread = new Map(words.map(w => [w, [...found.values()].filter(e => e.words.has(w)).length])), weight = (w: string) => Math.max(5, Math.min(22, 4 + 3 * Math.log2(all / (spread.get(w) || 1))))
    const scored = [...found].map(([f, e]) => {
      const p = f.path.toLowerCase(), named = words.filter(w => p.includes(w)).length, known = PROJECTS.some(x => x.repo.endsWith('/' + f.repo.name))
      return { f, e, score: [...e.words].reduce((n, w) => n + weight(w), 0) + named * 6 + Math.min(e.at.length, 10) * 0.6 + (CODE.test(p) ? 3 : /readme/.test(p) ? 1 : 0) + (LIST.test(p) && words.length < 3 ? 7 : 0) - (TEST.test(p) ? 5 : 0) - (/\.(css|html|json)$/.test(p) && !LIST.test(p) ? 4 : 0) + (known ? 2 : 0) }
    }).sort((a, b) => b.score - a.score || a.f.from - b.f.from).slice(0, max)
    return scored.map(({ f, e, score }) => {
      let best = { rank: -1, start: 0, text: '' }
      for (const at of e.at) {
        const a = Math.max(f.from, this.text.lastIndexOf('\n', at - 1) + 1), z = this.text.indexOf('\n', at), t = this.text.slice(a, Math.min(f.to, z < 0 ? f.to : z)), l = t.toLowerCase()
        const alone = words.length === 1 && new RegExp(`(^|[\\s"'\`(:])${words[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[\\s"'\`),:;])`).test(l)
        const rank = words.filter(w => l.includes(w)).length * 4 + (alone ? 3 : 0) + (DEFINES.test(t) ? 2 : 0) - (IMPORT.test(t) ? 1.5 : 0) - (/^\s*(\/\/|#|\*)/.test(t) ? 0.5 : 0)
        if (rank > best.rank) best = { rank, start: a, text: t }
      }
      let line = 1
      for (let i = this.text.indexOf('\n', f.from); i >= 0 && i < best.start; i = this.text.indexOf('\n', i + 1)) line++
      return { repo: f.repo.name, path: f.path, line, text: best.text.trim().slice(0, 150), score }
    })
  }

  overview() {
    return this.repos.map(r => {
      const dirs = new Map<string, number>()
      for (const p of r.files.keys()) { const d = p.includes('/') ? p.split('/').slice(0, 2).join('/') : ''; if (d) dirs.set(d, (dirs.get(d) ?? 0) + 1) }
      const known = PROJECTS.find(p => p.repo.endsWith('/' + r.name)), top = [...dirs].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d]) => d).join(', ')
      return `${r.name} | ${known ? known.name : 'not on the fact sheet, only its code'} | ${r.language}, last change ${r.pushed} | ${top}`
    }).join('\n')
  }
}

const inflate = promisify(brotliDecompress)
let loaded: Promise<Work> | null = null
export const loadWork = (file = path.join(process.cwd(), 'lib/ai/data/work.idx')) =>
  loaded ??= readFile(/* turbopackIgnore: true */ file).then(b => inflate(b)).then(b => Work.unpack(b.toString('utf8'))).catch(e => { loaded = null; throw e })

export class Reader {
  seen = ''
  private left: number
  private shown = new Map<string, [number, number][]>()
  constructor(readonly work: Work, private tell: (label: string) => void = () => {}, reading = LIMITS.reading) { this.left = reading }
  get full() { return this.left <= 0 }
  private mark(repo: string, p: string, a: number, b: number) { const k = `${repo}\n${p}`; this.shown.set(k, [...(this.shown.get(k) ?? []), [a, b]]) }
  private show(s: string) {
    if (this.full) return 'Reading limit reached. Answer now with what you have.'
    const t = s.length > this.left ? s.slice(0, this.left) + '\n(cut: reading limit)' : s
    this.left -= t.length; this.seen += t + '\n'
    return t
  }
  private hits(list: Hit[]) { for (const h of list) this.mark(h.repo, h.path, Math.max(1, h.line - 3), h.line + 3); return list.map(h => `${h.repo}/${h.path}:${h.line}: ${h.text}`).join('\n') }

  search(query: string, repo?: string | null) {
    const only = repo ? this.work.repo(repo) : null
    if (repo && !only) return `There is no repository called ${line(repo)}.`
    this.tell(`Searching for ${line(query)}${only ? ` in ${this.title(only)}` : ''}`)
    return this.show(this.hits(this.work.search(query, only)) || 'Nothing found. Try other words.')
  }
  evidence(needs: string[]) {
    return this.show(needs.map(n => {
      const seen = new Set<string>(), list = this.work.search(n, null, 20).filter(h => !seen.has(h.repo) && seen.add(h.repo)).slice(0, 3)
      return `${line(n)}:\n${this.hits(list) || 'nothing found'}`
    }).join('\n'))
  }
  tree(r: Repo, max = 5000) {
    const dirs = new Map<string, string[]>()
    for (const p of r.files.keys()) { if (!CODE.test(p) && !/readme/i.test(p)) continue; const i = p.lastIndexOf('/'), d = i < 0 ? '.' : p.slice(0, i); dirs.set(d, [...(dirs.get(d) ?? []), p.slice(i + 1)]) }
    return this.show([...dirs].map(([d, l]) => `${d}: ${l.join(' ')}`).join('\n').slice(0, max))
  }
  files(repo: string, folder = '') {
    const r = this.work.repo(repo)
    if (!r) return `There is no repository called ${line(repo)}.`
    const l = [...r.files.keys()].filter(p => p.startsWith(tidyPath(folder)))
    this.tell(`Looking through ${this.title(r)}`)
    return this.show(l.slice(0, 100).join('\n') + (l.length > 100 ? `\n(${l.length - 100} more, name a folder)` : '') || 'No files there.')
  }
  open(repo: string, file: string, from = 1, count = 80) {
    const r = this.work.repo(repo), p = tidyPath(file), f = r?.files.get(p)
    if (!r) return `There is no repository called ${line(repo)}.`
    if (!f) return `There is no file ${line(p)} in ${r.name}. Search first.`
    if (this.full) return this.show('')
    const L = this.work.lines(f), a = Math.max(1, Math.min(L.length, Math.floor(from) || 1)), b = Math.min(L.length, a + count - 1)
    this.tell(`Reading ${p.split('/').pop()} in ${this.title(r)}`)
    const text = this.show(`${r.name}/${p}, lines ${a} to ${b} of ${L.length}\n${L.slice(a - 1, b).map((t, i) => `${a + i}: ${t.slice(0, 200)}`).join('\n')}`)
    const last = Number(text.match(/\n(\d+): [^\n]*(?:\n\(cut[^\n]*)?$/)?.[1] ?? b)
    this.mark(r.name, p, a, Math.min(b, last))
    return text
  }
  history(repo: string | null, since: string | null, until: string | null, word: string | null) {
    const isResend = /resend|n8n/i.test(repo ?? ''), r = !isResend && repo ? this.work.repo(repo) : null
    if (repo && !isResend && !r) return `There is no repository called ${line(repo)}.`
    this.tell(isResend ? 'Reading the pull requests at Resend' : `Reading the history of ${r ? this.title(r) : 'all projects'}`)
    const all = isResend ? this.work.resend.map(x => ['resend', ...x] as const) : (r ? [r] : this.work.repos).flatMap(q => q.log.map(x => [q.name, ...x] as const))
    const list = all.filter(([, , d, t]) => (!since || d >= since) && (!until || d <= until) && (!word || t.toLowerCase().includes(word.toLowerCase()))).sort((a, b) => b[2].localeCompare(a[2])).slice(0, 40)
    for (const [n, id] of list) this.mark(n, id, 0, 0)
    return this.show(list.map(([n, id, d, t]) => `${n === 'resend' ? `pr:${id.slice(1)}` : `commit:${n}@${id}`} ${d} ${t}`).join('\n') || 'Nothing in that period.')
  }
  private title(r: Repo) { return PROJECTS.find(p => p.repo.endsWith('/' + r.name))?.name ?? r.name }

  proof(ref: unknown): Proof | null {
    const s = String(ref ?? '').trim(), fact = s.match(/^fact:(\w+)$/)?.[1], pr = s.match(/^pr:#?(\d+)$/)?.[1], commit = s.match(/^commit:([\w.-]+)@([0-9a-f]{7,40})$/)
    if (fact) return Object.hasOwn(FACTS, fact) ? { label: 'Fact sheet', url: null } : null
    if (pr) return this.shown.has(`resend\n#${pr}`) ? { label: `Resend pull request ${pr}`, url: `${RESEND_REPO}/pull/${pr}` } : null
    if (commit) { const r = this.work.repo(commit[1]), id = commit[2].slice(0, 7); return r && this.shown.has(`${r.name}\n${id}`) ? { label: `${this.title(r)}, commit ${id}`, url: `https://github.com/${this.work.owner}/${r.name}/commit/${id}` } : null }
    const at = this.place(s)
    if (!at) return null
    const { r, p, line: n } = at, read = this.shown.get(`${r.name}\n${p}`)
    if (!read) return null
    const ok = n > 0 && read.some(([a, b]) => n >= a && n <= b) && n <= this.work.lines(r.files.get(p)!).length
    return { label: `${this.title(r)}, ${p.split('/').pop()}${ok ? `, line ${n}` : ''}`, url: this.work.url(r, p, ok ? n : undefined) }
  }
  private place(s: string) {
    const m = s.replace(/^SilkePilon\//i, '').match(/^([^/]+)\/(.+?)(?::(\d+)(?:-\d+)?)?$/), r = m && this.work.repo(m[1])
    return r && r.files.has(m[2]) ? { r, p: m[2], line: Number(m[3] ?? 0) } : null
  }
  excerpt(c: { file: string; from: number; to: number; why: string }, max = 24): Omit<CodeExcerpt, 'why' | 'marks'> | null {
    const at = this.place(String(c.file ?? '').replace(/:\d+(-\d+)?$/, ''))
    if (!at || !this.shown.has(`${at.r.name}\n${at.p}`)) return null
    const { r, p } = at, L = this.work.lines(r.files.get(p)!), a = Math.max(1, Math.min(L.length, Math.floor(c.from) || 1)), b = Math.max(a, Math.min(L.length, Math.floor(c.to) || a, a + max - 1))
    const part = L.slice(a - 1, b).map(t => t.replaceAll('\t', '  ').slice(0, 200)), pad = Math.min(...part.filter(t => t.trim()).map(t => t.search(/\S/)))
    if (!Number.isFinite(pad)) return null
    return { repo: r.name, path: p, language: LANGUAGE[p.split(/[./]/).pop()!.toLowerCase()] ?? 'text', from: a, to: b, lines: part.map(t => t.slice(pad)), url: this.work.url(r, p, a, b) }
  }
  colours(e: Omit<CodeExcerpt, 'why' | 'marks'>) { return marks(this.work.body(this.work.repo(e.repo)!.files.get(e.path)!), e.language, e.from, e.lines) }
}
const line = (s: unknown) => String(s ?? '').replace(/[^\p{L}\p{N} .,_+#/'-]/gu, '').trim().slice(0, 60)
