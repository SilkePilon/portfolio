import { describe, expect, it } from 'vitest'
import { Ring, stand, wrap } from '../../lib/ring'

function scroll(px: number[], gap = 16, r = new Ring(), t = 1000) { for (const p of px) { r.wheel(p, t); t += gap } r.rest(t + 200); return r }
const swipe = (top: number, frames = 60) => [...[0.2, 0.6, 1].map(k => k * top), ...Array.from({ length: frames }, (_, i) => top * Math.exp(-i / 14))]

describe('the ring of contact cards', () => {
  it('goes one card per notch of a mouse wheel', () => { expect(scroll([120]).at).toBe(1); expect(scroll([-100]).at).toBe(-1); expect(scroll([120, 120, 120], 300).at).toBe(3) })
  it('goes one card per swipe on a trackpad, however long the swipe runs on', () => { for (const top of [18, 40, 90]) expect(scroll(swipe(top)).at).toBe(1); expect(scroll(swipe(-40)).at).toBe(-1) })
  it('takes a second swipe while the first still runs on', () => expect(scroll([...swipe(40, 26), ...swipe(40)]).at).toBe(2))
  it('goes on for a hand that keeps scrolling, at a pace one can follow', () => expect(scroll(Array(75).fill(20)).at).toBe(3))
  it('follows a small scroll and falls back', () => { const r = new Ring(); r.wheel(12, 0); r.wheel(12, 16); expect(r.goal).toBeCloseTo(0.16); expect(r.rest(60)).toBe(0); expect(r.off).not.toBe(0); r.rest(300); expect(r.goal).toBe(0) })
  it('goes on when it is let go past a third', () => expect(scroll([30, 30]).at).toBe(1))
  it('turns round at once', () => { const r = new Ring(); r.wheel(40, 0); r.wheel(-10, 16); expect(r.off).toBeLessThan(0) })
  it('snaps after a drag, with a flick and without', () => { const r = new Ring(); r.drag(0.2); expect(r.rest(1e6)).toBe(0); expect(r.drop()).toBe(0); r.drag(0.2); expect(r.drop(3)).toBe(1); r.drag(-1.8); expect(r.drop()).toBe(-2); expect(r.goal).toBe(-1) })
  it('never rests between two cards', () => { for (let n = 0; n < 200; n++) { const r = scroll(Array.from({ length: 1 + (n % 9) }, (_, i) => Math.sin(n * 7 + i) * 90), 10 + (n % 5) * 20); expect(r.off).toBe(0); expect(Number.isInteger(r.at)).toBe(true) } })
  it('puts one card in front and the others at its sides', () => {
    const l = [0, 1, 2].map(i => stand(i, 0, 3)); expect(l[0]).toMatchObject({ x: 0, z: -0, turn: 0, light: 1 }); expect(l[1].x).toBeCloseTo(91.8, 0); expect(l[2].x).toBeCloseTo(-91.8, 0); expect(l[0].order).toBeGreaterThan(l[1].order)
    expect(stand(0, 3, 3).x).toBeCloseTo(0); expect(stand(2, -1, 3).x).toBeCloseTo(0); expect(wrap(-1, 3)).toBe(2)
  })
})
