import 'server-only'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cache } from 'react'
import { marks } from '@/lib/ai/colour'
import { html, newest, parse } from './post'

const FOLDER = join(process.cwd(), 'content/blog')
export const posts = cache(async () => {
  const files = (await readdir(FOLDER)).filter(f => f.endsWith('.md')), all = await Promise.all(files.map(async f => parse(f.slice(0, -3), await readFile(join(FOLDER, f), 'utf8'))))
  return all.filter(p => !p.draft || process.env.NODE_ENV !== 'production').sort(newest)
})
export const coloured = async (code: string, language: string) => {
  const lines = code.replaceAll('\t', '  ').split('\n'), found = await marks(lines.join('\n'), language, 1, lines)
  return found && lines.map((line, i) => { let at = 0; const out: [string, string][] = found[i].map(([long, kind]) => [line.slice(at, (at += long)), kind]); if (at < line.length) out.push([line.slice(at), 'plain']); return out })
}
export const article = (body: string) => html(body, coloured)
