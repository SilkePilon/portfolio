import { describe, expect, test } from 'vitest'
import { marks } from '@/lib/ai/colour'
import type { CodeMark } from '@/lib/ai/types'
import { loadWork, Reader } from '@/lib/ai/work'

const read = (line: string, m: CodeMark[]) => { let at = 0; return m.map(([n, kind]) => [line.slice(at, at += n).trim(), kind]) }

describe('colours for code', () => {
  test('words, names, numbers, strings and types of Rust', async () => {
    const line = 'let ring = Ring::new("dial", 12); // one ring', [m] = (await marks(line, 'rust', 1, [line]))!, got = read(line, m)
    for (const x of [['let', 'keyword'], ['Ring', 'type'], ['new', 'function'], ['"dial"', 'string'], ['12', 'number'], ['// one ring', 'comment']]) expect(got).toContainEqual(x)
    expect(m.reduce((s, [n]) => s + n, 0)).toBe(line.length)
  })
  test('a comment that began above the shown lines is still a comment', async () => {
    const file = 'const a = 1\n/* it starts here\n   const b = 2\n   and ends */\nconst c = 3', got = (await marks(file, 'typescript', 3, ['   const b = 2', '   and ends */', 'const c = 3']))!
    expect(got[0]).toEqual([[14, 'comment']]); expect(got[1]).toEqual([[14, 'comment']]); expect(got[2][0][1]).toBe('keyword')
  })
  test('indentation that was taken off, tabs and cut lines keep the pieces in place', async () => {
    const file = `fn a() {\n\t\tlet x = "${'y'.repeat(300)}";\n}`, whole = file.split('\n')[1].replaceAll('\t', '  '), shown = whole.slice(0, 200).slice(4), [m] = (await marks(file, 'rust', 2, [shown]))!
    expect(read(shown, m)[0]).toEqual(['let', 'keyword']); expect(m.at(-1)![1]).toBe('string'); expect(m.reduce((s, [n]) => s + n, 0)).toBe(shown.length)
  })
  test('an unknown language stays plain', async () => { expect(await marks('a b', 'text', 1, ['a b'])).toBeNull(); expect(await marks('a b', 'constructor', 1, ['a b'])).toBeNull() })
  test('every kind of file in the index has colours, and the pieces fit the lines', async () => {
    const w = await loadWork(), kinds = new Map<string, [string, string]>()
    for (const r of w.repos) for (const p of r.files.keys()) { const k = p.split(/[./]/).pop()!.toLowerCase(); if (!kinds.has(k)) kinds.set(k, [r.name, p]) }
    expect(kinds.size).toBeGreaterThan(15)
    for (const [k, [repo, p]] of kinds) {
      const r = new Reader(w); r.open(repo, p, 1)
      const e = r.excerpt({ file: `${repo}/${p}`, from: 1, to: 24, why: '' })!, got = await r.colours(e)
      expect(got, `${k}: ${repo}/${p}`).not.toBeNull(); expect(got).toHaveLength(e.lines.length)
      got!.forEach((m, i) => expect(m.reduce((s, [n]) => s + n, 0), `${p}:${i + 1}`).toBe(e.lines[i].length))
    }
  }, 20_000)
})
