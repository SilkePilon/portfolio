import { describe, expect, it } from 'vitest'
import { HINT, hint, tapped, type Corners } from '../../engine/pole/hint'

const c: Corners = [[100, 100], [300, 90], [290, 390], [90, 400]]
describe('the hint on the work sign', () => {
  it('draws the frame from the bottom right corner to the whole sign', () => {
    expect(hint(HINT.enter - 0.1, c, 1440, 900).frame).toBeNull()
    const a = hint(HINT.draw[0], c, 1440, 900).frame!, z = hint(HINT.draw[1], c, 1440, 900).frame!
    for (const p of a) { expect(p[0]).toBeCloseTo(290); expect(p[1]).toBeCloseTo(390) }
    z.forEach((p, i) => { expect(p[0]).toBeCloseTo(c[i][0]); expect(p[1]).toBeCloseTo(c[i][1]) })
  })
  it('never jumps', () => {
    let was = hint(0, c, 1440, 900).hand
    for (let t = 1 / 60; t < 20; t += 1 / 60) { const h = hint(t, c, 1440, 900).hand; expect(Math.hypot(h.x - was.x, h.y - was.y)).toBeLessThan(120); expect(h.size).toBeGreaterThan(0.75); was = h }
  })
  it('taps a few times and then stays still', () => {
    let n = 0; for (let t = 0; t < 60; t += 1 / 60) if (tapped(t) < 0 && tapped(t + 1 / 60) >= 0) n++
    expect(n).toBe(HINT.taps); expect(hint(59, c, 1440, 900).ring).toBe(-1)
  })
})
