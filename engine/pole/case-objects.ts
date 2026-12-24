import * as THREE from 'three'
import { solid, slab, rect, rounded, drum, pipe, type Look } from './kit'
import { join } from './signal-join'
import { strap } from '../strap'

type V3 = [number, number, number]
type Build = (g: THREE.Group, spot: string) => void

const WHITE: Look = { takes: 0 }, GREY: Look = { color: '#dcdce0', paper: 0.93, takes: 0 }, DEEP: Look = { color: '#c3c3ca', paper: 0.84, takes: 0 }
const dot = (color: string): Look => ({ color, bare: true, takes: 0 })
const GAP = 0.014

function add(to: THREE.Object3D, geo: THREE.BufferGeometry, look: Look, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) { const m = solid(geo, look); m.position.set(...at); m.rotation.set(...turn); to.add(m); return m }
function group(to: THREE.Object3D, at: V3, turn: V3 = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...at); g.rotation.set(...turn); to.add(g); return g }
const plank = (w: number, h: number, d: number, r: number, bevel = 0.01) => slab(rect(w, h, r), d, 10, bevel)
const flat = (w: number, h: number, d: number, r: number) => slab(rect(w, d, r), h, 12, 0.012).rotateX(-Math.PI / 2)
const coin = (r: number, d: number) => drum(r, d, Math.min(0.012, d / 3), 56).rotateX(Math.PI / 2).translate(0, 0, d / 2)
const ball = (r: number) => new THREE.SphereGeometry(r, 40, 28)

const builds: Record<string, Build> = {
  rack(g, spot) {
    const r = group(g, [0, 0, 0], [0, -0.3, 0])
    add(r, plank(0.64, 0.98, 0.5, 0.04), WHITE, [0, 0.49, -0.25])
    add(r, join([0, 1, 2, 3].map(i => plank(0.5, 0.16, 0.03, 0.025).translate(0, 0.82 - i * 0.22, 0))), GREY, [0, 0, 0.25 + GAP])
    for (const x of [-0.25, 0.25]) add(r, pipe([[x, 0.95, 0.19], [x, 1.12, 0.12], [x, 1.12, -0.12], [x, 0.95, -0.19]], 0.028, 0.06, 12), WHITE)
    add(r, coin(0.026, 0.01), dot(spot), [0.19, 0.82, 0.296])
  },
  n8n(g, spot) {
    const e = group(g, [0, 0.38, 0], [-0.1, 0, 0])
    add(e, plank(1.1, 0.74, 0.1, 0.07), WHITE, [0, 0, -0.05])
    add(e, slab(rounded([[-0.51, 0.335], [0, -0.09], [0.51, 0.335]], [0.05, 0.07, 0.05]), 0.02, 10, 0.006), GREY, [0, 0, 0.05 + GAP])
    add(e, coin(0.05, 0.012), dot(spot), [0, 0.04, 0.088])
  },
  splat(g, spot) {
    const f = group(g, [0, 0.42, 0], [-0.1, 0, 0])
    add(f, plank(1, 0.82, 0.08, 0.07), WHITE, [0, 0, -0.08])
    add(f, plank(0.84, 0.66, 0.014, 0.03, 0.004), GREY, [0, 0, GAP])
    add(f, ball(0.23), WHITE, [0.08, -0.04, 0.09]); add(f, ball(0.12), WHITE, [-0.24, -0.15, 0.1]); add(f, ball(0.045), dot(spot), [0.31, 0.21, 0.05])
  },
  rackscreen(g, spot) {
    add(g, flat(1.02, 0.07, 0.34, 0.07), WHITE)
    add(g, plank(0.84, 0.36, 0.05, 0.02), GREY, [0, 0.23, -0.06])
    add(g, plank(1.18, 0.36, 0.07, 0.06), WHITE, [0, 0.44, 0])
    for (let i = 0; i < 4; i++) add(g, coin(0.105, 0.02), DEEP, [-0.4 + i * 0.267, 0.44, 0.07 + GAP])
    add(g, coin(0.036, 0.01), dot(spot), [-0.4, 0.44, 0.108])
  },
  chimney(g, spot) {
    add(g, flat(0.62, 0.17, 0.62, 0.13), WHITE)
    for (let i = 0; i < 4; i++) add(g, flat(0.56, 0.145, 0.56, 0.11), GREY, [0, 0.2 + i * 0.172, 0])
    add(g, flat(0.62, 0.11, 0.62, 0.13), WHITE, [0, 0.888, 0])
    add(g, drum(0.2, 0.02, 0.006, 56), DEEP, [0, 1.008 + GAP, 0])
    add(g, coin(0.026, 0.01), dot(spot), [0.17, 0.085, 0.316])
  },
  reader(g, spot) {
    for (const [turn, z] of [[0.34, -0.12], [-0.34, -0.06], [0, 0]] as const) {
      const c = group(g, [0, 0, z], [0, 0, turn]), top = !turn; add(c, plank(0.52, 0.76, 0.03, 0.07), top ? WHITE : GREY, [0, 0.62, 0]); if (!top) continue
      add(c, coin(0.055, 0.01), dot(spot), [0, 0.74, 0.034]); for (const [w, y] of [[0.28, 0.53], [0.18, 0.44]]) add(c, plank(w, 0.04, 0.01, 0.019, 0.003), { ...DEEP, bare: true }, [0, y, 0.034])
    }
  },
  watch(g, spot) {
    const w = group(g, [0, 0.5, 0], [-0.13, 0.12, 0]), R = 0.37, half = (y: number) => 0.18 + 0.07 * Math.max(0, Math.min(1, (0.5 - y) / 0.24)) ** 2
    const loop: [number, number][] = [[0.2, 0.2], [0.36, 0.17], [0.455, 0.08], [0.475, -0.05], [0.4, -0.19], [0.22, -0.265], [0, -0.28]]
    for (const s of [1, -1]) add(w, strap(loop.map(([y, z]) => [y * s, z]), half, () => 0.045), GREY)
    const turned = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), 72).rotateX(Math.PI / 2)
    add(w, turned([[0, 0.09], [0.3, 0.1], [0.355, 0.135], [R + 0.004, 0.19], [R + 0.004, 0.2], [0, 0.2]]), WHITE)
    const dome: [number, number][] = [[R - 0.008, 0.2 + GAP]]; for (let i = 0; i <= 26; i++) { const r = (R - 0.008) * Math.sin(((26 - i) / 26) * Math.PI / 2) ** 0.62; dome.push([r, 0.2 + GAP + 0.085 * Math.max(0, 1 - (r / (R - 0.008)) ** 2.8) ** 0.46]) }
    add(w, turned(dome), DEEP)
    add(w, drum(0.052, 0.045, 0.014, 40).rotateZ(Math.PI / 2), WHITE, [R + 0.038, 0, 0.165])
    add(w, coin(0.034, 0.01), dot(spot), [0, 0, 0.2 + GAP + 0.085])
  },
  book(g, spot) {
    const b = group(g, [0, 0.48, 0], [-0.08, 0, 0])
    add(b, plank(0.68, 0.87, 0.2, 0.02), GREY, [0.02, 0, -0.1])
    for (const z of [0.105, -0.145]) add(b, plank(0.76, 0.96, 0.04, 0.04), WHITE, [0, 0, z])
    add(b, plank(0.05, 0.955, 0.28, 0.02), WHITE, [-0.375, 0, -0.14])
    add(b, plank(0.3, 0.3, 0.02, 0.02), GREY, [0.02, 0.02, 0.145 + GAP])
    add(b, plank(0.06, 0.17, 0.008, 0.006, 0.002), dot(spot), [0.25, 0.395, 0.15])
  },
  key(g, spot) {
    const R = 0.23, half = 0.062, a = Math.asin(half / R), s = new THREE.Shape(), hole = new THREE.Path()
    s.absarc(0, 0, R, -Math.PI / 2 + a, Math.PI * 1.5 - a, false)
    for (const [x, y] of [[-half, -0.84], [-half + 0.04, -0.88], [half, -0.88], [half, -0.8], [0.19, -0.8], [0.19, -0.69], [half, -0.69], [half, -0.6], [0.15, -0.6], [0.15, -0.5], [half, -0.5]]) s.lineTo(x, y)
    s.closePath(); hole.absarc(0, 0.05, 0.075, 0, Math.PI * 2, true); s.holes.push(hole)
    for (const [turn, z, look] of [[-0.6, -0.11, GREY], [0.34, 0, WHITE]] as const) add(group(g, [0, 0.95, z], [0, 0, turn]), slab(s, 0.075, 20, 0.01).translate(0, -0.05, 0), look)
    add(g, coin(0.05, 0.2), { color: spot, takes: 0 }, [0, 0.95, -0.11])
  },
}

export function thing(name: string, spot: string) {
  if (!Object.hasOwn(builds, name)) return null
  const root = new THREE.Group(); builds[name](root, spot); return root
}
