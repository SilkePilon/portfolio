import * as THREE from 'three'
import type { Num } from './kit'
import type { Part, State } from './part'
import { print, Sheet, type Art, type Ground, type SheetOptions } from './sticker-paper'
import * as art from './sticker-art'
import { BOX } from './ground'

export { Wall } from './sticker-wall'

function group(sheets: { sheet: Sheet; x: number; y: number }[]): Part {
  const root = new THREE.Group()
  for (const s of sheets) root.add(s.sheet.root)
  return { root, step: (dt, s) => {
    for (const { sheet, x, y } of sheets) {
      const d = s.pointer && !s.calm ? Math.hypot(s.pointer.x - x, s.pointer.y - y) : 9
      sheet.lift = Math.max(0, Math.min(1, (0.42 - d) / 0.27)); sheet.step(dt, s)
    }
  } }
}

export function poleStickers(k: { work: [string, string] }, focus: Num, pole: number): Part {
  const ground: Ground = { kind: 'round', r: pole }
  const put = (a: Art, at: [number, number], o: Omit<SheetOptions, 'ground' | 'at' | 'focus'>) => ({ sheet: new Sheet(print(a), { ...o, ground, at: [at[0] * pole, at[1]], focus }), x: Math.sin(at[0]) * pole, y: at[1] })
  return group([
    put(art.tape(92, 16, k.work[0], false), [0.1, -1.165], { turn: -0.1, order: 0, grid: [110, 8], peel: { to: 0, share: 0.02, turn: 1 }, lively: 0, gloss: 0 }),
    put(art.tape(104, 16, k.work[0], true, 5), [-1.6, -1.285], { turn: 0.07, order: 1, grid: [150, 10], peel: { to: 0, share: 0.12, r: 0.032, turn: 138 }, lively: 1.5, seed: 0.31, gloss: 0 }),
    put(art.waffle, [-0.62, 0.66], { turn: 0.2, order: 2, scale: 0.95, peel: { to: -70, share: 0.12 }, seed: 0.12 }),
    put(art.silke, [-0.06, -2.575], { turn: 0.1, order: 4, scale: 0.8, peel: { to: -35, share: 0.09 }, seed: 0.83 }),
    put(art.drone, [0.12, -3.3], { turn: 0.2, order: 5, scale: 0.95, peel: { to: -44, share: 0.12 }, seed: 0.55 }),
    put(art.key, [-0.3, -4.35], { turn: 0.24, order: 6, peel: { to: -48, share: 0.13 }, seed: 0.27 }),
    put(art.nozzle, [0.22, -5.5], { turn: -0.2, order: 7, scale: 0.8, peel: { to: -140, share: 0.11 }, seed: 0.71 }),
  ])
}

export function signStickers(on: 'me' | 'contact' | 'signal' | 'box', focus: Num, at: [number, number] = [0.505, 0.022]): Part {
  const put = (a: Art, ground: Ground, at: [number, number], o: Omit<SheetOptions, 'ground' | 'at' | 'focus'>) => ({ sheet: new Sheet(print(a), { ...o, ground, at, focus }), x: at[0], y: at[1] })
  const rim = (nx: number, ny: number, d: number, thick = 0.12, z = 0): Ground => { const l = Math.hypot(nx, ny); return { kind: 'rim', n: [nx / l, ny / l], d, thick, z } }
  if (on === 'me') return group([put(art.hoi, { kind: 'flat', z: 0.002 }, at, { turn: 0.02, scale: 0.68, peel: { to: 118, share: 0.09, turn: 164 }, seed: 0.4 })])
  if (on === 'contact') return group([put(art.tower, rim(1, 0, 0.63, 0.1, 0.045), [0.598, -0.45], { turn: -0.08, scale: 0.54, margin: 0.05, peel: { to: 122, share: 0.09, turn: 158 }, seed: 0.62 })])
  if (on === 'box') return group([
    put(art.cubes, { kind: 'flat', z: BOX.door }, [0.66, 0.66], { turn: -0.12, order: 1, peel: { to: -140, share: 0.1 }, seed: 0.18 }),
  ])
  const g = group([put(art.tulip, { kind: 'flat', z: 0 }, [0, 0], { turn: 0.16, scale: 0.42, margin: 0.03, peel: { to: 50, share: 0.12 }, seed: 0.93 })])
  g.root.children[0].position.set(0.3855, 0.62, -0.138); g.root.children[0].rotation.y = Math.PI / 2
  return g
}
