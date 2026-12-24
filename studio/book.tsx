'use client'
import * as THREE from 'three'
import type { CSSProperties, ReactNode } from 'react'
import { Scene, type Kit, type Piece } from './kit'
import { canvasMap, clamp, newId, pipe } from '@/engine/toon'

type P3 = [number, number, number]
const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const TAU = Math.PI * 2, INK = '#17171c'
const GRASS = '#57d9a0', GRASS2 = '#6fe3b0', LEAF = '#1fa56b', DIRT = '#9a6240', DIRT2 = '#84502f', WOOD = '#7a4a2b', PLANK = '#d9a066', CREAM = '#f7e8c6'
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
const cube = (k: Kit, size: P3, color: string, at: P3, parent: THREE.Object3D, o: { id?: number; shade?: number; turn?: P3 } = {}) => k.add(new THREE.BoxGeometry(...size), { color, shade: o.shade ?? 0.18, id: o.id }, at, o.turn, parent)

function bot(k: Kit, parent: THREE.Object3D) {
  const g = new THREE.Group(); parent.add(g)
  const body = new THREE.Group(); body.position.y = 22; g.add(body)
  cube(k, [40, 34, 28], '#ffffff', [0, 17, 0], body); cube(k, [20, 14, 2], '#ff7a1a', [0, 17, 14.6], body, { shade: 0 }); cube(k, [26, 24, 9], '#2b4dff', [0, 18, -18], body)
  const head = new THREE.Group(); head.position.y = 37; body.add(head)
  cube(k, [52, 40, 42], '#ffffff', [0, 21, 0], head); cube(k, [42, 26, 2], INK, [0, 20, 21.6], head, { shade: 0 })
  for (const x of [-10, 10]) cube(k, [7, 11, 1.4], GRASS, [x, 21, 23], head, { shade: 0 })
  cube(k, [4, 14, 4], '#8f919c', [0, 48, 0], head); cube(k, [11, 11, 11], '#ff7a1a', [0, 59, 0], head)
  for (const x of [-29, 29]) cube(k, [6, 14, 14], '#ff7a1a', [x, 20, 0], head)
  const limb = (x: number, y: number, w: number, h: number, color: string, foot: string) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); cube(k, [w, h, w], color, [0, -h / 2, 0], p); cube(k, [w + 2, 8, w + 2], foot, [0, -h + 2, 0], p); return p }
  const L = limb(-11, 2, 13, 22, '#c9cbd4', INK), R = limb(11, 2, 13, 22, '#c9cbd4', INK), A = limb(-27, 30, 12, 28, '#ffffff', '#ff7a1a'), B = limb(27, 30, 12, 28, '#ffffff', '#ff7a1a')
  return { g, body, head, L, R, A, B }
}
function tree(k: Kit, parent: THREE.Object3D, at: P3, s = 1) {
  const g = new THREE.Group(); g.position.set(...at); g.scale.setScalar(s); parent.add(g); const id = newId()
  cube(k, [24, 74, 24], WOOD, [0, 37, 0], g); cube(k, [84, 40, 84], LEAF, [0, 92, 0], g, { id }); cube(k, [56, 30, 56], LEAF, [0, 127, 0], g, { id })
  return g
}

type Card = { title: string; note?: string; fields?: [string, string][]; by?: string }
const HOST = '"Host Grotesk Variable"'
const sign = (title: string, w: number, h: number, size: number, on = false) => canvasMap(w, h, c => {
  c.fillStyle = on ? GRASS : INK; c.fillRect(0, 0, w, h); c.fillStyle = on ? INK : '#fff'; c.font = `700 ${size}px ${HOST}`; c.textBaseline = 'middle'; c.fillText(title, h * 0.3, h * 0.53)
}, 4).map
function plate(k: Kit, parent: THREE.Object3D, title: string, w: number, h = 58, size = 32) {
  const g = new THREE.Group(); parent.add(g); const d = 16
  cube(k, [w, h, d], '#ffffff', [0, 0, 0], g, { shade: 0.16 })
  k.add(new THREE.PlaneGeometry(w - 6, h - 6), { map: sign(title, w - 6, h - 6, size), glow: 1, shade: 0, noInk: true }, [0, 0, d / 2 + 0.5], [0, 0, 0], g)
  const q = h * 0.31, ports = [-1, 1].map(s => cube(k, [q, q, q + 4], '#c9cbd4', [s * w / 2, 0, 0], g, { shade: 0.16 }))
  const glow = k.add(new THREE.PlaneGeometry(w - 6, h - 6), { map: sign(title, w - 6, h - 6, size, true), glow: 1, shade: 0, noInk: true }, [0, 0, d / 2 + 1], [0, 0, 0], g); glow.visible = false
  return { g, ports, glow }
}

const STEP = 322, SPAN = STEP * 3
const walk = (k: Kit) => {
  const root = new THREE.Group(); k.scene.add(root); root.rotation.set(0.24, -0.4, 0); root.scale.setScalar(1.86); root.position.set(-150, -186, 0)
  const world = new THREE.Group(); root.add(world)
  const rnd = seeded(5), U = 46, gid = [newId(), newId()], N = SPAN / U
  const cells: { x: number; z: number; h: number; c: string }[] = []
  for (let i = 0; i < N; i++) for (let j = -3; j <= 2; j++) { const back = j <= -2, h = back && rnd() < 0.42 ? 1 : 0; cells.push({ x: i * U, z: j * U, h, c: rnd() < 0.35 ? GRASS2 : GRASS }) }
  const rep = [-1, 0, 1, 2]
  const inst = (list: { x: number; y: number; z: number; w: number; h: number }[], color: string, id: number) => {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
    for (const b of list) { const g = new THREE.BoxGeometry(b.w, b.h, b.w), o = pos.length / 3; g.translate(b.x, b.y, b.z); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); idx.push(...[...g.index!.array].map(v => v + o)) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    return k.add(g, { color, shade: 0.2, id }, [0, 0, 0], [0, 0, 0], world)
  }
  const all = rep.flatMap(r => cells.map(c => ({ ...c, x: c.x + r * SPAN })))
  inst(all.filter(c => c.c === GRASS).map(c => ({ x: c.x, y: -9 + c.h * U, z: c.z, w: U, h: 18 })), GRASS, gid[0]); inst(all.filter(c => c.c === GRASS2).map(c => ({ x: c.x, y: -9 + c.h * U, z: c.z, w: U, h: 18 })), GRASS2, gid[1])
  inst(all.map((c, i) => ({ x: c.x, y: -18 - 30 + c.h * U * 0.5 - (i % 3) * 0, z: c.z, w: U - 0.4, h: 60 + c.h * U })), DIRT, newId())
  inst(all.filter((_, i) => i % 5 === 2).map(c => ({ x: c.x, y: -46, z: c.z, w: U + 0.8, h: 22 })), DIRT2, newId())
  const names: [string, number][] = [['Mine', 134], ['Craft item', 222], ['Drop item', 218]]
  const props = rep.flatMap(r => names.map(([name, w], i) => {
    const x = r * SPAN + i * STEP, n = plate(k, world, name, w); n.g.position.set(x + 24, 196, 0)
    const next = names[(i + 1) % 3][1]
    k.add(pipe([[x + 24 + w / 2 + 8, 196, 0], [x + 24 + STEP / 2, 196, 0], [x + 24 + STEP - next / 2 - 8, 196, 0]], 5, 10), { color: '#17171c', shade: 0.3 }, [0, 0, 0], [0, 0, 0], world)
    return { ...n, i, x }
  }))
  const trees = rep.map(r => { const g = new THREE.Group(); g.position.set(r * SPAN + 96, 0, -62); world.add(g); const id = newId(); const top = new THREE.Group(); g.add(top); const logs = [0, 1].map(i => cube(k, [36, 36, 36], WOOD, [0, 18 + i * 36, 0], g)); cube(k, [96, 40, 84], LEAF, [0, 92, 0], top, { id }); cube(k, [58, 30, 54], LEAF, [0, 127, 0], top, { id }); return { g, top, logs } })
  for (const r of rep) { tree(k, world, [r * SPAN + STEP * 1.5, 0, -110], 1.1); tree(k, world, [r * SPAN + STEP * 2.55, U, -118], 0.9) }
  const tables = rep.map(r => { const g = new THREE.Group(); g.position.set(r * SPAN + STEP + 74, 0, 58); world.add(g); cube(k, [44, 34, 44], PLANK, [0, 17, 0], g); cube(k, [48, 10, 48], WOOD, [0, 39, 0], g); for (const x of [-11, 11]) for (const z of [-11, 11]) cube(k, [16, 2, 16], CREAM, [x, 44.6, z], g, { shade: 0.05 }); return g })
  const drops = rep.map(r => { const g = new THREE.Group(); g.position.set(r * SPAN + STEP * 2 + 74, 0, 62); world.add(g); const c = new THREE.Group(); g.add(c); cube(k, [30, 23, 30], PLANK, [0, 11.5, 0], c); cube(k, [33, 8, 33], WOOD, [0, 26, 0], c); return c })
  const b = bot(k, root); b.g.rotation.y = 1.02; b.g.scale.setScalar(1.06)
  return (t: number) => {
    const s = (t / 6) * 3, n = Math.floor(s), f = s - n, go = ease(f / 0.52), x = (n + go) * STEP, walking = f < 0.52 ? Math.sin((f / 0.52) * Math.PI) : 0, w = f > 0.52 ? (f - 0.52) / 0.48 : 0
    world.position.x = -x
    const leg = Math.sin((go) * TAU * 3) * walking * 0.8
    b.L.rotation.x = leg; b.R.rotation.x = -leg; b.A.rotation.x = -leg * 0.8; b.body.position.y = 22 + Math.abs(Math.sin(go * TAU * 3)) * walking * 5
    const hit = w > 0 ? Math.sin(clamp(w / 0.75) * TAU * 2) : 0
    b.B.rotation.x = leg * 0.8 - (w > 0 ? Math.sin(clamp(w / 0.8) * Math.PI) * 1.5 + hit * 0.35 : 0); b.head.rotation.x = w > 0 ? Math.sin(w * Math.PI) * 0.12 : 0
    props.forEach(p => { p.glow.visible = false })
    rep.forEach((r, i) => {
      const at = (j: number) => { const a = r * 3 + j; return a <= n ? 1 : a === n + 1 ? w : 0 }
      const m = at(0), c = at(1), d = at(2), took = ease((m - 0.42) / 0.36)
      const log = trees[i].logs[0]; log.visible = took < 1; log.position.set(-96 * took, 18 + Math.sin(took * Math.PI) * 50 + took * 30, 62 * took); log.scale.setScalar(1 - took * 0.7)
      trees[i].top.position.y = -36 * ease((m - 0.5) / 0.26); trees[i].logs[1].position.y = 54 - 36 * ease((m - 0.5) / 0.26)
      tables[i].scale.setScalar(Math.max(0.001, c <= 0.3 ? 0.001 : ease((c - 0.3) / 0.4))); tables[i].visible = c > 0.3
      drops[i].visible = d > 0.25; drops[i].position.y = Math.max(0, Math.sin(clamp((d - 0.25) / 0.6) * Math.PI) * 46); drops[i].rotation.y = d * 2
      for (const p of props) if (p.x === r * SPAN + p.i * STEP) { const v = at(p.i); if (v > 0 && v < 1) p.glow.visible = true }
    })
  }
}

const W = ({ children, style }: { children?: ReactNode; style?: CSSProperties }) => <div style={{ position: 'absolute', ...style }}>{children}</div>
function Node({ x, y, w, title, note, fields = [], by, k = 1, tint = '#fff' }: Card & { x: number; y: number; w: number; k?: number; tint?: string }) {
  return <div style={{ position: 'absolute', left: x, top: y, width: w, fontFamily: HOST, color: '#fff', background: INK, borderRadius: 26 * k, border: '9px solid #fff', boxShadow: '0 0 0 3px #a8a8b0', boxSizing: 'border-box' }}>
    <div style={{ padding: `${26 * k}px ${32 * k}px ${28 * k}px` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: 48 * k, lineHeight: 1.1, letterSpacing: '-0.015em', color: tint }}>{title}<span style={{ width: 54 * k, height: 54 * k, borderRadius: 14 * k, background: '#a3262a', display: 'grid', placeItems: 'center', flex: 'none' }}><svg width={26 * k} height={26 * k} viewBox="0 0 24 24" stroke="#fff" strokeWidth={3.4} strokeLinecap="round"><path d="M4 4 L20 20 M20 4 L4 20" /></svg></span></div>
      {note && <div style={{ fontWeight: 500, fontSize: 32 * k, lineHeight: 1.25, color: '#b4b5c0', marginTop: 12 * k }}>{note}</div>}
      {fields.map(([a, b]) => <div key={a} style={{ marginTop: 20 * k }}><div style={{ fontWeight: 500, fontSize: 31 * k, marginBottom: 8 * k }}>{a}</div><div style={{ height: 70 * k, borderRadius: 16 * k, border: '3px solid #4a4b57', background: '#23232a', display: 'flex', alignItems: 'center', padding: `0 ${20 * k}px`, fontWeight: 700, fontSize: 38 * k, color: GRASS }}>{b}</div></div>)}
    </div>
    {by && <div style={{ borderTop: '3px solid #3a3b46', padding: `${16 * k}px ${32 * k}px ${20 * k}px`, fontWeight: 500, fontSize: 31 * k, color: '#b4b5c0' }}>by <span style={{ textDecoration: 'underline', textUnderlineOffset: 6 }}>{by}</span></div>}
  </div>
}
const Port = ({ x, y }: { x: number; y: number }) => <rect x={x - 21} y={y - 21} width={42} height={42} rx={13} fill="#c3c5cf" stroke="#85868f" strokeWidth={3} />
const wire = (x: number, y: number, X: number, Y: number) => `M${x} ${y} C${x + (X - x) * 0.55} ${y} ${X - (X - x) * 0.55} ${Y} ${X} ${Y}`

const open = (k: Kit) => {
  const g = new THREE.Group(); k.scene.add(g); g.rotation.set(0.67, -0.34, 0); g.scale.setScalar(1.98); g.position.set(2, -82, 0)
  const half = (s: number) => {
    const p = new THREE.Group(); p.rotation.z = s * 0.1; g.add(p)
    cube(k, [152, 9, 204], WOOD, [s * 77, 0, 0], p); cube(k, [140, 20, 188], CREAM, [s * 71, 14, 0], p, { shade: 0.12 })
    for (const y of [9, 14, 19]) cube(k, [140.6, 1, 188.6], '#d8c49a', [s * 71, y, 0], p, { shade: 0.1 })
    return p
  }
  const L = half(-1), R = half(1); cube(k, [18, 8, 200], WOOD, [0, -2, 0], g)
  const id = newId(), id2 = newId(), rnd = seeded(9), u = 23
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const hill = i < 2 && j < 3 ? 1 : 0; if (j === 6 && i > 2) continue; const top = rnd() < 0.4; cube(k, [u, 9, u], top ? GRASS2 : GRASS, [-122 + i * u, 33 + hill * u, -70 + j * u], L, { id: top ? id2 : id }); cube(k, [u - 0.4, 6 + hill * u, u - 0.4], DIRT, [-122 + i * u, 26 + hill * u / 2, -70 + j * u], L) }
  tree(k, L, [-111, 60, -58], 0.6); const b = bot(k, L); b.g.position.set(-56, 37, 16); b.g.rotation.y = 0.42; b.g.scale.setScalar(0.86); b.B.rotation.z = 2.35
  const nodes: [string, number, number, number, boolean][] = [['Mine', 78, 58, -62, false], ['Craft item', 116, 74, 2, true], ['Drop item', 114, 74, 66, false]]
  nodes.forEach(([n, w, x, z, on]) => { const p = plate(k, R, n, w, 34, 20); p.glow.visible = on; p.g.position.set(x, 42, z); p.g.rotation.x = -0.32 })
  for (const i of [0, 1]) { const [, w, x, z] = nodes[i], [, w2, x2, z2] = nodes[i + 1], a = x + w / 2 + 6, c = x2 - w2 / 2 - 6, m = (z + z2) / 2 + 4; k.add(pipe([[a, 40, z], [a + 12, 40, z], [a + 12, 29, m], [c - 4, 29, m], [c - 4, 40, z2], [c, 40, z2]], 3.6, 9), { color: '#2b4dff', shade: 0.2 }, [0, 0, 0], [0, 0, 0], R) }
}

const LINE = 'Drop a specified amount of an item'
const Say = ({ t }: { t: number }) => {
  const typed = Math.round(LINE.length * clamp((t - 0.35) / 1.55)), press = clamp(1 - Math.abs(t - 2.25) / 0.14), make = ease((t - 2.4) / 0.55), gone = ease((t - 5.2) / 0.55), on = make * (1 - gone)
  const shown = t > 5.2 ? '' : LINE.slice(0, typed)
  return <div style={{ position: 'absolute', inset: 0, background: '#ffcf0a', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 56, top: 178 - on * 152, width: 800, fontFamily: HOST }}>
      <div style={{ background: '#fff', borderRadius: 30, boxShadow: '0 0 0 3px #a8a8b0', position: 'relative', zIndex: 2, padding: '26px 34px 30px', height: 118, boxSizing: 'content-box' }}>
        <div style={{ fontSize: 30, fontWeight: 500, color: '#6d6e78' }}>Prompt</div>
        <div style={{ fontSize: 44, fontWeight: 700, color: INK, marginTop: 14, letterSpacing: '-0.015em', whiteSpace: 'nowrap', height: 56, display: 'flex', alignItems: 'center' }}>{shown}{(t < 2.3 || t > 5.2) && <i style={{ width: 5, height: 50, background: '#2b4dff', marginLeft: 5 }} />}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 196 - on * 110, height: 88, padding: '0 40px', borderRadius: 26, background: INK, color: '#fff', fontWeight: 700, fontSize: 38, display: 'flex', alignItems: 'center', transform: `scale(${1 - press * 0.07})`}}>{t > 2.25 && t < 2.62 ? 'Generating…' : 'Generate node'}</div>
    </div>
    <div style={{ position: 'absolute', left: 180, top: 220 + (1 - on) * 440, width: 560, height: 500 }}><Node x={0} y={0} w={560} k={0.86} title="Drop item" fields={[['itemName', 'crafting_table'], ['amount', '1']]} by="AI model" /></div>
  </div>
}

export const pieces: Piece[] = [
  {
    id: 'walk', w: 1000, loop: 6, poster: 1.75, alt: 'A small bot walks through a world of blocks and does what the nodes above it say: mine, craft, drop',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#9fd8ff' }}><Scene w={1000} t={t} build={walk} /></div>,
  },
  {
    id: 'cards', w: 1120, alt: 'Two wired nodes: mine 2 oak logs, then craft a crafting table',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#00a862' }}>
      <svg width={1120} height={640} style={{ position: 'absolute', inset: 0 }} fill="none"><path d={wire(-120, 120, 48, 380) + wire(508, 380, 610, 330) + wire(1110, 330, 1240, 470)} stroke="#fff" strokeWidth={16} /></svg>
      <Node x={48} y={196} w={460} title="Mine" fields={[['block name', 'oak_log'], ['amount', '2']]} /><Node x={610} y={34} w={500} title="Craft item" note="Craft a specified amount of an item" fields={[['itemName', 'crafting_table'], ['amount', '1']]} by="AI model" />
      <svg width={1120} height={640} style={{ position: 'absolute', inset: 0 }}><Port x={48} y={380} /><Port x={508} y={380} /><Port x={610} y={330} /><Port x={1110} y={330} /></svg>
    </div>,
  },
  { id: 'prompt', w: 920, loop: 6, poster: 4, alt: 'A sentence typed in the prompt field turns into a node that drops an item', View: ({ t }) => <Say t={t} /> },
  {
    id: 'open', w: 700, alt: 'An open book made of blocks: a small world with a bot on the left page and its nodes on the right page',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#ff9a4d' }}><Scene w={700} build={open} /></div>,
  },
]
