'use client'
import * as THREE from 'three'
import { Scene, type Kit, type Piece } from './kit'
import { box2, clamp, extrude, rounded } from '@/engine/toon'
import { front, pixelWatch, type WatchKind } from './pixel-watch'

type C = CanvasRenderingContext2D
const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const BLUE = '#2f62ff', INK = '#17171a', ORANGE = '#ff8a2a', SOFT = '#b9d0ff', TILE = '#23242e', YELLOW = '#ffcf0a'
const flip = Math.PI / 2, TAU = Math.PI * 2

const ICON = {
  walk: 'M13.500 5.500c1.100 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.800 8.900L7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3C14.800 12 16.800 13 19 13v-2c-1.900 0-3.500-1-4.300-2.400l-1-1.600c-.4-.6-1-1-1.700-1-.3 0-.5.1-.8.1L6 8.300V13h2V9.600l1.800-.7',
  train: 'M12 2c-4 0-8 .5-8 4v9.500C4 17.430 5.570 19 7.500 19L6 20.500v.5h2.230l2-2H14l2 2h2v-.5L16.500 19c1.930 0 3.500-1.570 3.500-3.500V6c0-3.500-3.580-4-8-4zM7.500 17c-.83 0-1.500-.67-1.500-1.500S6.670 14 7.500 14s1.500.67 1.500 1.500S8.330 17 7.500 17zm3.500-7H6V6h5v4zm2 0V6h5v4h-5zm3.500 7c-.83 0-1.500-.67-1.500-1.500s.67-1.500 1.500-1.500 1.500.67 1.500 1.500-.67 1.500-1.500 1.500z',
  door: 'M14 6v15H3v-2h2V3h9v1h5v15h2v2h-4V6h-3zm-4 5v2h2v-2h-2z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
}
const text = (c: C, s: string, x: number, y: number, size: number, o: { w?: number; color?: string; a?: CanvasTextAlign } = {}) => { c.font = `${o.w ?? 600} ${size}px "Outfit Variable"`; c.fillStyle = o.color ?? '#fff'; c.textAlign = o.a ?? 'center'; c.fillText(s, x, y) }
const pill = (c: C, x: number, y: number, w: number, h: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
const icon = (c: C, d: string, x: number, y: number, size: number, color: string) => { c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24); c.fillStyle = color; c.fill(new Path2D(d), 'evenodd'); c.restore() }
type Theme = { card: string; soft: string; deep: string; pill: string }
const themes: Record<'blue' | 'green' | 'orange', Theme> = {
  blue: { card: BLUE, soft: '#c3d6ff', deep: '#1c3fb8', pill: '#d9ee8e' },
  green: { card: '#0b8f58', soft: '#b6f5d3', deep: '#075f3a', pill: '#8fe3ff' },
  orange: { card: '#c9500a', soft: '#ffdcc2', deep: '#8a3403', pill: '#ffcf0a' },
}
function count(c: C, th: Theme, o: { clock: string; title: string; head: string; m: number; of: number; big: string; unit: string; foot: string; sign: string; pill?: [string, string] }) {
  text(c, o.clock, 200, 50, 33, { w: 500 }); text(c, o.title, 200, 88, 31, { w: 700 })
  pill(c, 24, 103, 352, 190, 56, th.card)
  text(c, o.head, 200, 143, 31, { w: 500, color: th.soft })
  c.font = '700 104px "Outfit Variable"'; const wb = c.measureText(o.big).width; c.font = '600 34px "Outfit Variable"'; const wu = o.unit ? c.measureText(o.unit).width + 8 : 0
  const full = wb + wu + 26 + 84, x = 200 - full / 2
  text(c, o.big, x, 230, 104, { w: 700, a: 'left' }); if (o.unit) text(c, o.unit, x + wb + 8, 230, 34, { a: 'left', color: th.soft })
  const rx = x + wb + wu + 26 + 42, ry = 192
  c.lineWidth = 11; c.lineCap = 'round'; c.strokeStyle = th.deep; c.beginPath(); c.arc(rx, ry, 37, 0, TAU); c.stroke()
  if (o.m > 0.02) { c.strokeStyle = '#fff'; c.beginPath(); c.arc(rx, ry, 37, -flip, -flip + TAU * (o.m / o.of) * 0.9999); c.stroke() }
  icon(c, o.sign, rx, ry, 44, '#fff')
  text(c, o.foot, 200, 275, 32, { w: 500, color: th.soft })
  if (o.pill) { pill(c, 112, 304, 176, 62, 31, th.pill); icon(c, o.pill[1], 146, 335, 36, INK); text(c, o.pill[0], 170, 347, 34, { w: 700, a: 'left', color: INK }) }
}
const two = (n: number) => String(n).padStart(2, '0')
const today = (c: C, th: Theme, left: number, of = 23) => { const m = Math.ceil(left - 1e-6); count(c, th, { clock: `14:${two(30 - m)}`, title: 'Wednesday 23 Sep', head: m ? 'Next class in' : 'Learning team', m: left, of, big: m ? String(m) : 'Now', unit: m ? 'min' : '', foot: m ? 'Learning team, 14:30' : '14:30 to 15:30', sign: ICON.walk, pill: ['T3.06', ICON.door] }) }
const travel = (c: C, th: Theme) => {
  text(c, 'Leave in', 200, 78, 44, { w: 700 }); pill(c, 18, 100, 364, 176, 58, th.card)
  text(c, '12', 40, 231, 132, { w: 700, a: 'left' }); text(c, 'min', 186, 231, 48, { a: 'left', color: th.soft })
  c.lineWidth = 13; c.lineCap = 'round'; c.strokeStyle = th.deep; c.beginPath(); c.arc(322, 188, 38, 0, TAU); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.arc(322, 188, 38, -flip, -flip + TAU * 0.6); c.stroke(); icon(c, ICON.train, 322, 188, 46, '#fff')
  text(c, 'Train 16:41', 200, 332, 44, { w: 700 })
}
const row = (c: C, y: number, color: string, left: string, right: string, o: { sign?: string; inset?: number } = {}) => {
  const i = o.inset ?? 0, x = 24 + i, w = 352 - i * 2; pill(c, x, y, w, 80, 34, color)
  if (o.sign) { icon(c, o.sign, x + 42, y + 40, 50, '#fff'); text(c, left, x + 80, y + 53, 38, { w: 700, a: 'left' }) } else text(c, left, x + 22, y + 53, 38, { w: 700, a: 'left' })
  text(c, right, x + w - 24, y + 53, 38, { w: o.sign ? 700 : 600, a: 'right' })
}
const day = (c: C, th: Theme) => { text(c, 'Today', 200, 66, 40, { w: 700 }); row(c, 92, TILE, '08:30', 'T4.03', { inset: 14 }); row(c, 180, th.card, '11:30', 'T4.03'); row(c, 268, TILE, '14:30', 'T3.06', { inset: 22 }) }
const legs = (c: C, th: Theme) => { text(c, 'Going home', 200, 66, 40, { w: 700 }); row(c, 92, TILE, 'Walk', '16:32', { sign: ICON.walk, inset: 14 }); row(c, 180, th.card, 'Train', '16:41', { sign: ICON.train }); row(c, 268, TILE, 'Home', '17:38', { sign: ICON.home, inset: 22 }) }

function clock(k: Kit, map: THREE.Texture, kind: WatchKind, o: { flat?: boolean; parent?: THREE.Object3D } = {}) {
  const g = new THREE.Group(), mm = new THREE.Group(); mm.scale.setScalar(100 / 22.5); g.add(mm); (o.parent ?? k.scene).add(g)
  pixelWatch(k, mm, map, kind, o); return g
}

const wrist = (k: Kit) => {
  const face = front(c => today(c, themes.blue, 23), 3.4), g = clock(k, face.map, 'lemongrass')
  return (t: number) => {
    const w = (t / 6) * TAU, left = 23 * (1 - ease((t - 0.35) / 3.5)), up = ease((t - 4.75) / 0.8)
    face.redraw(c => {
      c.save(); c.translate(0, -400 * up); today(c, themes.blue, left); c.restore()
      if (up > 0) { c.save(); c.translate(0, 400 * (1 - up)); today(c, themes.blue, 23); c.restore() }
    }, Math.cos(w) * 0.09)
    const buzz = t > 3.85 && t < 4.5 ? Math.sin((t - 3.85) * 46) * 0.018 * Math.sin(((t - 3.85) / 0.65) * Math.PI) : 0
    g.scale.setScalar(2.72); g.rotation.set(-0.2 + Math.sin(w) * 0.035, -0.4 + Math.cos(w) * 0.07, 0.17 + buzz); g.position.set(-22, -6, 0)
  }
}

const ride = (k: Kit) => {
  const { scene, add } = k, w = new THREE.Group(); scene.add(w); w.rotation.set(-0.76, 0, 0); w.position.set(0, -14, 0); w.scale.setScalar(2.16)
  const turned = new THREE.Group(); turned.rotation.z = flip - 0.34; w.add(turned)
  const g = clock(k, front(c => { c.translate(200, 200); c.rotate(flip - 0.34); c.translate(-200, -200); travel(c, themes.blue) }, 3.4, flip - 0.34).map, 'iris', { flat: true, parent: turned }); void g
  const R = 131
  const bed = new THREE.RingGeometry(R - 17, R + 17, 120); add(bed, { color: '#fff', shade: 0.05 }, [0, 0, 7], [0, 0, 0], w)
  add(new THREE.CylinderGeometry(R + 17, R + 17, 22, 120, 1, true), { color: '#fff', shade: 0.16 }, [0, 0, -4], [flip, 0, 0], w)
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; add(new THREE.BoxGeometry(25, 5, 1.4), { color: '#b98a5e', shade: 0.1, noInk: true }, [Math.cos(a) * R, Math.sin(a) * R, 7.8], [0, 0, a], w) }
  for (const r of [R - 8, R + 8]) add(new THREE.TorusGeometry(r, 1.5, 8, 140), { color: '#6f727e', shade: 0.2, noInk: true }, [0, 0, 9], [0, 0, 0], w)
  const cars = [0, 1, 2].map(i => {
    const c = new THREE.Group(); w.add(c); const front = i === 0, L = 42
    const side = rounded(front ? [[-L / 2, 0], [L / 2 + 4, 0], [L / 2 + 2, 12], [L / 2 - 9, 25], [-L / 2, 25]] : [[-L / 2, 0], [L / 2, 0], [L / 2, 25], [-L / 2, 25]], front ? [3, 4, 5, 6, 3] : 3)
    const b = extrude(side, 18, 8, 2); b.translate(0, 0, -11 + 2); b.rotateX(flip); add(b, { color: '#ea2a1f', shade: 0.2 }, [0, 0, 5], [0, 0, 0], c)
    add(extrude(box2(L - 4, 13, 3), 2, 6), { color: '#ffffff', shade: 0.12 }, [front ? -4 : 0, 0, 29.6], [0, 0, 0], c)
    for (const s of [-1, 1]) for (const x of front ? [-13, -1] : [-13, 0, 13]) add(new THREE.BoxGeometry(9, 1, 8), { color: '#ffe7a6', shade: 0, glow: 1 }, [x, s * 11.2, 20], [0, 0, 0], c)
    if (front) for (const s of [-1, 1]) add(new THREE.BoxGeometry(8, 1, 8), { color: '#2a3350', shade: 0 }, [11, s * 11.2, 18], [0, 0, 0], c)
    for (const s of [-1, 1]) for (const x of [-12, 12]) add(new THREE.CylinderGeometry(4.6, 4.6, 2, 18), { color: '#33333c', shade: 0.2 }, [x, s * 9.5, 4], [0, 0, 0], c)
    return c
  })
  const stand = (x: number, y: number) => { const s = new THREE.Group(); s.position.set(x, y, -4); s.rotation.x = flip; w.add(s); return s }
  const dirX = Math.cos(-0.34), dirY = Math.sin(-0.34)
  const campus = stand(-dirX * 206, -dirY * 206 + 6), home = stand(dirX * 193, dirY * 193 + 12); campus.rotation.order = home.rotation.order = 'XYZ'; campus.rotateY(0.35); home.rotateY(-0.4); campus.scale.setScalar(1.12); home.scale.setScalar(1.12)
  add(new THREE.BoxGeometry(62, 62, 46), { color: '#ffffff', shade: 0.07 }, [0, 31, 0], [0, 0, 0], campus); add(new THREE.BoxGeometry(66, 5, 50), { color: '#33333c', shade: 0.2 }, [0, 64, 0], [0, 0, 0], campus)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if (r || (i !== 1 && i !== 2)) add(new THREE.BoxGeometry(9, 10, 1), { color: '#7cc8ff', shade: 0 }, [-21 + i * 14, 13 + r * 17, 23.6], [0, 0, 0], campus)
  add(new THREE.BoxGeometry(20, 17, 1), { color: '#ffcf0a', shade: 0 }, [0, 8.500, 23.6], [0, 0, 0], campus)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(1, 10, 8), { color: '#7cc8ff', shade: 0 }, [31.6, 13 + r * 17, -13 + i * 13], [0, 0, 0], campus)
  add(new THREE.BoxGeometry(48, 34, 42), { color: '#fff4d6', shade: 0.16 }, [0, 17, 0], [0, 0, 0], home)
  const roof = extrude(rounded([[-31, 0], [31, 0], [0, 30]], 2), 50, 6); roof.translate(0, 0, -25); add(roof, { color: '#ff7a1a', shade: 0.2 }, [0, 33, 0], [0, 0, 0], home); add(new THREE.BoxGeometry(8, 20, 8), { color: '#ea2a1f', shade: 0.2 }, [15, 56, -8], [0, 0, 0], home)
  add(new THREE.BoxGeometry(12, 20, 1), { color: '#2b4dff', shade: 0 }, [-9, 10, 21.600], [0, 0, 0], home); add(new THREE.BoxGeometry(12, 12, 1), { color: '#7cc8ff', shade: 0 }, [11, 18, 21.600], [0, 0, 0], home)
  return (t: number) => { cars.forEach((c, i) => { const a = -(t / 6) * TAU - 1.9 + i * 0.37; c.position.set(Math.cos(a) * R, Math.sin(a) * R, 5); c.rotation.z = a - flip }) }
}

const trio = (k: Kit) => {
  const looks: [Theme, WatchKind, (c: C, th: Theme) => void, number, number][] = [[themes.blue, 'iris', day, -392, -20], [themes.green, 'lemongrass', (c, th) => today(c, th, 16, 23), 0, 20], [themes.orange, 'obsidian', legs, 392, -20]]
  looks.forEach(([th, kind, draw, x, y], i) => { const g = clock(k, front(c => draw(c, th), 3).map, kind, { flat: true }); g.scale.setScalar(1.68); g.position.set(x - 10, y, i === 1 ? 70 : 0); g.rotation.set(0.05, 0, [-0.1, 0.06, -0.08][i]) })
}

const week = (k: Kit) => {
  const g = clock(k, front(c => {
    text(c, 'Week 39', 200, 68, 36, { w: 700 })
    text(c, 'Monday', 50, 122, 25, { w: 700, a: 'left' }); text(c, 'No classes', 272, 122, 19, { w: 500, a: 'right', color: '#a9aab8' })
    c.strokeStyle = '#3a3b47'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(38, 142); c.lineTo(362, 142); c.stroke()
    text(c, 'Tuesday', 30, 182, 25, { w: 700, a: 'left' }); icon(c, ICON.train, 42, 205, 25, ORANGE); text(c, 'Leave home 07:12', 61, 212, 21, { a: 'left', color: ORANGE })
    pill(c, 18, 230, 364, 74, 28, BLUE); text(c, '08:30', 42, 277, 30, { w: 700, a: 'left' }); text(c, 'BC1 1.1a', 142, 263, 23, { w: 700, a: 'left' }); text(c, 'T4.03', 142, 290, 20, { w: 500, a: 'left', color: SOFT })
    pill(c, 60, 313, 280, 74, 28, TILE); text(c, '14:30', 80, 350, 26, { w: 700, a: 'left' }); text(c, 'T3.06', 170, 350, 21, { w: 500, a: 'left', color: '#c5c6d2' })
  }, 5).map, 'obsidian'); g.scale.setScalar(4.3); g.position.set(140, -38, 0); g.rotation.set(0.02, 0, 0)
}

export const pieces: Piece[] = [
  {
    id: 'wrist', w: 760, loop: 6, poster: 1.6, alt: 'A Google Pixel Watch on a lemongrass green band counts down the minutes to the next class, in room T3.06',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: BLUE }}><Scene w={760} t={t} build={wrist} /></div>,
  },
  {
    id: 'ride', w: 1080, loop: 6, poster: 0, alt: 'A toy train rides around a Google Pixel Watch, between the campus and home. The screen says to leave in 12 minutes for the 16:41 train',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#ffe0c4' }}><Scene w={1080} t={t} build={ride} /></div>,
  },
  {
    id: 'week', w: 620, alt: 'Close-up of the week screen on a black Google Pixel Watch: no classes on Monday, and on Tuesday leave home at 07:12 for the class of 08:30 in T4.03',
    View: () => <div style={{ position: 'absolute', inset: 0, background: YELLOW }}><Scene w={620} build={week} /></div>,
  },
  {
    id: 'trio', w: 1180, alt: 'Three Google Pixel Watches side by side: classes of today, minutes to the next class and the way home, each in its own case and band',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#d3e1ff' }}><Scene w={1180} build={trio} /></div>,
  },
]
