import * as THREE from 'three'
import { solid, slab, sheet, rounded, inset, rect, drum, print, Spring, clamp, type Num, type Ctx } from './kit'
import { walker, stride, INK, PITCH } from './sign-walker'
import { toolCase } from './sign-case'
import { bolt, hanger, loop, word, lip, type Letters } from './sign-parts'
import type { Part, State } from './part'

export const FONT = '"Host Grotesk Variable", "Host Grotesk", sans-serif'
type P2 = [number, number]

export function plate(points: P2[], o: { r: number | number[]; rim: number; depth: number; focus: Num; px: number; art: (c: Ctx, w: number, h: number, face: Path2D) => void; takes?: number; shade?: number; holes?: THREE.Path[] }) {
  const root = new THREE.Group(), body = rounded(points, o.r); if (o.holes) body.holes.push(...o.holes)
  root.add(solid(slab(body, o.depth, 20).translate(0, 0, -o.depth), { focus: o.focus, casts: true, shade: o.shade }))
  const less = (r: number) => Math.max(0.005, r - o.rim)
  const small = inset(points, o.rim), shape = rounded(small, Array.isArray(o.r) ? o.r.map(less) : less(o.r)); if (o.holes) shape.holes.push(...o.holes)
  const geo = sheet(shape), b = geo.boundingBox!
  const w = (b.max.x - b.min.x) * 100, h = (b.max.y - b.min.y) * 100
  const face2d = new Path2D(); shape.getPoints(24).forEach((p, i) => (i ? face2d.lineTo(p.x * 100, -p.y * 100) : face2d.moveTo(p.x * 100, -p.y * 100))); face2d.closePath()
  const art = print(w, h, c => { c.translate(-b.min.x * 100, b.max.y * 100); o.art(c, w, h, face2d) }, o.px)
  const face = solid(geo.translate(0, 0, 0.002), { map: art.map, flat: true, bare: true, focus: o.focus, takes: o.takes ?? 1 })
  root.add(face)
  return { root, face, art, w, h }
}

export function clip(long: number, wide: number, deep: number, focus: Num) {
  return solid(slab(rect(long, wide, 0.012), deep + 0.05, 6, 0.006).translate(0, 0, -deep - 0.018), { focus, casts: true })
}

export function whenLettered(weight: number, ...arts: { redraw: () => void }[]) {
  const f = `${weight} 40px ${FONT}`
  if (!document.fonts.check(f)) document.fonts.load(f).then(() => arts.forEach(a => a.redraw()), () => {})
}

function pushes() {
  let on = false, last = Infinity
  return (s: State) => {
    const enter = !on && s.hover > 0.12, press = s.pressed < last && s.pressed < 0.2
    if (enter) on = true; else if (s.hover < 0.05) on = false
    last = s.pressed
    return { enter, press }
  }
}

export const BOARD = { x0: -1.165, x1: 0.63, y: -0.43, z: 0.045, half: 0.25, depth: 0.1 }

export function contact(k: { paint: [string, string] }, focus: Num, metal: Num): Part {
  const root = new THREE.Group(), own = new THREE.Group(), { x0, x1, y, z, half: ch, depth } = BOARD, neck = x0 + 0.235
  root.add(own)
  const p = plate([[x0, 0], [neck, -ch], [x1, -ch], [x1, ch], [neck, ch]], { r: [0.075, 0.07, 0.075, 0.075, 0.07], rim: 0.034, depth, focus, px: 8, shade: 0.55, art: (c, _w, _h, face) => {
    c.fillStyle = k.paint[0]; c.fillRect(-200, -100, 400, 200); lip(c, face, k.paint[1])
    const slope = 23.5 / 25, tip = x0 * 100 + 13, thick = 15.5, end = 15.6, v = new Path2D()
    v.moveTo(tip, 0); v.lineTo(tip + end * slope, -end); v.lineTo(tip + end * slope + thick, -end); v.lineTo(tip + thick, 0); v.lineTo(tip + end * slope + thick, end); v.lineTo(tip + end * slope, end); v.closePath()
    c.save(); c.translate(0.55, 0.8); c.fillStyle = k.paint[1]; c.fill(v); c.restore(); c.fillStyle = '#fff'; c.fill(v)
    word(c, 'Contact', x0 * 100 + 49.8, 0, { font: FONT, size: 33, weight: 560, track: -0.02, fill: '#fff', shade: k.paint[1] })
  } })
  p.root.position.set(0, y, z); own.add(p.root)
  whenLettered(560, p.art)
  for (const x of [-0.68, 0.38]) { const h = hanger(y + ch, z - depth / 2, depth, metal); h.position.x = x; own.add(h) }
  own.add(solid(drum(0.037, 0.05, 0.008).rotateZ(Math.PI / 2).translate(-1, 0, 0), { focus: metal, casts: true }))
  own.add(solid(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 24).rotateZ(Math.PI / 2).translate(-1.09, 0, 0), { focus: metal, casts: true }))
  own.add(solid(drum(0.041, 0.042, 0.009).rotateZ(Math.PI / 2).translate(-1.18, 0, 0), { focus: metal, casts: true }))

  const a = new Spring(0, 55, 6.5), push = pushes()
  return { root, hit: [own], step(dt, s) {
    if (s.calm) { a.set(0); root.rotation.x = 0; return }
    const { enter, press } = push(s), nudge = (root.userData.nudge as number | undefined) ?? 0
    root.userData.nudge = 0
    a.v = Math.min(a.v + (enter ? 0.95 : 0) + (press ? 1.5 : 0) + nudge, 1.6 - Math.max(0, a.x) * 6)
    a.to = s.wind * 0.028
    root.rotation.x = a.step(dt)
  } }
}

export function resend(focus: Num, metal: Num): Part {
  const root = new THREE.Group(), own = new THREE.Group(), w = 0.44, h = 0.135, depth = 0.08
  const pin = -BOARD.half - 0.018, long = 0.128, mid = BOARD.z - BOARD.depth / 2
  own.position.set(0, pin, mid); root.add(own)
  const links = new THREE.Group(), board = new THREE.Group(); own.add(links); links.add(board); board.position.y = -long + 0.034
  const ink = '#1d1d20', shade = '#0a0a0c'
  const p = plate([[-w, -h], [w, -h], [w, h], [-w, h]], { r: 0.055, rim: 0.024, depth, focus, px: 8, shade: 0.55, art: (c, _w, _h, face) => {
    c.fillStyle = ink; c.fillRect(-100, -50, 200, 100); lip(c, face, shade)
    word(c, 'Resend', 0, 0, { font: FONT, size: 20, weight: 560, track: -0.015, fill: '#fff', shade }, true)
  } })
  p.root.position.set(0, -0.018 - h, depth / 2); board.add(p.root)
  whenLettered(560, p.art)
  const eye = (to: THREE.Object3D, x: number, up: number) => {
    to.add(solid(drum(0.03, 0.014, 0.005).translate(x, up * 0.012, 0), { focus: metal, takes: 0 }))
    to.add(solid(new THREE.TorusGeometry(0.0165, 0.0065, 12, 28).rotateY(Math.PI / 2).translate(x, -up * 0.004, 0), { focus: metal, takes: 0 }))
  }
  for (const x of [-0.27, 0.27]) {
    const l = loop(0.076, long, 0.0105, metal); l.position.set(x, -long / 2 + 0.017, 0); links.add(l)
    eye(own, x, 1); eye(board, x, -1)
  }

  const b = new Spring(0, 80, 7), push = pushes()
  return { root, hit: [own], step(dt, s) {
    const above = root.parent?.rotation.x ?? 0
    if (s.calm) { b.set(0); links.rotation.x = board.rotation.x = 0; return }
    const { enter, press } = push(s)
    if ((enter || press) && root.parent) root.parent.userData.nudge = press ? 0.5 : 0.3
    b.v = Math.min(b.v + (enter ? 1.2 : 0) + (press ? 1.8 : 0), 1.9 - Math.max(0, b.x) * 6)
    b.to = above * 0.3 + s.wind * 0.03
    const lag = clamp(b.step(dt) - above, -0.2, 0.2)
    links.rotation.x = board.rotation.x = lag / 2
  } }
}

export function work(k: { paint: [string, string] }, focus: Num): Part {
  const root = new THREE.Group(), own = new THREE.Group(), pole = 0.185
  root.add(own)
  const hexagon: P2[] = [[-0.27, -0.56], [0.27, -0.56], [0.58, 0], [0.27, 0.56], [-0.27, 0.56], [-0.58, 0]]
  const paint = { ink: INK, paint: k.paint[0], deep: k.paint[1] }

  const field = new Path2D(); rounded(inset(hexagon, 0.078), 0.012).getPoints(8).forEach((q, i) => (i ? field.lineTo(q.x * 100, -q.y * 100) : field.moveTo(q.x * 100, -q.y * 100))); field.closePath()
  let pose = stride(0), shift = 0, empty = false, hand: P2 = [0, 0], shade: HTMLCanvasElement | undefined
  const p = plate(hexagon, { r: 0.09, rim: 0.034, depth: 0.12, focus, px: 8, art: (c, _w, _h, face) => {
    c.fillStyle = paint.paint; c.fillRect(-100, -100, 200, 200)
    c.save(); c.clip(field); c.fillStyle = paint.deep; c.beginPath()
    const run = (31 / 56) * 60, wide = 9.6, off = (((shift + 7.8) % PITCH) + PITCH) % PITCH
    for (let i = -8; i <= 8; i++) { const x = i * PITCH + off; c.moveTo(x - run, 60); c.lineTo(x - run + wide, 60); c.lineTo(x + run + wide, -60); c.lineTo(x + run, -60); c.closePath() }
    c.fill(); c.restore()
    hand = walker(c, pose, paint, { gap: 4, empty })
    if (!shade) { shade = document.createElement('canvas'); shade.width = c.canvas.width; shade.height = c.canvas.height; const d = shade.getContext('2d', { willReadFrequently: true })!; d.setTransform(c.getTransform()); lip(d, face, paint.deep) }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(shade, 0, 0); c.restore()
  } })
  own.add(p.root)

  const low = -0.785
  const n = plate([[-0.51, -0.15], [0.51, -0.15], [0.51, 0.15], [-0.51, 0.15]], { r: 0.05, rim: 0.026, depth: 0.12, focus, px: 8, art: (c, _w, _h, face) => {
    c.fillStyle = paint.paint; c.fillRect(-100, -50, 200, 100); lip(c, face, paint.deep)
    word(c, 'MY WORK', 0, 0, { font: FONT, size: 19.2, weight: 560, track: 0.004, space: 0.29, fill: INK, shade: paint.deep }, true)
  } })
  n.root.position.set(0, low, 0); own.add(n.root)
  whenLettered(560, n.art)

  for (const x of [-0.17, 0.17]) {
    own.add(solid(slab(rect(0.092, 0.142, 0.014), 0.154, 6, 0.006).translate(x, -0.5975, -0.137), { focus, casts: true }))
    const b = bolt(0.017, x > 0 ? 0.5 : 1.2, focus); b.position.set(x, -0.5975, 0.017); own.add(b)
  }
  own.add(solid(drum(pole + 0.014, 0.05, 0.01).translate(-0.122, -0.5975, -0.291), { focus, casts: true }))

  const kit = toolCase(k.paint, focus); root.add(kit.root)

  const LONG = 1.35, WAIT = 0.8, AIR = 0.9
  const swing = new Spring(pose.swing, 130, 9)
  let at = -1, rest = 0, still = false
  return { root, hit: [own], step(dt, s) {
    const jump = s.calm ? 1 : clamp(s.pressed / AIR)
    if (jump >= 1) kit.idle()
    if (s.calm) at = -1
    else if (at < 0) { rest -= dt; if (s.hover > 0.5 && rest <= 0) at = 0 } else { at += dt; if (at >= LONG) { at = -1; rest = WAIT } }
    if (s.hover < 0.1 && at < 0) rest = 0
    const u = at < 0 ? 0 : at / LONG, t = u - (Math.sin(Math.PI * 2 * u) / (Math.PI * 2)) * 0.75
    const fling = jump < 1 ? Math.sin(Math.PI * Math.min(1, jump * 1.15)) : 0
    if (at < 0 && jump >= 1 && swing.still) { if (still) return; still = true } else still = false
    pose = stride(t); shift = t * PITCH * 4
    pose.nearArm[0] -= fling * 0.55; pose.nearArm[1] -= fling * 0.75
    swing.to = pose.swing; if (s.calm) swing.set(pose.swing)
    pose.swing = swing.step(dt); empty = jump < 1
    p.art.redraw()
    if (jump < 1 || kit.root.visible) kit.jump(jump, hand[0] / 100, -hand[1] / 100, pose.swing)
  } }
}
