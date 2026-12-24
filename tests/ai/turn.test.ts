import { beforeEach, describe, expect, it, vi } from 'vitest'

let turn: typeof import('../../engine/turn').turn, Fresh: typeof import('../../engine/turn').Fresh
beforeEach(async () => { vi.resetModules(); ({ turn, Fresh } = await import('../../engine/turn')) })

describe('one canvas draws per frame', () => {
  const a = { n: 'a' }, b = { n: 'b' }, c = { n: 'c' }
  const run = (frames: number, ...who: { n: string }[]) => Array.from({ length: frames }, (_, i) => who.filter(w => turn(w, i)).map(w => w.n).join(''))
  it('lets one that is alone draw every frame', () => expect(run(4, a)).toEqual(['a', 'a', 'a', 'a']))
  it('lets two take turns, whoever asks first', () => expect(run(4, a, b)).toEqual(['a', 'b', 'a', 'b']))
  it('lets three take turns', () => expect(run(6, a, b, c)).toEqual(['a', 'b', 'c', 'a', 'b', 'c']))
  it('does not wait for one that stopped asking', () => { turn(a, 0); expect(turn(b, 0)).toBe(false); expect([1, 2, 3].map(n => turn(a, n))).toEqual([false, true, true]) })
})

describe('a picture is drawn when it changes', () => {
  const draws = (f: InstanceType<typeof Fresh>, now: number[], frames: number) => { let n = 0; for (let i = 0; i < frames; i++) if (f.stale(now)) { f.drawn(now); n++ } return n }
  it('draws a few times after the last change and then rests', () => { const f = new Fresh(3); expect(draws(f, [1, 2], 20)).toBe(4); expect(draws(f, [1, 2], 20)).toBe(0); expect(draws(f, [1, 3], 20)).toBe(4); expect(draws(f, [1, 3, 0], 20)).toBe(4) })
  it('draws again after forget', () => { const f = new Fresh(0); draws(f, [1], 3); expect(f.stale([1])).toBe(false); f.forget(); expect(f.stale([1])).toBe(true) })
})
