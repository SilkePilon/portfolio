import * as THREE from 'three'
import { clamp, U, View } from '../pole/kit'
import { floor } from '../pole/ground'
import type { Rect } from '../pole/opening'
import { Bench } from './bench'

const WIDE = 2.15, HIGH = 1.75, MIDDLE = 0.5, YAW = -0.42, PITCH = -15

export class Stage {
  drawn = 0; hover = false; calm = false
  private view: View; private bench: Bench; private scene = new THREE.Scene(); private hold = new THREE.Group(); private box = new THREE.Box3()
  private ray = new THREE.Raycaster(); private v = new THREE.Vector3(); private raf = 0; private last = 0; private w = 0; private h = 0

  constructor(readonly canvas: HTMLCanvasElement, spot: string, o: { night: boolean; calm: boolean; preserve?: boolean }) {
    this.view = new View(canvas, { preserve: o.preserve, small: true }); this.view.pitch = PITCH; this.view.roll = 0; this.view.linePx = 1.6; this.calm = o.calm
    this.bench = new Bench(spot); this.hold.add(this.bench.root); this.hold.rotation.y = YAW; this.scene.add(floor({ value: 1 }), this.hold)
    this.hold.updateWorldMatrix(true, true); this.box.setFromObject(this.bench.root); U.uNight.value = o.night ? 1 : 0
  }
  size(w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    if (!w || !h || (w === this.w && h === this.h)) return
    this.w = w; this.h = h; this.view.size(w, h, dpr); this.view.centre = { x: w / 2, y: h / 2 }; this.view.tall = h / Math.min(w / WIDE, clamp(innerHeight * 0.46, 240, 440) / HIGH, h / HIGH); this.view.look.set(0, MIDDLE, 0); this.draw()
  }
  of(part: 'seat' | 'bird'): Rect {
    this.view.aim(); this.hold.updateWorldMatrix(true, true); let l = 1e9, t = 1e9, r = -1e9, b = -1e9
    this.bench[part].traverse(o => {
      const p = (o as THREE.Mesh).geometry?.getAttribute('position'); if (!p || o.userData.hull) return
      for (let i = 0; i < p.count; i += 2) { this.v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(this.view.camera); const x = (this.v.x + 1) * this.w / 2, y = (1 - this.v.y) * this.h / 2; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    })
    return { x: l, y: t, w: r - l, h: b - t }
  }
  carry(x: number, y: number, shown: boolean, lean: number) {
    const u = this.view.tall / this.h, side = x * u
    this.bench.bird.visible = shown; this.bench.pose(side * Math.cos(YAW), (-y * u) / Math.cos((PITCH * Math.PI) / 180), side * Math.sin(YAW), lean); this.draw()
  }
  settle() { this.bench.bird.visible = true; this.bench.step(0, this.hover, true); this.draw() }
  point(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.view.camera)
    const on = !!this.ray.ray.intersectBox(this.box, this.v); if (on !== this.hover) { this.hover = on; this.wake() } return on
  }
  leave() { if (this.hover) { this.hover = false; this.wake() } }
  press() { const went = this.bench.hop(); this.wake(); return went }
  night(on: boolean) { U.uNight.value = on ? 1 : 0; this.draw() }
  draw() { if (!this.w) return; this.view.aim(); this.view.draw(this.scene); this.drawn++ }
  private wake() {
    if (this.raf) return; this.last = 0
    const f = (n: number) => { const busy = this.bench.step(this.last ? Math.min(0.05, (n - this.last) / 1000) : 0.016, this.hover, this.calm); this.last = n; this.draw(); this.raf = busy ? requestAnimationFrame(f) : 0 }
    this.raf = requestAnimationFrame(f)
  }
  dispose() { cancelAnimationFrame(this.raf); this.raf = 0; this.view.dispose() }
}
