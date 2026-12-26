import * as THREE from 'three'
import { clamp, drum, mix, pipe, rect, rounded, sheet, slab, solid, Spring, type Look } from '../pole/kit'

const WHITE: Look = { casts: true }, GREY: Look = { color: '#dcdce0', paper: 0.93, casts: true }, DEEP: Look = { color: '#c3c3ca', paper: 0.84 }, DARK: Look = { color: '#2b2b30', bare: true, takes: 0 }
const LONG = 1.7, TOP = 0.945, SEATS = [0.4, -0.35], BACK = -0.24, HOP = 0.5
type V3 = [number, number, number]

function add(to: THREE.Object3D, geo: THREE.BufferGeometry, look: Look, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) { const m = solid(geo, look); m.position.set(...at); m.rotation.set(...turn); to.add(m); return m }
function group(to: THREE.Object3D, at: V3, turn: V3 = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...at); g.rotation.set(...turn); to.add(g); return g }

export class Bench {
  root = new THREE.Group(); seat = new THREE.Group(); bird = new THREE.Group()
  private body: THREE.Group; private head: THREE.Group; private leaf: THREE.Group
  private look = new Spring(0, 90, 13); private page = new Spring(0, 60, 11)
  private at = 0; private from = 0; private gone = 1

  constructor(spot: string) {
    const { seat, bird } = this; this.root.add(seat, bird)
    for (const x of [-0.62, 0.62]) {
      add(seat, pipe([[x, 0, 0.27], [x, 0.4, 0.23], [x, 0.4, -0.16], [x, 0.98, -0.3]], 0.034, 0.1, 14), WHITE); add(seat, pipe([[x, 0, -0.27], [x, 0.4, -0.18]], 0.034, 0.05, 14), WHITE)
      for (const z of [0.27, -0.27]) add(seat, drum(0.06, 0.02, 0.006, 28), GREY, [x, 0.01, z])
    }
    const plank = (h: number) => slab(rect(LONG, h, 0.02), 0.045, 6, 0.01)
    for (const z of [-0.09, 0.06, 0.21]) add(seat, plank(0.13).rotateX(-Math.PI / 2), WHITE, [0, 0.425, z])
    for (const [y, z] of [[0.68, -0.195], [0.87, -0.242]]) add(seat, plank(0.14), WHITE, [0, y, z], [-0.24, 0, 0])
    const paper = group(seat, [-0.44, 0.475, 0.07], [0, 0.22, 0]); add(paper, slab(rect(0.34, 0.27, 0.012), 0.022, 4, 0.004).rotateX(-Math.PI / 2), GREY)
    this.leaf = group(paper, [-0.17, 0.026, 0]); add(this.leaf, slab(rect(0.34, 0.27, 0.012), 0.01, 4, 0.002).rotateX(-Math.PI / 2), WHITE, [0.17, 0, 0])
    for (const [w, z] of [[0.24, -0.07], [0.24, -0.02], [0.15, 0.03]]) this.leaf.add(solid(sheet(rect(w, 0.022, 0.008)).rotateX(-Math.PI / 2).translate(0.05 + w / 2, 0.0112, z), { ...DEEP, flat: true, bare: true }))

    this.body = group(bird, [0, 0.13, 0]); const { body } = this, ball = (r: number, a: number, b: number, c: number) => new THREE.SphereGeometry(r, 40, 26).scale(a, b, c)
    add(body, ball(0.1, 1.35, 1, 0.92), WHITE); add(body, slab(rounded([[0.08, -0.035], [0.28, -0.022], [0.28, 0.022], [0.08, 0.035]], 0.008), 0.02, 4, 0.004).rotateX(-Math.PI / 2), GREY, [0, 0.015, 0])
    for (const z of [-1, 1]) add(body, ball(0.08, 1.35, 0.72, 0.28), GREY, [0.035, 0.01, z * 0.078])
    this.head = group(bird, [-0.115, 0.235, 0]); add(this.head, ball(0.07, 1, 1, 0.95), WHITE); add(this.head, new THREE.ConeGeometry(0.02, 0.062, 14).rotateZ(Math.PI / 2), { color: spot, casts: true }, [-0.09, -0.006, 0])
    for (const z of [-1, 1]) add(this.head, new THREE.SphereGeometry(0.0115, 14, 10), DARK, [-0.036, 0.016, z * 0.056])
    for (const z of [-0.03, 0.03]) add(bird, new THREE.CylinderGeometry(0.0065, 0.0065, 0.08, 8), { ...DEEP, bare: true }, [0.005, 0.035, z])
    this.pose(0, 0, 0)
  }
  hop() { if (this.gone < 1) return false; this.from = this.at; this.at = 1 - this.at; this.gone = 0; return true }
  pose(x: number, y: number, z: number, lean = 0) {
    const k = this.gone, e = k * k * (3 - 2 * k), up = Math.sin(k * Math.PI)
    this.bird.position.set(mix(SEATS[this.from], SEATS[this.at], e) + x, TOP + up * 0.22 + y, BACK + z); this.body.rotation.z = 0.32 - up * 0.3 + lean
  }
  step(dt: number, hover: boolean, calm: boolean) {
    this.look.to = this.page.to = hover ? 1 : 0; this.gone = calm ? 1 : Math.min(1, this.gone + dt / HOP)
    for (const s of [this.look, this.page]) if (calm) s.set(s.to); else s.step(dt)
    this.head.rotation.set(this.look.x * 0.2, this.look.x * 1.15, 0); this.leaf.rotation.z = clamp(this.page.x, 0, 1.2) * 0.42; this.pose(0, 0, 0)
    return this.gone < 1 || !this.look.still || !this.page.still
  }
}
