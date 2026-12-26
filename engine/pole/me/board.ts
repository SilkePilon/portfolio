import * as THREE from 'three'
import { solid, slab, rect, print, drum, type Num } from '../kit'
import { FONT, plate, whenLettered } from '../signs'
import { lip } from '../sign-parts'
import { bolt } from './diamond'
import { AXIS, fitted } from './titles'
import type { Part, State } from '../part'

const W = 1.72, H = 1.22, INK = '#1d1d21', ORANGE = '#ff5f2b', COLS = 10, ROWS = 3
const SPEED = 0.085, REST = 6.5, HOT = 2.6
type Look = { w: number; h: number; card: string; size: number }

function letters(o: Look) {
  const made = new Map<string, ReturnType<typeof print>>()
  return (l: string) => {
    let p = made.get(l)
    if (!p) {
      p = print(o.w * 100, o.h * 100, (c, w, h) => {
        const r = Math.min(1.6, w * 0.09)
        c.fillStyle = o.card; c.beginPath(); c.roundRect(0, 0, w, h, r); c.fill()
        const g = c.createLinearGradient(0, 0, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,.03)'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h / 2, [r, r, 0, 0]); c.fill()
        c.fillStyle = '#f8f8fa'; c.textAlign = 'center'; c.font = `620 ${o.size}px ${FONT}`; c.fillText(l, w / 2, h / 2 + o.size * 0.355)
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, h / 2 - 0.28, w, 0.56)
      }, 10)
      made.set(l, p); whenLettered(620, p)
    }
    return p.map
  }
}

function cell(o: Look, letter: (l: string) => THREE.Texture, first: string, focus: Num) {
  const { w, h } = o, g = new THREE.Group()
  const half = (up: boolean, back = false) => {
    const p = new THREE.PlaneGeometry(w, h / 2).translate(0, up ? h / 4 : -h / 4, 0), uv = p.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + (up ? 0.5 : 0))
    return back ? p.rotateX(Math.PI) : p
  }
  const look = () => ({ map: letter(first), flat: true, bare: true, focus, takes: 0 })
  const top = solid(half(true), look()), low = solid(half(false), look()), flap = new THREE.Group(), front = solid(half(true), look()), rear = solid(half(false, true), look())
  front.position.z = 0.0015; rear.position.z = -0.0015; flap.add(front, rear); flap.position.z = 0.004; g.add(top, low, flap); flap.visible = false
  const set = (m: THREE.Mesh, k: string) => { (m.material as THREE.ShaderMaterial).uniforms.uMap.value = letter(k) }
  const tint = (m: THREE.Mesh, v: number) => { ((m.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Vector3).setScalar(v) }
  let now = first, line: string[] = [], u = 0, wait = 0
  return {
    g, get busy() { return line.length > 0 },
    say(k: string, late: number, through: string[]) { const last = line.length ? line[line.length - 1] : now; if (last === k && !through.length) return; line = [...(u ? line.slice(0, 1) : []), ...through, k]; if (!u) wait = late },
    flick(k: string) { if (!line.length) { line = [k, now]; wait = 0 } },
    step(dt: number) {
      if (wait > 0) { wait -= dt; return }
      if (!line.length) { flap.visible = false; return }
      if (u === 0) { set(top, line[0]); set(low, now); set(front, now); set(rear, line[0]); flap.visible = true }
      u += dt / SPEED
      if (u >= 1) { now = line.shift()!; u = 0; set(top, now); set(low, now); tint(low, 1); flap.visible = false; return }
      const a = u * u * Math.PI; flap.rotation.x = a; tint(front, 1 - 0.5 * Math.sin(Math.min(a, Math.PI / 2))); tint(rear, 0.5 + 0.5 * Math.max(0, -Math.cos(a))); tint(low, 1 - 0.35 * u)
    },
  }
}

export function board(focus: Num, lines: string[]): Part {
  const root = new THREE.Group(), big: Look = { w: 0.205, h: 0.3, card: ORANGE, size: 24 }, small: Look = { w: 0.139, h: 0.205, card: '#34343a', size: 16 }
  const p = plate([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], { r: 0.075, rim: 0.034, depth: 0.14, focus, px: 8, art: (c, _w, _h, face) => { c.fillStyle = INK; c.fillRect(-200, -200, 400, 400); lip(c, face, '#000') } })
  root.add(p.root)
  root.add(solid(slab(rect(W + 0.07, 0.24, 0.03), 0.04, 8, 0.01).rotateX(-Math.PI / 2).translate(0, H / 2 - 0.006, -0.035), { focus, casts: true }))
  for (const y of [-0.34, 0.34]) root.add(solid(drum(0.21, 0.07, 0.012).translate(AXIS[0], y, AXIS[1]), { focus, casts: true }))
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const b = bolt(focus, x * 0.6 + y * 0.3); b.scale.setScalar(0.62); b.position.set(x * (W / 2 - 0.066), y > 0 ? 0.49 : -H / 2 + 0.066, 0); root.add(b) }

  const bigs = letters(big), smalls = letters(small), left = -(COLS * small.w + (COLS - 1) * 0.012) / 2
  const head = [...'BLOG'].map((l, i) => { const k = cell(big, bigs, l, focus); k.g.position.set(left + big.w / 2 + i * (big.w + 0.014), 0.355, 0.012); root.add(k.g); return k })
  const texts = (lines.length ? lines : ['Blog']).map(l => fitted(l, COLS, ROWS)), at = (n: number) => texts[n]
  const spots: [number, number][] = [], text = at(0), all = [...text].map((l, i) => {
    const k = cell(small, smalls, l, focus), x = left + small.w / 2 + (i % COLS) * (small.w + 0.012), y = 0.062 - Math.floor(i / COLS) * (small.h + 0.02)
    k.g.position.set(x, y, 0.012); root.add(k.g); spots.push([x, y]); return k
  })
  const pool = [...new Set(texts.join('').replaceAll(' ', ''))], pick = (n: number) => pool[Math.abs(n * 7919) % pool.length]
  for (const l of pool) smalls(l); for (const l of 'READ') bigs(l)
  let n = 0, clock = 0, hot = false, seen = -1
  const next = () => { n = (n + 1) % texts.length; clock = 0; const to = at(n); all.forEach((k, i) => k.say(to[i], (i % COLS) * 0.028 + Math.floor(i / COLS) * 0.07, to[i] === ' ' ? [] : [pick(i + n * 3), pick(i * 5 + n)])) }
  const name = (w: string) => head.forEach((k, i) => k.say(w[i], i * 0.05, []))
  return { root, step(dt: number, s: State) {
    const on = s.hover > 0.3
    if (on !== hot) { hot = on; name(on ? 'READ' : 'BLOG'); if (on && !s.calm) next() }
    clock += dt; if (!s.calm && clock > (hot ? HOT : REST)) next()
    if (s.pointer && !s.calm) { const i = spots.findIndex(([x, y]) => Math.abs(s.pointer!.x - x) < small.w / 2 && Math.abs(s.pointer!.y - y) < small.h / 2); if (i !== seen && i >= 0) all[i].flick(pick(i + Math.floor(s.t * 10))); seen = i } else seen = -1
    for (const k of head) k.step(dt); for (const k of all) k.step(dt)
  } }
}
