import * as THREE from 'three'
import { View, U, Spring, solid, slab, rect, sheet, pipe, clamp, mix, smooth, easeOut, type Look } from './kit'
import { Fresh, turn } from '../turn'
import { thing } from './case-objects'

const W = 1.5, H = 0.44, D = 1.02, YAW = 0.24, FORWARD = 0.08
const REST = 0.28
type Held = { box: THREE.Group; large: number; small: number }

export class Case {
  view: View
  private scene = new THREE.Scene()
  private body = new THREE.Group(); private lid = new THREE.Group(); private hold = new THREE.Group()
  private open = new Spring(0, 70, 15); private rise = new Spring(0, 90, 18); private fly = new Spring(0, 60, 14)
  private now: Held | null = null; private name = ''; private count = 0; private next: string | null = null
  private cache = new Map<string, Held>()
  private raf = 0; private last = 0; private late = 0; private rest = 0; private here = false; private fresh = new Fresh()
  calm = false

  private spot: string

  constructor(canvas: HTMLCanvasElement, private o: { preserve?: boolean; spot?: string; busy?: () => boolean } = {}) {
    this.spot = o.spot || '#009a66'
    const v = (this.view = new View(canvas, o)); v.tall = 3.1; v.pitch = -17; v.roll = 0; v.linePx = 1.6
    this.scene.add(this.body); this.body.visible = false
    const grey = '#e6e6e9', deep = '#cfcfd4'
    const tray = (h: number, parent: THREE.Object3D, up: boolean) => {
      const s = up ? 1 : -1, wall = 0.05, add = (g: THREE.BufferGeometry, look: Look, x = 0, y = 0, z = 0) => { const m = solid(g, { takes: 0, paper: 1, ...look }); m.position.set(x, y, z); parent.add(m); return m }
      const flat = (w: number, d: number, t: number) => slab(rect(w, d, 0.13), t, 14, 0.014).rotateX(-Math.PI / 2)
      add(flat(W - 0.02, D - 0.02, wall), { color: grey, takes: up ? 0 : 1 }, 0, up ? h - wall : -h, 0)
      const ring = rect(W, D, 0.13); ring.holes.push(new THREE.Path(rect(W - wall * 2, D - wall * 2, 0.09).getPoints(14)))
      add(new THREE.ExtrudeGeometry(ring, { depth: h - 0.04, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), { color: grey, side: THREE.DoubleSide, back: deep }, 0, up ? 0.025 : -h + 0.01, 0)
      const lip = rect(W + 0.035, D + 0.035, 0.145); lip.holes.push(new THREE.Path(rect(W - wall * 2 - 0.02, D - wall * 2 - 0.02, 0.08).getPoints(14)))
      add(new THREE.ExtrudeGeometry(lip, { depth: 0.05, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), { color: '#ffffff' }, 0, up ? 0 : -0.05, 0)
      for (const x of [-1, 1]) add(slab(rect(0.2, h * 0.52, 0.05), 0.02, 10, 0.006), { color: deep }, x * (W / 2 - 0.17), s * h * 0.6, D / 2 + 0.013)
    }
    const base = new THREE.Group(); this.body.add(base); tray(H, base, false)
    this.lid.position.set(0, 0, -D / 2); this.body.add(this.lid); const lid = new THREE.Group(); lid.position.z = D / 2; this.lid.add(lid); tray(0.3, lid, true)
    for (const x of [-0.42, 0.42]) { const l = solid(slab(rect(0.15, 0.17, 0.03), 0.04, 8, 0.008), { takes: 0 }); l.position.set(x, -0.03, D / 2 + 0.02); base.add(l); const b = solid(sheet(rect(0.075, 0.03, 0.012)), { color: '#bdbdc3', flat: true, bare: true, takes: 0 }); b.position.set(x, -0.055, D / 2 + 0.062); base.add(b) }
    const grip = solid(pipe([[-0.24, -0.14, 0], [-0.24, -0.14, 0.13], [0.24, -0.14, 0.13], [0.24, -0.14, 0]], 0.03, 0.09, 14), { takes: 0 }); grip.position.z = D / 2; base.add(grip)
    this.body.add(this.hold)
  }
  size(w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    const el = this.view.renderer.domElement, was = el.width + ' ' + el.height
    this.view.size(w, h, dpr); this.view.centre = { x: w / 2, y: h * 0.62 }; this.view.tall = Math.max(3.05, (2.5 * h) / w)
    this.fresh.forget(); if (this.raf && was !== el.width + ' ' + el.height) this.draw()
  }
  arrive() { this.here = true; this.late = this.calm ? 0 : 0.12 }
  leave() { this.here = false; this.body.visible = false; for (const s of [this.open, this.rise, this.fly]) s.set(0); this.next = this.name || this.next; this.name = '' }
  show(n: string) { this.next = n === this.name ? null : n; this.rest = this.calm ? 0 : REST }
  private put(n: string) {
    if (this.now) this.hold.remove(this.now.box)
    let m = this.cache.get(n) ?? null
    if (!m) { const g = thing(n, this.spot); if (g) { m = this.fit(g); this.cache.set(n, m) } }
    this.now = m; this.count++; if (m) this.hold.add(m.box)
  }
  private fit(g: THREE.Group): Held {
    const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), v = new THREE.Vector3(), box = new THREE.Group()
    g.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); box.add(g); box.updateMatrixWorld(true)
    let r = 0, back = 0
    g.traverse(o => {
      const p = (o as THREE.Mesh).geometry?.attributes.position; if (!p || o.userData.hull) return
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x, v.z)); back = Math.max(back, v.x * Math.sin(YAW) - v.z * Math.cos(YAW)) }
    })
    const large = Math.min(1 / s.x, 0.84 / s.y, (D / 2 + FORWARD - 0.03) / back)
    return { box, large, small: Math.min(large, (D / 2 - 0.09) / r, (H - 0.1) / s.y) }
  }
  step(dt: number) {
    if (this.here && !this.calm && this.o.busy?.()) { this.rest = REST; return }
    if (this.here && !this.fly.to) { this.late -= dt; if (this.late <= 0) this.fly.to = 1 }
    if (this.rest > 0) this.rest -= dt
    const ready = this.here && (this.calm || this.fly.x > 0.82), swap = ready && !!this.next && this.rest <= 0
    if (swap && this.rise.x < 0.05) { this.put(this.next!); this.name = this.next!; this.next = null }
    this.open.to = ready ? 1 : 0
    this.rise.to = ready && !!this.name && !(this.next && this.rest <= 0) && (this.calm || this.open.x > 0.62) ? 1 : 0
    for (const s of [this.open, this.rise, this.fly]) this.calm ? s.set(s.to) : s.step(dt)
    const f = this.fly.x
    this.body.visible = f > 0.004
    this.body.scale.setScalar(mix(0.3, 1, f))
    this.body.position.set(mix(-2.4, 0, f), Math.sin(clamp(f) * Math.PI) * 0.9, 0)
    this.body.rotation.set(0, -0.52 + (1 - f) * -4.6, (1 - f) * 0.7)
    this.lid.rotation.x = -clamp(this.open.x, 0, 1.2) * 1.88
    const now = this.now, q = Math.max(0, this.rise.x), out = smooth(clamp(q / 0.5)), grow = easeOut(clamp((q - 0.42) / 0.58))
    this.hold.visible = !!now && q > 0.01 && this.open.x > 0.3
    if (!now) return
    this.hold.position.set(0.11 * grow, mix(-H + 0.06, 0.03, out) + grow * 0.07, FORWARD * grow)
    this.hold.scale.setScalar(mix(now.small, now.large, grow)); this.hold.rotation.y = YAW + (1 - grow) * 0.5
  }
  private get parts() { return [this.fly.x, this.open.x, this.rise.x, this.count, U.uNight.value] }
  draw() { this.view.aim(); this.view.draw(this.scene); this.fresh.drawn(this.parts) }
  warm() {
    if (this.here || this.now || !this.next) return
    this.put(this.next); this.body.visible = this.hold.visible = true; this.draw()
    this.body.visible = false; this.draw(); this.fresh.forget()
  }
  start() { if (this.raf) return; this.last = 0; const f = (n: number) => { this.raf = requestAnimationFrame(f); const gap = n - this.last; if (gap > 250) this.fresh.forget(); this.step(this.last ? Math.min(0.05, gap / 1000) : 0.016); this.last = n; if (this.fresh.stale(this.parts) && turn(this, n)) this.draw() }; this.raf = requestAnimationFrame(f) }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0 }
  dispose() { this.stop(); this.view.dispose() }
}
