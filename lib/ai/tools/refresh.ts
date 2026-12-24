import { execFile } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { brotliCompressSync, brotliDecompressSync, constants, gunzipSync } from 'node:zlib'

const run = promisify(execFile), here = import.meta.dirname, OWNER = 'SilkePilon', RESEND = 'resend/n8n-nodes-resend'
const MAX_FILE = 120_000, MAX_INDEX = 8_000_000

const SKIP_REPO = new Set(['portfolio', 'SilkePilon', 'docs', 'ext-to-torznab', 'OpenHike'])
const TEXT = /\.(rs|ts|tsx|js|jsx|mjs|py|kt|kts|md|mdx|toml|ya?ml|json|css|html|sh|sql|graphql|wgsl|glsl|vert|frag|swift|java|c|h|cpp|service|nix|tf)$|(^|\/)(Dockerfile|Makefile|justfile)$/i
const NOISE = [
  /(^|\/)(node_modules|dist|build|target|vendor|\.next|coverage|fixtures?|__fixtures__|__snapshots__|locales?|i18n|\.git)\//i,
  /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock|bun\.lock|uv\.lock|[^/]*\.min\.(js|css)|[^/]*\.gen\.\w+|[^/]*_snapshot\.json|CHANGELOG\.md)$/i,
  /(^|\/)\.(claude|agents|cursor|codex)\/|(^|\/)\.github\/skills\/|(^|\/)docs\/superpowers\/|(^|\/)(AGENTS|CLAUDE|GEMINI|CONTRIBUTING)\.md$|(^|\/)components\/ui\//i,
]
const SCHOOL = /^windesheim-(mcp|wearos)$/, TESTS = /(^|\/)(tests?|src\/test)\//i
const PRIVATE = /(^|\/)(\.env[^/]*|[^/]*(secret|credential|password|token|\.pem|\.key|kubeconfig|id_rsa|inventory)[^/]*)$/i
const SECRET = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAKIA[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_\w{30,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /\bre_[A-Za-z0-9]{16,}/, /\bxox[abprs]-[\w-]{10,}/,
  /\bAIza[\w-]{35}/, /\bey[JK][\w-]{20,}\.[\w-]{20,}\.[\w-]{10,}/, /\bAGE-SECRET-KEY-1\w+/, /(postgres|mysql|mongodb(\+srv)?|redis):\/\/[^\s:'"]+:[^\s@'"$<{]{4,}@/,
  /(password|passwd|secret|api[_-]?key|access[_-]?token|private[_-]?key)["']?\s*[:=]\s*["'][^"'\s${}<>]{12,}["']/i,
]
const PERSONAL = [/[\w.+-]+@(?!example|users\.noreply)[\w-]+\.[a-z]{2,}/gi, /(?<![\w.])(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}(?:\.\d{1,3})?(?![\w.])/g, /(?<!\w)\+31[\s-]?\d[\d\s-]{7,}\d/g]
const clean = (s: string) => PERSONAL.reduce((t, r) => t.replace(r, '[left out]'), s)

type Commit = [sha: string, day: string, title: string]
type Repo = { name: string; about: string; language: string; pushed: string; at: string; files: Record<string, string>; log: Commit[] }
type Corpus = { made: string; owner: string; repos: Repo[]; resend: Commit[] }

export const keep = (repo: string, file: string, text: string) =>
  TEXT.test(file) && !NOISE.some(r => r.test(file)) && !(SCHOOL.test(repo) && TESTS.test(file)) && !(PRIVATE.test(file) && !/\.(rs|ts|tsx|js|py|kt)$/.test(file))
  && text.length <= (/\.(json|html|css)$/.test(file) ? 40_000 : MAX_FILE) && !text.includes('\u0000') && !SECRET.some(r => r.test(text))

export function pack(c: Corpus) {
  let at = 0
  const body: string[] = []
  const repos = c.repos.filter(r => !SKIP_REPO.has(r.name)).map(r => ({
    name: r.name, about: r.about, language: r.language, pushed: r.pushed, at: r.at, log: r.log,
    files: Object.entries(r.files).filter(([p, s]) => keep(r.name, p, s)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, s]) => { const text = s.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, ''); body.push(text); at += text.length; return [p, at - text.length, at] as const }),
  }))
  const raw = Buffer.from(JSON.stringify({ made: c.made, owner: c.owner, repos, resend: c.resend }) + '\n' + body.join(''))
  return { repos, raw: raw.length, file: brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }) }
}

function earlier(file: string) {
  const known = new Map<string, Record<string, string>>()
  if (!existsSync(file)) return known
  const text = brotliDecompressSync(readFileSync(file)).toString('utf8'), cut = text.indexOf('\n') + 1
  for (const r of JSON.parse(text.slice(0, cut)).repos) known.set(`${r.name} ${r.at}`, Object.fromEntries(r.files.map(([p, a, b]: [string, number, number]) => [p, text.slice(cut + a, cut + b)])))
  return known
}
const gh = async (url: string) => JSON.parse((await run('gh', ['api', url], { maxBuffer: 2 ** 28 })).stdout)
function untar(buf: Buffer) {
  const out: [string, Buffer][] = []
  let long: string | null = null
  for (let o = 0; o + 512 <= buf.length;) {
    const str = (a: number, n: number) => buf.subarray(o + a, o + a + n).toString('utf8').replace(/\0.*$/s, '')
    const name = str(0, 100)
    if (!name) break
    const size = parseInt(str(124, 12).trim() || '0', 8), type = str(156, 1) || '0', prefix = str(345, 155), body = buf.subarray(o + 512, o + 512 + size)
    if (type === 'x') long = body.toString('utf8').match(/\d+ path=(.*)\n/)?.[1] ?? null
    else { if (type === '0') out.push([(long || (prefix ? prefix + '/' : '') + name).replace(/^[^/]+\//, ''), body]); long = null }
    o += 512 + Math.ceil(size / 512) * 512
  }
  return out
}
type Listed = { name: string; description: string | null; language: string | null; pushed_at: string; fork: boolean; private: boolean; visibility: string }
async function fetchRepo(r: Listed, known: Map<string, Record<string, string>>): Promise<Repo> {
  const url = `repos/${OWNER}/${r.name}`, commits: { sha: string; commit: { author: { date: string }; message: string } }[] = await gh(`${url}/commits?per_page=100`)
  const at = commits[0].sha, log = commits.map((c): Commit => [c.sha.slice(0, 7), c.commit.author.date.slice(0, 10), clean(c.commit.message.split('\n')[0]).slice(0, 140)])
  const about = { name: r.name, about: r.description ?? '', language: r.language ?? '', pushed: r.pushed_at.slice(0, 10), at, log }, same = known.get(`${r.name} ${at}`)
  if (same) return { ...about, files: same }
  const tar = gunzipSync((await run('gh', ['api', `${url}/tarball/${at}`], { maxBuffer: 2 ** 30, encoding: 'buffer' })).stdout as unknown as Buffer)
  const files: Record<string, string> = {}
  for (const [p, body] of untar(tar)) if (TEXT.test(p) && body.length <= MAX_FILE) { const text = body.toString('utf8'); if (keep(r.name, p, text)) files[p] = clean(text) }
  return { ...about, files }
}
async function fetchAll(known: Map<string, Record<string, string>>): Promise<Corpus> {
  const list: Listed[] = (await gh(`users/${OWNER}/repos?type=owner&per_page=100`)).filter((r: Listed) => !r.fork && !r.private && r.visibility === 'public' && !SKIP_REPO.has(r.name))
  const prs: { number: number; closed_at: string; title: string }[] = [], q = encodeURIComponent(`repo:${RESEND} is:pr is:merged author:${OWNER}`)
  for (let p = 1; p < 6; p++) { const r = await gh(`search/issues?q=${q}&per_page=100&page=${p}`); prs.push(...r.items); if (prs.length >= r.total_count) break }
  const repos: Repo[] = []
  const one = (r: Listed) => fetchRepo(r, known).catch((e: { stderr?: string }) => { const code = String(e.stderr).match(/HTTP (451|409)/)?.[1]; if (!code) throw e; console.log(`left out ${r.name}: GitHub says ${code}`); return null })
  for (let i = 0; i < list.length; i += 8) repos.push(...(await Promise.all(list.slice(i, i + 8).map(one))).filter(r => r !== null))
  return { made: new Date().toISOString().slice(0, 10), owner: OWNER, repos: repos.sort((a, b) => b.pushed.localeCompare(a.pushed)), resend: prs.map(x => ['#' + x.number, x.closed_at.slice(0, 10), clean(x.title)]) }
}

if (process.argv[1] === import.meta.filename) {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null }
  const from = arg('--from'), to = path.resolve(arg('--to') ?? path.join(here, '../data/work.idx'))
  let corpus: Corpus
  if (from) { const c = JSON.parse(readFileSync(from, 'utf8')); corpus = { ...c, repos: c.repos.map((r: Repo & { branch: string }) => ({ ...r, at: r.at ?? r.log[0]?.[0] ?? r.branch })) } } else corpus = await fetchAll(process.argv.includes('--all') ? new Map() : earlier(path.join(here, '../data/work.idx')))
  const { repos, raw, file } = pack(corpus)
  if (file.length > MAX_INDEX) throw new Error(`The index is ${(file.length / 1e6).toFixed(1)} MB, more than ${MAX_INDEX / 1e6} MB. Leave more out.`)
  if (repos.length < 5 || !corpus.resend.length) throw new Error('This does not look complete. Nothing was written.')
  mkdirSync(path.dirname(to), { recursive: true })
  writeFileSync(to, file)
  for (const r of repos) console.log(r.name.padEnd(30), String(r.files.length).padStart(4), 'files', String(Math.round(r.files.reduce((n, f) => n + f[2] - f[1], 0) / 1024)).padStart(5), 'KB')
  console.log(`${corpus.resend.length} pull requests at Resend\n${(raw / 1e6).toFixed(1)} MB of text, ${(file.length / 1e6).toFixed(2)} MB on disk: ${to}`)
}
