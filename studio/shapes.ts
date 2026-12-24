import { box2, extrude } from '@/engine/toon'

export const slab = (w: number, h: number, d: number, r: number, bevel = 0) => { const e = extrude(box2(w, h, r), d - bevel * 2, 10, bevel); e.translate(0, 0, -d / 2 + bevel); return e }
export const block = (w: number, h: number, d: number, r: number, bevel = 0) => { const e = slab(w, d, h, r, bevel); e.rotateX(-Math.PI / 2); return e }
