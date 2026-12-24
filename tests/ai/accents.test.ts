import { describe, expect, test } from 'vitest'
import { ACCENT, ACCENTS, accentOf, paints } from '@/lib/accents'

const light = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

describe('the accent colour', () => {
  test.each(Object.entries(ACCENTS))('%s can be read and seen, by day and at night', (_, a) => {
    expect(contrast(a.text, a.strong)).toBeGreaterThanOrEqual(4.5); expect(contrast(a.text, a.button)).toBeGreaterThanOrEqual(3)
    for (const back of ['#ffffff', '#f3f3f5', '#1b1b1d', '#26262a']) expect(contrast(a.ui, back), back).toBeGreaterThanOrEqual(3)
    for (const [tone, text] of a.hands) expect(contrast(tone, text)).toBeGreaterThanOrEqual(4.5)
  })
  test('an unknown name gives the usual one', () => { for (const x of [null, undefined, '', 'pink', 'constructor', 3]) expect(accentOf(x)).toBe(ACCENTS[ACCENT]) })
  test('the page gets them all', () => { expect(Object.keys(paints(accentOf(null)))).toEqual(['--accent', '--accent-strong', '--accent-button', '--accent-text']) })
})
