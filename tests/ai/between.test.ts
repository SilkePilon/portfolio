import { describe, expect, it } from 'vitest'
import { between } from '../../lib/between'

const card = { left: 100, right: 400, top: 300, bottom: 600 }
describe('the way from a sign to its card', () => {
  it('holds along the whole way to any corner of the card', () => {
    for (const to of [[110, 310], [390, 310], [250, 450], [110, 590], [390, 590]]) for (let k = 0; k <= 1; k += 0.05) expect(between([330, 200], [330 + (to[0] - 330) * k, 200 + (to[1] - 200) * k], card)).toBe(true)
  })
  it('ends when the pointer goes elsewhere', () => {
    for (const at of [[330, 170], [380, 200], [280, 200], [430, 400], [80, 400], [250, 620], [0, 0]]) expect(between([330, 200], at as [number, number], card)).toBe(false)
  })
  it('works for a card at the side, and for a sign that lies over its card', () => {
    expect(between([460, 440], [430, 400], card)).toBe(true); expect(between([460, 440], [460, 500], card)).toBe(false)
    expect(between([250, 400], [250, 500], card)).toBe(true); expect(between([250, 400], [250, 640], card)).toBe(false)
  })
})
