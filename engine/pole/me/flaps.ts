import * as THREE from 'three'
import { solid, slab, rect, print, sheet, type Num } from '../kit'
import { FONT, whenLettered } from '../signs'
import { diamond, TONE } from './diamond'
import type { Part, State } from '../part'

const WORDS = ['Silke', 'codes', 'hikes', 'flies'], W = 0.208, H = 0.33, GAP = 0.014, UP = 0.03, SPEED = 0.105, HOLD = 1.35
const ABC = 'abcdefghijklmnopqrstuvwxyz'

export function flaps(focus: Num): Part {
  const all = WORDS[0].length, wide = all * W + (all - 1) * GAP, hole = new THREE.Path(rect(wide + 0.05, H + 0.05, 0.03).getPoints(8).reverse().map(p => p.add(new THREE.Vector2(0, UP))))
  const { root, art } = diamond(focus, { holes: [hole], bolts: 'ends', art: c => {
    c.fillStyle = TONE.ink; c.textAlign = 'center'; c.font = `560 9.4px ${FONT}`; c.fillText('Software developer', 0, 31)
  } }), cards = new Map<string, ReturnType<typeof print>>()
  root.add(solid(sheet(rect(wide + 0.06, H + 0.06, 0.03)).translate(0, UP, -0.075), { color: '#1d1d21', flat: true, bare: true, focus, takes: 0 }))
  whenLettered(560, art)
  const letter = (l: string) => {
    let p = cards.get(l)
    if (!p) {
      p = print(W * 100, H * 100, (c, w, h) => {
        c.fillStyle = TONE.ink; c.beginPath(); c.roundRect(0, 0, w, h, 1.6); c.fill()
        const g = c.createLinearGradient(0, 0, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,.02)'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h / 2, [1.6, 1.6, 0, 0]); c.fill()
        c.fillStyle = '#f6f6f8'; c.textAlign = 'center'; c.font = `600 25.5px ${FONT}`; c.fillText(l, w / 2, h / 2 + 8.6)
        c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(0, h / 2 - 0.35, w, 0.7)
        for (const x of [0, w - 1.1]) { c.fillStyle = '#121215'; c.fillRect(x, h / 2 - 2.2, 1.1, 4.4) }
      }, 9)
      cards.set(l, p); whenLettered(600, p)
    }
    return p.map
  }
  for (const w of WORDS) for (const l of w) letter(l)
  const half = (up: boolean, back = false) => {
    const g = new THREE.PlaneGeometry(W, H / 2).translate(0, up ? H / 4 : -H / 4, 0), uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + (up ? 0.5 : 0))
    if (back) g.rotateX(Math.PI)
    return g
  }
  const slots = [...WORDS[0]].map((l, i) => {
    const g = new THREE.Group(), look = () => ({ map: letter(l), flat: true, bare: true, focus, takes: 0 }); g.position.set((i - (all - 1) / 2) * (W + GAP), UP, -0.045); root.add(g)
    const top = solid(half(true), look()), low = solid(half(false), look()), flap = new THREE.Group(), front = solid(half(true), look()), rear = solid(half(false, true), look())
    front.position.z = 0.0015; rear.position.z = -0.0015; flap.add(front, rear); flap.position.z = 0.004; g.add(top, low, flap); flap.visible = false
    const set = (m: THREE.Mesh, k: string) => { (m.material as THREE.ShaderMaterial).uniforms.uMap.value = letter(k) }
    const tint = (m: THREE.Mesh, v: number) => { ((m.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Vector3).setScalar(v) }
    return { now: l, line: [] as string[], u: 0, wait: 0, step(dt: number) {
      if (this.wait > 0) { this.wait -= dt; return }
      if (!this.line.length) { flap.visible = false; return }
      if (this.u === 0) { set(top, this.line[0]); set(low, this.now); set(front, this.now); set(rear, this.line[0]); flap.visible = true }
      this.u += dt / SPEED
      if (this.u >= 1) { this.now = this.line.shift()!; this.u = 0; set(top, this.now); set(low, this.now); flap.visible = false; return }
      const a = this.u * this.u * Math.PI; flap.rotation.x = a; tint(front, 1 - 0.55 * Math.sin(Math.min(a, Math.PI / 2))); tint(rear, 0.45 + 0.55 * Math.max(0, -Math.cos(a)))
      tint(low, 1 - 0.35 * this.u); if (this.u + dt / SPEED >= 1) tint(low, 1)
    }, say(k: string, late: number) {
      const last = this.line.length ? this.line[this.line.length - 1] : this.now; if (last === k) return
      const n = ABC.indexOf(k.toLowerCase()), between = [3, 2, 1].map(j => ABC[(n - j + 26) % 26]).filter(x => WORDS.some(w => w.includes(x))).slice(0, 2)
      this.line = [...(this.u ? this.line.slice(0, 1) : []), ...between, k]; this.wait = this.u ? 0 : late
    } }
  })
  let word = 0, clock = 0
  const say = (i: number) => { if (i !== word) { word = i; slots.forEach((s, k) => s.say(WORDS[i][k], k * 0.06)) } }
  return { root, step(dt: number, s: State) {
    if (s.calm) { say(0) } else if (s.hover > 0.3) { clock += dt; say((1 + Math.floor(clock / HOLD)) % WORDS.length) } else { clock = 0; say(0) }
    for (const k of slots) k.step(dt)
  } }
}
