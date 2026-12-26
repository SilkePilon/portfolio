import * as THREE from 'three'
import { U, Spring, clamp, mix, smooth, easeInOut } from './kit'
import { Film } from './draft'
import { turn } from '../turn'
import { Pole, POLE, ARM, SIDE, ASK, type Id } from './pole'
import { Wall } from './stickers'
import { companies } from './companies'
import { opening, pose, type Layout, type Pose, type Rect, type Shot } from './opening'
import type { Corners } from './hint'
import type { Data, Part, State } from './part'
import type { Accent } from '@/lib/accents'
import type { SignId } from '@/lib/signs'
import type { Drawing, Spot, Sticker } from '@/lib/stickers'

export type Hover = { id: Id; sub: number | null } | null
type Events = {
  hover?: (h: Hover) => void
  keep?: (from: { x: number; y: number }, at: { x: number; y: number }) => boolean
  press?: (h: NonNullable<Hover>) => void
  frame?: (t: number) => void
  sound?: (name: string, n?: number) => void
  sticker?: (s: Sticker | null) => void
  shot?: (s: Shot | null) => void
  ready?: () => void
}
const IDS: Id[] = ['me', 'contact', 'resend', 'work', 'signal', 'ask']

export class Scene {
  pole: Pole
  hover: Hover = null
  held: Hover = null
  calm = false
  wall: Wall
  private held2: Sticker | null = null
  private hand: { drawing: Drawing; turn: number; size: number; spot: Spot | null; done: (s: Spot | null) => void } | null = null
  private all: Sticker[] = []
  private ray = new THREE.Raycaster()
  private mouse = { x: 0, y: 0, in: false, fresh: false }
  private from = { x: 0, y: 0 }; private loose = false
  private size = { w: 1, h: 1, narrow: false }
  private raf = 0; private last = 0; private t = 0
  private home = { x: 0, y: 0, tall: 4.8, look: new THREE.Vector3(-0.1, -0.2, 0) }
  private cam = { x: new Spring(0, 26, 10), y: new Spring(0, 26, 10), zoom: new Spring(0, 30, 11), roll: new Spring(0, 30, 11), px: new Spring(0, 40, 13), py: new Spring(0, 40, 13) }
  private on = {} as Record<Id, { focus: number; hover: Spring; pressed: number; at: THREE.Vector3; base: THREE.Vector3; mid: THREE.Vector3; box: THREE.Box3 }>
  private hits: THREE.Object3D[] = []
  private night = new Spring(0, 60, 16)
  private intro = -1; private frozen = false
  private film: Film | null = null; private shot: Shot | null = null; private lay!: Layout; private pose: Pose = { turn: 0, home: 1, scale: 1, lamp: 0 }
  private front = { tall: 5.4, look: new THREE.Vector3(0, -0.12, 0) }
  private dt = 1 / 60
  private trip = 0; private tripTo = 0; private goal: 'work' | 'me' = 'work'
  private low = new Spring(0, 34, 11.5)
  private v = new THREE.Vector3(); private inv = new THREE.Matrix4(); private local = new THREE.Ray(); private flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)

  constructor(canvas: HTMLCanvasElement, private ev: Events, o: { accent?: Accent; me?: SignId; board?: string[]; data?: Data; night?: boolean; calm?: boolean; preserve?: boolean; small?: boolean } = {}) {
    this.pole = new Pole(canvas, o); this.calm = !!o.calm
    this.night.set(o.night ? 1 : 0); U.uNight.value = this.night.x
    this.pole.scene.updateMatrixWorld()
    for (const id of IDS) {
      const p = this.pole.parts[id]
      p.root.userData.id = id
      const mid = new THREE.Box3().setFromObject(p.root).getCenter(new THREE.Vector3())
      const own = this.measure(id)
      this.on[id] = { focus: 1, hover: new Spring(0, 150, 17), pressed: Infinity, at: mid, base: p.root.position.clone(), mid: p.root.worldToLocal(own.getCenter(new THREE.Vector3())), box: own }
      this.hits.push(...(p.hit ?? [p.root]))
    }
    const P = this.pole.parts, F = this.pole.focus
    this.wall = new Wall({ pole: this.pole.shaft, me: P.me.root, work: P.work.root, signal: P.signal.root, box: this.pole.box.root }, { pole: F.pole, me: F.me, work: F.work, signal: F.signal, box: F.box }, POLE); this.wall.base(companies)
    const lamps = (this.pole.parts.signal as Part & { lamps?: THREE.Object3D[] }).lamps
    lamps?.forEach((l, i) => { l.userData.sub = i })
  }

  resize(w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    const narrow = w <= 820, v = this.pole.view
    this.size = { w, h, narrow }
    v.size(w, h, dpr)
    if (narrow) { this.home.x = w * 0.53; this.home.y = h * 0.5; this.home.tall = Math.max(4.7, (4.3 * h) / w) }
    else { this.home.x = w * 0.765; this.home.y = h * 0.5; this.home.tall = Math.max(4.8, (4.8 * 1.42 * h) / w) }
    v.linePx = narrow ? 1.5 : clamp(1.45 + (h - 700) / 900, 1.45, 2)
    this.front.tall = Math.max(5.4, (4.95 * h) / w)
    this.lay = this.layout(); this.film?.size(w, h, dpr)
  }
  private measure(id: Id) {
    const all = new THREE.Box3(), walk = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh; if (!o.visible) return
      if (m.isMesh && !o.userData.hull && !m.geometry.attributes.at) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); all.union(box.copy(m.geometry.boundingBox!).applyMatrix4(o.matrixWorld)) }
      for (const c of o.children) if (c !== this.pole.parts.resend.root) walk(c)
    }
    walk(this.pole.parts[id].root); return all
  }
  private layout(): Layout {
    const { w, h, narrow } = this.size, { tall, look } = this.front, far = tall / 2 / Math.tan((this.pole.view.camera.fov * Math.PI) / 360)
    const at = (id: Id): Rect => { const b = this.on[id].box, k = ((h / tall) * far) / (far - (b.min.z + b.max.z) / 2); return { x: w / 2 + (b.min.x - look.x) * k, y: h / 2 - (b.max.y - look.y) * k, w: (b.max.x - b.min.x) * k, h: (b.max.y - b.min.y) * k } }
    return { w, h, narrow, pole: w / 2 - (look.x * h) / tall, boxes: Object.fromEntries(IDS.map(id => [id, at(id)])) as Layout['boxes'] }
  }

  carry(drawing: Drawing, done: (s: Spot | null) => void) { this.drop(); this.hand = { drawing, turn: Math.random() * 0.5 - 0.25, size: 0.34, spot: null, done }; this.hover = null; this.held = null; this.ev.hover?.(null); this.wall.carry(drawing) }
  get carrying() { return !!this.hand }
  turnHand(by: number) { if (this.hand) this.hand.turn += by }
  sizeHand(by: number) { if (this.hand) this.hand.size = clamp(this.hand.size + by, 0.2, 0.42) }
  drop() { const h = this.hand; if (!h) return; this.hand = null; this.wall.carry(null); h.done(null) }
  stickers(l: Sticker[]) { this.all = l; this.wall.set(l); this.film?.tag() }
  stuck(s: Sticker) { this.all = [...this.all, s]; this.wall.add(s, 'stick') }
  kept(id: string, s: Sticker) { this.all = this.all.map(o => (o.id === id ? s : o)); this.wall.keep(id, s) }
  unstick(id: string) { this.all = this.all.filter(s => s.id !== id); this.wall.set(this.all) }
  spare() { return this.wall.spare(0.32) }

  pointer(x: number, y: number, inside = true) { this.mouse = { x, y, in: inside, fresh: true } }
  press() {
    if (this.intro >= 0) { this.skip(); return null }
    if (this.hand) { const { spot, done } = this.hand; if (!spot) return null; this.hand = null; this.wall.carry(null); done(spot); return { id: 'me' as Id, sub: null } }
    const h = this.held ?? (this.loose ? this.find() : this.hover); if (!h || this.tripTo) return null
    this.on[h.id].pressed = 0; this.ev.press?.(h); return h
  }
  poke(id: Id) { this.on[id].pressed = 0 }
  setNight(on: boolean) { this.night.to = on ? 1 : 0; if (this.calm) this.night.set(on ? 1 : 0) }
  data(d: Data) { (this.pole.parts.signal as Part & { set?: (d: Data) => void }).set?.(d) }

  at(id: Id, sub: number | null = null) {
    const p = this.pole.parts[id], o = sub === null ? p.root : (p as Part & { lamps: THREE.Object3D[] }).lamps?.[sub] ?? p.root
    const b = box.makeEmpty(), c = this.pole.view.camera
    if (id === 'contact') { const kid = this.pole.parts.resend.root, was = kid.parent; if (was) { was.remove(kid); b.setFromObject(o); was.add(kid) } } else b.setFromObject(o)
    let l = 1e9, r = -1e9, t = 1e9, m = -1e9
    for (let i = 0; i < 8; i++) { this.v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, (b.max.z + b.min.z) / 2).project(c); const x = (this.v.x * 0.5 + 0.5) * this.size.w, y = (0.5 - this.v.y * 0.5) * this.size.h; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); m = Math.max(m, y) }
    return { left: l, right: r, top: t, bottom: m }
  }

  corners(id: Id, room = 0.05): Corners {
    const root = this.pole.parts[id].root, c = this.pole.view.camera, b = this.flats.get(id) ?? this.flatten(id)
    const at = (x: number, y: number): [number, number] => { this.v.set(x, y, b.max.z).applyMatrix4(root.matrixWorld).project(c); return [(this.v.x * 0.5 + 0.5) * this.size.w, (0.5 - this.v.y * 0.5) * this.size.h] }
    const l = b.min.x - room, r = b.max.x + room, t = b.max.y + room, d = b.min.y - room
    return [at(l, t), at(r, t), at(r, d), at(l, d)]
  }
  private flatten(id: Id) {
    const root = this.pole.parts[id].root, inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), all = new THREE.Box3(), m = new THREE.Matrix4()
    root.traverse(o => { const g = (o as THREE.Mesh).geometry; if (!(o as THREE.Mesh).isMesh || !o.visible || o.userData.hull || g.attributes.at) return; if (!g.boundingBox) g.computeBoundingBox(); all.union(box.copy(g.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))) })
    this.flats.set(id, all); return all
  }
  private flats = new Map<Id, THREE.Box3>()

  go(to: 'work' | 'me' | null, now = false) { if (to && this.opening) this.skip(); this.tripTo = to ? 1 : 0; if (to) this.goal = to; if (now) this.trip = this.tripTo; if (to) { this.drop(); this.hover = null; this.held = null; this.low.to = 0 } }
  get travel() { return this.trip }
  down(on: boolean) { if (on && this.opening) this.skip(); this.low.to = on ? 1 : 0; if (this.calm) this.low.set(this.low.to); if (on) { this.held = null } }
  get isDown() { return this.low.to === 1 }

  get opening() { return this.intro >= 0 }
  enter() { if (this.calm) { this.skip(); return } this.frozen = false; this.begin(0) }
  openAt(t: number) { this.begin(0); this.frozen = true; for (let k = Math.max(0, t - 2); k < t; k += 1 / 60) { this.intro = k; this.shot = opening(k, this.lay); this.act(1 / 60) } this.intro = t; this.step(0); this.dt = 1 / 60 }
  private begin(t: number) {
    this.intro = t
    if (this.film) return
    const P = this.pole, moves = new Set<THREE.Object3D>([P.arm, P.side, ...IDS.map(id => P.parts[id].root)]); for (const o of [P.parts.resend.root, P.cable.root]) o.traverse(c => { if ((c as THREE.Group).isGroup) moves.add(c) })
    P.scene.updateMatrixWorld(); this.film = new Film(P.view, P.scene, P.all, moves, new Set([P.box.root, P.foot.root]), new Map([[P.side, 1], [P.cable.root, 1], [P.parts.ask.root, 1], [P.arm, 2]] as const), this.size.narrow)
    this.film.size(this.size.w, this.size.h, P.view.renderer.getPixelRatio()); this.film.warm()
  }
  skip() { this.finish(); this.rest() }
  private finish() {
    this.intro = -1; this.frozen = false; this.shot = null; this.film?.dispose(); this.film = null
    const P = this.pole; P.arm.rotation.y = ARM; this.lag(0); P.view.turn = 0; this.pose.turn = 0; this.pose.home = this.pose.scale = 1
    for (const id of IDS) { const r = P.parts[id].root; r.scale.setScalar(1); r.position.copy(this.on[id].base); P.focus[id].value = this.on[id].focus }
    this.ev.shot?.(null); this.ev.ready?.()
  }
  private rest() { const s: State = { t: this.t, hover: 0, pointer: null, sub: null, pressed: Infinity, wind: 0, calm: true, night: U.uNight.value }; for (const p of [this.pole.parts.contact, this.pole.parts.resend, this.pole.cable]) p.step?.(0, s) }

  start() { if (this.raf) return; this.last = 0; const f = (n: number) => { this.raf = requestAnimationFrame(f); const dt = this.last ? Math.min(0.05, (n - this.last) / 1000) : 0.016; this.last = n; this.step(dt); if (this.trip < 1 && turn(this, n)) this.draw() }; this.raf = requestAnimationFrame(f) }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0 }
  draw() { if (this.film && this.shot) this.film.draw(this.shot, this.frozen ? 1 / 60 : this.dt, this.place, this.reach); else this.pole.draw() }
  private place = (t: number) => { const p = pose(t, this.pose); this.view(p); this.lag(p.lamp); this.pole.view.aim() }
  private lag(by: number) { const P = this.pole; P.side.rotation.y = SIDE + by; P.cable.root.rotation.y = by; P.parts.ask.root.rotation.y = ASK + by }
  private a: Pose = { turn: 0, home: 0, scale: 1, lamp: 0 }; private b: Pose = { turn: 0, home: 0, scale: 1, lamp: 0 }; private a2: Pose = { turn: 0, home: 0, scale: 1, lamp: 0 }
  private reach = (t0: number, t1: number) => { const a = pose(t0, this.a), b = pose(t1, this.b), k = this.size.h / this.front.tall; return Math.max(Math.abs(b.turn - a.turn) * 2.1, Math.abs(b.turn + b.lamp - a.turn - a.lamp) * 1.5) * k * b.scale + Math.abs(b.home - a.home) * Math.abs(this.home.x - this.lay.pole) }

  private aimRay() { this.ray.setFromCamera(new THREE.Vector2((this.mouse.x / this.size.w) * 2 - 1, 1 - (this.mouse.y / this.size.h) * 2), this.pole.view.camera) }
  private find(): Hover {
    if (!this.mouse.in || this.tripTo || this.intro >= 0) return null
    this.v.set((this.mouse.x / this.size.w) * 2 - 1, 1 - (this.mouse.y / this.size.h) * 2, 0)
    this.ray.setFromCamera(new THREE.Vector2(this.v.x, this.v.y), this.pole.view.camera)
    const hit = this.ray.intersectObjects(this.hits, true)[0]
    let sub: number | null = null
    for (let o = hit?.object as THREE.Object3D | null; o; o = o.parent) { if (o.userData.sub !== undefined) sub = o.userData.sub; if (o.userData.id) return { id: o.userData.id as Id, sub } }
    return null
  }

  private upright(): Hover {
    if (this.trip) return null
    const l = [this.cam.x, this.cam.y, this.cam.zoom, this.cam.roll], was = l.map(s => s.x), look = () => { this.view(this.pose); this.pole.view.aim() }
    for (const s of l) s.x = 0
    look(); const h = this.find(); l.forEach((s, i) => { s.x = was[i] }); look()
    return h
  }
  private stay(was: Hover, now: Hover) {
    const { mouse: m, from } = this
    if (was && now?.id !== was.id && m.in) { const h = this.upright(); if (h?.id === was.id && h.sub === was.sub) now = h }
    const same = was?.id === now?.id && was?.sub === now?.sub
    this.loose = !!was && !same && !this.tripTo && this.intro < 0 && ((m.in && Math.hypot(m.x - from.x, m.y - from.y) < 4) || !!this.ev.keep?.(from, m))
    if (this.loose) return was
    if (now) { from.x = m.x; from.y = m.y }
    return now
  }

  step(dt: number) {
    const calm = this.calm, P = this.pole, V = P.view
    this.t += dt
    if (this.mouse.fresh || Math.floor(this.t * 12) !== Math.floor((this.t - dt) * 12)) {
      this.mouse.fresh = false
      const was = this.hover, h = this.hand ? null : this.held ?? this.stay(was, this.find())
      if (this.held) this.loose = false
      if (this.hand && this.mouse.in) { this.aimRay(); this.hand.spot = this.wall.move(this.ray, this.hand.turn, this.hand.size) ?? null }
      else if (this.mouse.in && !this.tripTo && this.intro < 0) { this.aimRay(); const st = this.held ? null : this.wall.at(this.ray); if (st?.id !== this.held2?.id) { this.held2 = st; this.wall.hover(st?.id ?? null); this.ev.sticker?.(st) } }
      if (h?.id !== was?.id || h?.sub !== was?.sub) {
        if (h && this.held) { const r = this.at(h.id, h.sub); this.from.x = (r.left + r.right) / 2; this.from.y = (r.top + r.bottom) / 2 }
        this.hover = h; this.ev.hover?.(h); if (h && !this.held) this.ev.sound?.('hover')
      }
    }
    const h = this.hover
    if (this.opening) {
      if (!this.frozen) this.intro += dt
      this.shot = opening(this.intro, this.lay); this.ev.shot?.(this.shot)
      if (this.shot.done && !this.frozen) this.finish()
    }
    this.dt = dt || this.dt
    const k = calm ? 1 : 1 - Math.exp(-dt * 9)
    for (const id of IDS) {
      const o = this.on[id], want = h ? (h.id === id ? 1 : 0) : 1
      o.focus += (want - o.focus) * k; P.focus[id].value = o.focus
      o.hover.to = h?.id === id ? 1 : 0; o.hover.step(dt); o.pressed += dt
    }
    P.focus.pole.value += ((h ? 0 : 1) - P.focus.pole.value) * k
    if (!this.night.still) { this.night.step(dt); U.uNight.value = clamp(this.night.x) }
    this.act(this.frozen ? 0 : dt)

    const c = this.cam, mx = this.mouse.in ? clamp((this.mouse.x - this.home.x) / (this.size.w * 0.5), -1.6, 1) : 0, my = this.mouse.in ? clamp((this.mouse.y / this.size.h) * 2 - 1, -1, 1) : 0
    const at = h ? this.on[h.id].at : null
    c.px.to = calm ? 0 : mx * 0.07; c.py.to = calm ? 0 : -my * 0.05
    c.x.to = at ? (at.x - this.home.look.x) * 0.16 : 0; c.y.to = at ? (at.y - this.home.look.y) * 0.13 : 0
    c.zoom.to = at ? 1 : 0; c.roll.to = at ? clamp(-(at.x - this.home.look.x), -1, 1) : 0
    for (const s of Object.values(c)) { if (calm) s.set(s.to); else s.step(dt) }
    if (!this.low.still) this.low.step(dt)
    this.view(this.opening ? pose(this.intro, this.pose) : this.pose)

    if (this.trip !== this.tripTo) { const d = calm ? 1 : dt / (this.tripTo ? 0.95 : 0.85); this.trip = this.tripTo ? Math.min(1, this.trip + d) : Math.max(0, this.trip - d) }
    if (this.trip > 0) {
      const e = smooth(this.trip) * this.trip, w = this.on[this.goal].at
      V.look.lerp(new THREE.Vector3(w.x, w.y, w.z), smooth(clamp(this.trip * 1.7))); V.tall = mix(V.tall, 0.5, easeInOut(e)); V.roll = mix(V.roll, -9, e)
      V.centre.x = mix(this.home.x, this.size.w * 0.86, e)
    }
    V.aim()
    this.ev.frame?.(this.t)
  }
  private view(p: Pose) {
    const V = this.pole.view, c = this.cam, H = this.home, low = this.low.x, fast = Math.min(0.5, Math.abs(this.low.v) * 0.12), k = p.home
    V.look.set(H.look.x + c.x.x + c.px.x - low * (this.size.narrow ? 0.35 : 0.1), H.look.y + c.y.x + c.py.x - low * (this.size.narrow ? 4.7 : 5.05), 0)
    V.tall = H.tall * (1 - c.zoom.x * 0.07) + fast; V.roll = 4.4 + c.roll.x * 1.7 - low * 2.6; V.pitch = 13.5 - low * 22
    V.centre.x = H.x; V.centre.y = H.y; V.turn = p.turn
    if (k >= 1) return
    const F = this.front, { w, h } = this.size
    V.look.set(mix(F.look.x, V.look.x, k), mix(F.look.y, V.look.y, k), 0); V.tall = mix(F.tall / p.scale, V.tall, k); V.roll *= k; V.pitch *= k
    V.centre.x = mix(w / 2, H.x, k); V.centre.y = mix(h / 2, H.y, k)
  }

  private act(dt: number) {
    const calm = this.calm, P = this.pole, h = this.hover, s = this.shot, night = U.uNight.value
    const wind = calm ? 0 : Math.sin(this.t * 0.7) * 0.6 + Math.sin(this.t * 1.93 + 1) * 0.3 + Math.sin(this.t * 0.23) * 0.3
    const near = this.mouse.in && !calm
    let gust = 0
    if (s) {
      const d = 1 / 60, t = Math.max(d, this.intro); gust = clamp((pose(t + d, this.a).turn + pose(t - d, this.b).turn - 2 * pose(t, this.a2).turn) / (d * d), -45, 45)
      const k = (this.size.h / this.front.tall) * s.scale
      P.arm.rotation.y = Math.acos(clamp(Math.cos(ARM) - s.pull / (k * HOLD), 0, 1))
      this.lag(pose(this.intro, this.a).lamp)
      for (const id of IDS) this.hit(id, s)
    }
    for (const id of IDS) { const o = this.on[id]; P.parts[id].step?.(dt, { t: this.t, hover: clamp(o.hover.x, 0, 1.2), pointer: near ? this.into(P.parts[id].root) : null, sub: h?.id === id ? h.sub : null, pressed: o.pressed, wind: id === 'contact' || id === 'resend' ? wind + gust * (gust > 0 ? 0.36 : 0.23) : wind, calm, night } satisfies State) }
    this.wall.step(dt, { t: this.t, hover: 0, pointer: null, sub: null, pressed: Infinity, wind, calm, night })
    for (const p of P.loose) p.step?.(dt, { t: this.t, hover: 0, pointer: near ? this.into(p.root) : null, sub: null, pressed: Infinity, wind: p === P.cable ? wind + gust * 0.08 : wind, calm, night })
  }
  private hit(id: Id, s: Shot) {
    const o = this.on[id], r = this.pole.parts[id].root, under = id === 'resend' ? s.pop.contact : 1, k = s.pop[id] / under, flat = k < 1 ? Math.max(0.2, 1 - (1 - k) * 3) : k
    r.scale.set(k, k, flat); r.position.set(o.mid.x * (1 - k), o.mid.y * (1 - k), o.mid.z * (1 - flat)).applyQuaternion(r.quaternion).add(o.base)
    this.pole.focus[id].value = o.focus + s.flash[id] * 0.9
  }

  private p2 = { x: 0, y: 0 }
  private into(root: THREE.Object3D) {
    this.ray.setFromCamera(new THREE.Vector2((this.mouse.x / this.size.w) * 2 - 1, 1 - (this.mouse.y / this.size.h) * 2), this.pole.view.camera)
    this.local.copy(this.ray.ray).applyMatrix4(this.inv.copy(root.matrixWorld).invert())
    const p = this.local.intersectPlane(this.flat, this.v); if (!p || Math.hypot(p.x, p.y) > 2.6) return null
    this.p2.x = p.x; this.p2.y = p.y; return this.p2
  }
  dispose() { this.stop(); this.film?.dispose(); this.film = null; this.wall.dispose(); this.pole.dispose() }
}
const box = new THREE.Box3()
const HOLD = 1.5
