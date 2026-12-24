import * as THREE from 'three'
import type { Drawing, Spot, Sticker } from '@/lib/stickers'
import { Spring, clamp, smooth, easeOut, type Num, type Ctx } from './kit'
import type { State } from './part'
import { print, Sheet, type Art, type Ground, type Print } from './sticker-paper'
import type { Company } from './companies'

type On = Spot['on']
const RES = 2.15
const EDGE = 5
export const SIZE: [min: number, max: number] = [0.12, 0.42]

const COLOUR = /^(#[0-9a-f]{3,8}|[a-z]{3,20}|(rgb|hsl)a?\([\d.,%\s/]+\))$/i
const num = (n: unknown, d = 0) => (typeof n === 'number' && Number.isFinite(n) ? clamp(n, -200, 300) : d)

function paint(c: Ctx, d: Drawing) {
  c.translate(-50, -50)
  for (const s of d.shapes.slice(0, 80)) {
    const p = new Path2D()
    if (s.kind === 'path') { if (!/^[MLQCZ\d\s,.+-]*$/i.test(s.d)) continue; p.addPath(new Path2D(s.d)) }
    else if (s.kind === 'circle') p.arc(num(s.x), num(s.y), Math.max(0, num(s.r)), 0, Math.PI * 2)
    else { const w = num(s.w), h = num(s.h), q = new Path2D(); q.roundRect(-w / 2, -h / 2, w, h, clamp(num(s.r), 0, Math.min(Math.abs(w), Math.abs(h)) / 2)); p.addPath(q, new DOMMatrix().translate(num(s.x) + w / 2, num(s.y) + h / 2).rotate(num(s.turn))) }
    if (s.fill && COLOUR.test(s.fill)) { c.fillStyle = s.fill; c.fill(p) }
    if (s.stroke && COLOUR.test(s.stroke)) { c.strokeStyle = s.stroke; c.lineWidth = clamp(num(s.width, 2), 0.2, 40); c.stroke(p) }
  }
}
export const fromDrawing = (d: Drawing): Art => ({ w: 100, h: 100, per: 0.01, res: RES, edge: EDGE, close: 3.4, draw: c => { c.beginPath(); c.save(); const clip = new Path2D(); clip.rect(-52, -52, 104, 104); c.clip(clip); paint(c, d); c.restore() } })

const chance = (id: string, salt = 0) => { let h = 2166136261 ^ salt; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 }

const FREE: Record<Exclude<On, 'pole'>, [number, number, number, number][]> = {
  me: [[0, 0.17, 0.56, 0.12], [0, 0.4, 0.27, 0.27], [0, -0.12, 0.4, 0.3], [0, -0.45, 0.3, 0.26]],
  work: [[0, 0.02, 0.3, 0.46], [0, -0.78, 0.62, 0.2]],
  signal: [[0, 0.63, 0.3, 0.3], [0, 0, 0.3, 0.3], [0, -0.63, 0.3, 0.3]],
  box: [[0.075, 1.02, 0.04, 0.15], [-0.427, 0.326, 0.18, 0.05], [0.427, 0.326, 0.18, 0.05], [0.655, 1.605, 0.14, 0.05]],
}

const SEAM = 0.014

type Item = { sticker: Sticker; sheet: Sheet; age: number; how: 'still' | 'stick'; own?: [number, number] }

export class Wall {
  private items = new Map<string, Item>()
  private lifted: string | null = null
  private held: { drawing: Drawing; print: Print; sheets: Record<'pole' | 'sign', Sheet>; now: Sheet | null; spot: Spot | null; x: Spring; y: Spring; high: Spring; tx: Spring; ty: Spring; turn: Spring; size: number; on: On | null; fresh: boolean } | null = null
  private bodies: { mesh: THREE.Mesh; on: On | null }[] = []
  private count = 0
  private full: Num = { value: 1 }
  private aim = new THREE.Raycaster(); private m = new THREE.Matrix4(); private v = new THREE.Vector3(); private w = new THREE.Vector3(); private o = new THREE.Vector3(); private d = new THREE.Vector3()

  constructor(private parents: Record<On, THREE.Object3D>, private focus: Record<On, Num>, private r: number) {}

  set(list: Sticker[]) {
    const keep = new Set(list.map(s => s.id))
    for (const [id, it] of this.items) if (!keep.has(id) && !it.own) { it.sheet.dispose(); this.items.delete(id) }
    for (const s of list) if (!this.items.has(s.id)) this.add(s, 'still')
  }

  base(list: Company[]) {
    list.forEach((c, i) => {
      const spot: Spot = { on: c.on, x: c.x, y: c.y, turn: c.turn, size: c.wide }
      const sheet = new Sheet(print(c.art), {
        scale: c.wide, ground: c.on === 'pole' ? { kind: 'round', r: this.r } : { kind: 'flat', z: this.depth(c.on, c.x, c.y) }, at: [c.on === 'pole' ? c.x * this.r : c.x, c.y],
        turn: c.turn, focus: this.focus[c.on], order: 3 + i, seed: chance(c.id, 2), grid: [44, 44], peel: { to: c.to, share: c.share, turn: 146 },
      })
      this.items.set(c.id, { sticker: { id: c.id, name: c.name, drawing: { title: c.name, shapes: [] }, spot, at: '' }, sheet, age: 99, how: 'still', own: [c.wide / 2, c.high / 2] })
      this.parents[c.on].add(sheet.root)
    })
  }

  add(s: Sticker, how: 'still' | 'stick') {
    this.items.get(s.id)?.sheet.dispose()
    const h = this.held, p = h && h.drawing === s.drawing ? h.print : print(fromDrawing(s.drawing))
    if (h && p === h.print) { this.drop(false) }
    const sheet = this.make(p, s.spot, this.focus[s.spot.on], s.id, this.count++ % 60)
    this.items.set(s.id, { sticker: s, sheet, age: how === 'stick' ? 0 : 99, how })
    this.parents[s.spot.on].add(sheet.root)
    if (how === 'stick') this.press(sheet, 0, s.spot.size)
  }

  keep(id: string, s: Sticker) { const it = this.items.get(id); if (!it) { this.add(s, 'stick'); return } this.items.delete(id); it.sticker = s; this.items.set(s.id, it) }

  private make(p: Print, spot: Spot, focus: Num, id: string, order: number) {
    const side = (spot.on === 'pole' ? [-38, -142, -60, 48] : [-38, -66, -24, 36])[Math.floor(chance(id, 1) * 3.999)]
    return new Sheet(p, {
      scale: clamp(spot.size, SIZE[0], SIZE[1]),
      ground: spot.on === 'pole' ? { kind: 'round', r: this.r } : { kind: 'flat', z: this.depth(spot.on, spot.x, spot.y) },
      at: [spot.on === 'pole' ? spot.x * this.r : spot.x, spot.y], turn: spot.turn, focus, order: 12 + order, seed: chance(id, 2),
      grid: [30, 30], margin: 0.1, peel: { to: side - (spot.turn * 180) / Math.PI, share: 0.1 + chance(id, 3) * 0.05, turn: 138 + chance(id, 4) * 26 },
    })
  }

  private scan() {
    let top: THREE.Object3D = this.parents.pole
    while (top.parent) top = top.parent
    this.bodies = []; top.updateMatrixWorld()
    const walk = (o: THREE.Object3D, on: On | null) => {
      for (const k of ['me', 'work', 'signal', 'box'] as const) if (o === this.parents[k]) on = k
      const m = o as THREE.Mesh
      if (m.isMesh && !m.userData.hull && !m.geometry.attributes.at && m.visible) this.bodies.push({ mesh: m, on })
      for (const c of o.children) walk(c, on)
    }
    walk(top, null)
  }
  private nearest(ray: THREE.Raycaster, only?: On) {
    if (!this.bodies.length) this.scan()
    let best: THREE.Intersection | null = null, on: On | null = null
    const hits: THREE.Intersection[] = []
    for (const b of this.bodies) {
      if (only && b.on !== only) continue
      hits.length = 0; ray.intersectObject(b.mesh, false, hits)
      for (const h of hits) if (!best || h.distance < best.distance) { best = h; on = b.on }
    }
    return best && { hit: best, on }
  }
  private front(on: Exclude<On, 'pole'>, x: number, y: number) {
    const p = this.parents[on]
    if (on === 'box' && Math.abs(x) < SEAM) x = x < 0 ? -SEAM : SEAM
    this.aim.near = 0; this.aim.far = 2.4
    this.aim.set(p.localToWorld(this.o.set(x, y, 1.2)), this.d.set(0, 0, -1).transformDirection(p.matrixWorld))
    const n = this.nearest(this.aim, on)
    return n && { z: 1.2 - n.hit.distance, flat: !!n.hit.face && Math.abs(n.hit.face.normal.z) > 0.98 }
  }
  private depth(on: Exclude<On, 'pole'>, x: number, y: number) { return this.front(on, x, y)?.z ?? 0 }

  private fits(on: On, x: number, y: number, size: number) {
    const r = size * 0.4
    for (const it of this.items.values()) {
      const s = it.sticker.spot; if (s.on !== on) continue
      if (it.own) { if (Math.abs(s.x - x) * (on === 'pole' ? this.r : 1) < it.own[0] + r * 0.8 && Math.abs(s.y - y) < it.own[1] + r * 0.8) return false; continue }
      if (Math.hypot((s.x - x) * (on === 'pole' ? this.r : 1), s.y - y) < Math.min(size, s.size) * 0.45) return false
    }
    if (on === 'pole') {
      const p = this.parents.pole
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, g = x + (Math.cos(a) * r * 0.8) / this.r, out = this.r + 0.05
        p.localToWorld(this.o.set(Math.sin(g) * out, y + Math.sin(a) * r, Math.cos(g) * out))
        this.aim.near = 0; this.aim.far = 0.044
        this.aim.set(this.o, this.d.set(-Math.sin(g), 0, -Math.cos(g)).transformDirection(p.matrixWorld))
        if (this.nearest(this.aim)) return false
      }
      return true
    }
    for (const [fx, fy, a, b] of FREE[on]) if (((x - fx) / (a + r * 0.55)) ** 2 + ((y - fy) / (b + r * 0.55)) ** 2 < 1) return false
    const mid = this.front(on, x, y)
    if (!mid?.flat) return false
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, n = this.front(on, x + Math.cos(a) * r, y + Math.sin(a) * r); if (!n?.flat || Math.abs(n.z - mid.z) > 0.014) return false }
    return true
  }

  spare(size: number): Spot | null {
    this.scan()
    for (let i = 0; i < 120; i++) {
      const r = (k: number) => chance(`${this.items.size}-${i}`, k), on: On = i % 3 ? 'box' : 'pole', x = (r(1) * 2 - 1) * (on === 'box' ? 0.72 : 0.9), y = on === 'box' ? 0.3 + r(2) * 1.6 : -6.2 + r(2) * 3
      if (this.fits(on, x, y, size)) return { on, x, y, turn: r(3) * 0.5 - 0.25, size }
    }
    return null
  }

  private round(ray: THREE.Ray): { x: number; y: number; far: number } | null {
    this.m.copy(this.parents.pole.matrixWorld).invert()
    const o = this.o.copy(ray.origin).applyMatrix4(this.m), d = this.d.copy(ray.direction).transformDirection(this.m)
    const a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, c = o.x * o.x + o.z * o.z - this.r * this.r, q = b * b - a * c
    if (q < 0) return null
    const t = (-b - Math.sqrt(q)) / a
    return { x: Math.atan2(o.x + d.x * t, o.z + d.z * t), y: o.y + d.y * t, far: t }
  }
  private flat(ray: THREE.Ray, on: Exclude<On, 'pole'>, z: number): { x: number; y: number; far: number } | null {
    this.m.copy(this.parents[on].matrixWorld).invert()
    const o = this.o.copy(ray.origin).applyMatrix4(this.m), d = this.d.copy(ray.direction).transformDirection(this.m), t = (z - o.z) / d.z
    return t > 0 ? { x: o.x + d.x * t, y: o.y + d.y * t, far: t } : null
  }

  at(ray: THREE.Raycaster): Sticker | null {
    let best: Item | null = null, far = 0
    for (const it of this.items.values()) {
      const s = it.sticker.spot, p = s.on === 'pole' ? this.round(ray.ray) : this.flat(ray.ray, s.on, it.sheet.u.uBase.value)
      if (!p) continue
      const x = (p.x - s.x) * (s.on === 'pole' ? this.r : 1), y = p.y - s.y, c = Math.cos(s.turn), n = Math.sin(s.turn)
      if (it.sheet.covers(c * x + n * y, c * y - n * x) && (!best || p.far <= far + 0.003)) { best = it; far = p.far }
    }
    if (!best) return null
    const n = this.nearest(ray)
    return n && n.hit.distance < far - 0.02 ? null : best.sticker
  }
  hover(id: string | null) { this.lifted = id }

  carry(d: Drawing | null) {
    this.drop(true)
    if (!d) return
    this.scan()
    const p = print(fromDrawing(d)), ghost = (on: On) => { const s = this.make(p, { on, x: 0, y: 0, turn: 0, size: 0.3 }, this.full, 'carried', 60); s.root.visible = false; return s }
    this.held = { drawing: d, print: p, sheets: { pole: ghost('pole'), sign: ghost('work') }, now: null, spot: null, x: new Spring(0, 420, 38), y: new Spring(0, 420, 38), high: new Spring(0.2, 150, 17), tx: new Spring(0, 130, 13), ty: new Spring(0, 130, 13), turn: new Spring(0, 260, 26), size: 0.3, on: null, fresh: true }
  }
  private drop(all: boolean) {
    const h = this.held; if (!h) return
    h.sheets.pole.dispose(false); h.sheets.sign.dispose(false); if (all) h.print.map.dispose()
    this.held = null
  }

  move(ray: THREE.Raycaster, turn: number, size: number): Spot | null {
    const h = this.held; if (!h) return null
    size = clamp(size, SIZE[0], SIZE[1])
    const n = this.nearest(ray), round = this.round(ray.ray)
    let on: On = h.on ?? 'pole', p: { x: number; y: number; far: number } | null = null, z = 0, sure = false
    if (n && n.on && n.on !== 'pole') { on = n.on; z = this.parents[on].worldToLocal(this.v.copy(n.hit.point)).z; p = this.flat(ray.ray, n.on, z); sure = true
      if (on === 'box' && p && Math.abs(p.x) < SEAM) { z = this.depth(on, p.x, p.y); p = this.flat(ray.ray, on, z) }
    }
    else if (round && (!n || n.hit.distance > round.far - 0.004)) { on = 'pole'; p = round; sure = true }
    else if (round) { on = 'pole'; p = round }
    if (!p) {
      if (on === 'pole') on = 'work'
      z = 0.4; p = this.flat(ray.ray, on as 'work', z)
      if (!p) return (h.spot = null)
    }
    const sheet = on === 'pole' ? h.sheets.pole : h.sheets.sign, ok = sure && this.fits(on, p.x, p.y, size), x = on === 'pole' ? p.x * this.r : p.x
    if (h.now !== sheet || h.on !== on) {
      if (h.now) h.now.root.visible = false
      this.parents[on].add(sheet.root); sheet.root.visible = true; h.now = sheet; h.on = on
      h.x.set(x); h.y.set(p.y); if (!h.fresh) h.high.x = Math.max(h.high.x, 0.13); h.fresh = false
    }
    if (on !== 'pole') sheet.u.uBase.value += (z - sheet.u.uBase.value) * (ok || !sure ? 1 : 0.4)
    h.x.to = x; h.y.to = p.y; h.turn.to = turn; h.size = size; h.high.to = ok ? 0.045 : 0.12
    return (h.spot = ok ? { on, x: p.x, y: p.y, turn, size } : null)
  }

  private press(sheet: Sheet, t: number, size: number) {
    const u = sheet.u, come = clamp(t / 0.36), touch = clamp((t - 0.3) / 0.5), far = 1 - come * come
    u.uAir.value.set(0.34 * far, -0.35 * far, 0.55 * far, (1.9 / size) * Math.pow(1 - touch, 1.5) * (0.35 + 0.65 * smooth(come)))
    u.uStuck.value = size * 0.78 * easeOut(touch)
    u.uAlpha.value = smooth(t / 0.12); sheet.dark.value = smooth((t - 0.16) / 0.2)
    if (t >= 1) { u.uAir.value.set(0, 0, 0, 0); u.uStuck.value = 9; u.uAlpha.value = sheet.dark.value = 1 }
  }

  step(dt: number, s: State) {
    for (const it of this.items.values()) {
      it.sheet.lift = it.sticker.id === this.lifted ? 1 : 0
      if (it.age < 0.75) {
        it.age = s.calm ? 1 : it.age + dt
        this.press(it.sheet, clamp(it.age / 0.7), it.sticker.spot.size)
      }
      it.sheet.step(dt, s)
    }
    const h = this.held; if (!h?.now) return
    const sheet = h.now, u = sheet.u
    if (s.calm) { h.x.set(h.x.to); h.y.set(h.y.to); h.turn.set(h.turn.to); h.high.set(h.high.to); h.tx.set(0); h.ty.set(0) }
    else {
      h.x.step(dt); h.y.step(dt); h.turn.step(dt)
      h.tx.to = clamp(h.x.v * 0.13, -0.38, 0.38); h.ty.to = clamp(h.y.v * 0.13, -0.38, 0.38) + 0.04
      h.tx.step(dt); h.ty.step(dt); h.high.step(dt)
    }
    const c = Math.cos(h.turn.x), n = Math.sin(h.turn.x), hang = s.calm ? 0 : Math.sin(s.t * 2.1) * 0.004
    u.uPut.value.set(c, n, h.x.x, h.y.x)
    u.uAir.value.set(Math.max(0.004, h.high.x + hang), c * h.tx.x + n * h.ty.x, c * h.ty.x - n * h.tx.x, 0.22 / h.size)
    u.uStuck.value = 0; u.uAlpha.value = h.spot ? 1 : 0.62
    sheet.dark.value = s.calm ? +!!h.spot : clamp(sheet.dark.value + (h.spot ? dt : -dt) * 9)
    sheet.size(h.size); sheet.step(dt, s)
  }

  dispose() { for (const it of this.items.values()) it.sheet.dispose(); this.items.clear(); this.drop(true) }
}
