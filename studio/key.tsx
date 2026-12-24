'use client'
import * as THREE from 'three'
import { Scene, type Kit, type Piece } from './kit'
import { box2, canvasMap, clamp, easeInOut, extrude, mix, pipe, rounded, smooth, uniform } from '@/engine/toon'
import { INK, PAINT } from '@/engine/art'

const SIGN = '"Overpass Variable", Overpass, sans-serif', DIAL = '"Outfit Variable", Outfit, sans-serif', UI = '"Host Grotesk Variable", "Host Grotesk", sans-serif'
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const bump = (t: number, at: number, len = 0.5) => { const x = (t - at) / len; return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI * 2) * (1 - x) }
const slab = (shape: THREE.Shape, d: number, bevel = 0) => { const e = extrude(shape, d - bevel * 2, 56, bevel); e.translate(0, 0, bevel); return e }
const print = (k: Kit, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: [number, number, number], parent: THREE.Object3D) => k.add(new THREE.PlaneGeometry(w, h), { map: canvasMap(w, h, draw, 3).map, noInk: true, shade: 0, glow: 1 }, at, [0, 0, 0], parent)
const hole = (s: THREE.Shape, r: number, x = 0, y = 0) => { s.holes.push(new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true) as THREE.Path); return s }

function keyShape(k: Kit, parent: THREE.Object3D, color: string, o: { r?: number; len?: number; d?: number; teeth?: number[]; bow?: 'round' | 'square' | 'hex' } = {}) {
  const { r = 116, len = 500, d = 46, teeth = [74, 44], bow = 'round' } = o, g = new THREE.Group(); parent.add(g)
  const w = r * 0.42, pts: [number, number][] = [[-r * 0.7, w / 2], [-len + 16, w / 2], [-len, w / 2 - 16], [-len, -w / 2]]
  let x = -len + r * 0.3
  for (const t of teeth) { pts.push([x, -w / 2], [x, -w / 2 - t * r / 116], [x + r * 0.42, -w / 2 - t * r / 116], [x + r * 0.42, -w / 2]); x += r * 0.68 }
  pts.push([-r * 0.7, -w / 2])
  const id = 200 + (parent.children.length % 40)
  k.add(slab(rounded(pts, 5), d * 0.62, 4), { color, shade: 0.17, id }, [0, 0, d * 0.19], [0, 0, 0], g)
  const head = bow === 'round' ? new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) as THREE.Shape : bow === 'square' ? box2(r * 1.8, r * 1.8, r * 0.42) : rounded(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * r * 1.08, Math.sin(i * Math.PI / 3) * r * 1.08] as [number, number]), r * 0.24)
  k.add(slab(hole(head, r * 0.4), d, 5), { color, shade: 0.17 }, [0, 0, 0], [0, 0, 0], g)
  return g
}

function toggle(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.position.set(0, 40, -60)
  const W = 880, R = 330, D = 116, wall = 44
  const pill = (w: number, h: number) => { const s = new THREE.Shape(), r = h / 2; s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.absarc(r - w / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.closePath(); return s }
  const body = pill(W, R); body.holes.push(new THREE.Path(pill(W - wall * 2, R - wall * 2).getPoints(56)))
  add(slab(body, D, 6), { color: '#ffffff', shade: 0.13 }, [0, 0, 0], [0, 0, 0], g)
  add(slab(pill(W - 20, R - 20), 22), { color: '#2a2a31', shade: 0.3 }, [0, 0, 2], [0, 0, 0], g)
  const holder = new THREE.Group(); g.add(holder); const key = keyShape(k, holder, PAINT.yellow, { r: 112, len: 560, d: 56 }); key.position.z = -28
  const sign = (x: number, w: number, text: string) => {
    const s = new THREE.Group(); s.position.set(x, -268, 40); g.add(s)
    add(slab(box2(w, 122, 30), 18, 3), { color: '#ffffff', shade: 0.12 }, [0, 0, 0], [0, 0, 0], s)
    const plate = add(new THREE.ShapeGeometry(box2(w - 20, 102, 22), 14), { color: INK, shade: 0 }, [0, 0, 18.6], [0, 0, 0], s)
    const tint = (fg: string) => (c: CanvasRenderingContext2D) => { c.fillStyle = fg; c.font = `800 64px ${SIGN}`; c.textAlign = 'center'; (c as unknown as { letterSpacing: string }).letterSpacing = '-1px'; c.fillText(text, w / 2, 73) }
    const on = print(k, w, 102, tint('#ffffff'), [0, 0, 19.4], s), off = print(k, w, 102, tint('#77663a'), [0, 0, 19.2], s)
    const a = new THREE.Color(INK), b = new THREE.Color('#ffe98f')
    return (v: number) => { const c = b.clone().lerp(a, v); uniform(plate, 'uColor').value.set(c.r, c.g, c.b); uniform(on, 'uAlpha').value = v; uniform(off, 'uAlpha').value = 1 - v; s.position.z = 40 + v * 16 }
  }
  const left = sign(-214, 440, 'Subscription'), right = sign(246, 300, 'API key')
  return (t: number) => {
    const p = easeInOut(part(t, 1, 2.05)) - easeInOut(part(t, 4, 5.05)), lift = Math.sin(clamp(p) * Math.PI)
    holder.position.set(mix(-274, 274, p), 0, 62 + lift * 90); holder.rotation.y = Math.PI * (1 - p)
    left(1 - smooth(part(p, 0.42, 0.58))); right(smooth(part(p, 0.42, 0.58)))
    const b = bump(t, 2) - bump(t, 5)
    g.rotation.set(-0.3, 0.2 + Math.sin((t / 6) * Math.PI * 2) * 0.04 + b * 0.02, -0.05)
  }
}

function limit(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.rotation.set(-0.12, 0.24, 0); g.position.set(44, 0, -60)
  const m = new THREE.Group(); m.position.set(-266, 0, 0); g.add(m)
  const disc = (r: number, d: number, look: Parameters<Kit['add']>[1], z: number) => add(slab(new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) as THREE.Shape, d, 5), look, [0, 0, z], [0, 0, 0], m)
  m.scale.setScalar(0.89); disc(290, 70, { color: '#ffffff', shade: 0.13 }, -30)
  const from = -Math.PI * 1.25, sweep = Math.PI * 1.5, at = (v: number) => from + sweep * v
  let value = 0.42
  const dial = canvasMap(520, 520, c => {
    c.translate(260, 260); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 258, 0, 7); c.fill()
    c.lineWidth = 34; c.strokeStyle = '#3a3a44'; c.beginPath(); c.arc(0, 0, 206, at(0), at(1)); c.stroke()
    c.strokeStyle = value > 0.9 ? '#ff4a3d' : value > 0.7 ? PAINT.yellow : PAINT.sky; c.beginPath(); c.arc(0, 0, 206, at(0), at(Math.max(0.001, value))); c.stroke()
    c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.lineCap = 'round'; const a = at(0.95); c.beginPath(); c.moveTo(Math.cos(a) * 176, Math.sin(a) * 176); c.lineTo(Math.cos(a) * 236, Math.sin(a) * 236); c.stroke()
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 150px ${DIAL}`; c.fillText(String(Math.round(value * 100)), -22, 46); const w = c.measureText(String(Math.round(value * 100))).width; c.font = `600 70px ${DIAL}`; c.textAlign = 'left'; c.fillText('%', w / 2 - 16, 46)
    c.textAlign = 'center'; c.fillStyle = '#b9b9c4'; c.font = `600 50px ${DIAL}`; c.fillText('Session', 0, 128)
  }, 2)
  const glass = new THREE.CircleGeometry(258, 72); add(glass, { map: dial.map, shade: 0, glow: 1 }, [0, 0, 40.6], [0, 0, 0], m)

  const f = new THREE.Group(); f.position.set(262, 54, 30); g.add(f)
  const W = 446, h = 232, texts = ['Subscription', 'Backup key'], bgs = [INK, PAINT.yellow], fgs = ['#ffffff', INK]
  add(slab(box2(W + 44, h + 44, 40), 60, 5), { color: '#ffffff', shade: 0.13 }, [0, 0, -62], [0, 0, 0], f)
  add(new THREE.ShapeGeometry(box2(W, h, 22), 14), { color: '#000000', shade: 0 }, [0, 0, 0], [0, 0, 0], f)
  add(slab(box2(490, 96, 24), 16, 3), { color: '#ffffff', shade: 0.13 }, [0, -214, -40], [0, 0, 0], f)
  print(k, 420, 80, c => { c.fillStyle = INK; c.textAlign = 'center'; c.font = `700 42px ${SIGN}`; c.fillText('Automatic switching', 210, 54) }, [0, -214, -23], f)
  const maps = texts.map((s, i) => canvasMap(W, h, c => { c.fillStyle = bgs[i]; c.fillRect(0, 0, W, h); c.fillStyle = fgs[i]; c.textAlign = 'center'; c.font = `800 68px ${SIGN}`; (c as unknown as { letterSpacing: string }).letterSpacing = '-1px'; c.fillText(s, W / 2, h / 2 + 25) }, 3).map)
  const half = (top: boolean) => { const s = top ? rounded([[-W / 2, 0], [W / 2, 0], [W / 2, h / 2], [-W / 2, h / 2]], [0, 0, 22, 22]) : rounded([[-W / 2, -h / 2], [W / 2, -h / 2], [W / 2, 0], [-W / 2, 0]], [22, 22, 0, 0]), e = new THREE.ShapeGeometry(s, 14), p = e.attributes.position; for (let i = 0; i < p.count; i++) e.attributes.uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / h + 0.5); return e }
  const leaf = (i: number, top: boolean, z: number, parent: THREE.Object3D, back = false) => { const e = half(top); if (back) e.rotateX(Math.PI); return add(e, { map: maps[i], shade: 0, glow: 1, id: parent === f ? 251 : 252 }, [0, 0, z], [0, 0, 0], parent) }
  const tops = [leaf(0, true, 2, f), leaf(1, true, 2, f)], bottoms = [leaf(0, false, 2, f), leaf(1, false, 2, f)], flap = new THREE.Group(); flap.position.z = 5; f.add(flap)
  const fronts = [leaf(0, true, 0, flap), leaf(1, true, 0, flap)], backs = [leaf(0, false, 0, flap, true), leaf(1, false, 0, flap, true)]
  const set = (now: number, next: number, p: number) => {
    tops.forEach((o, i) => { o.visible = i === next }); bottoms.forEach((o, i) => { o.visible = i === (p >= 1 ? next : now) })
    flap.visible = p > 0 && p < 1; flap.rotation.x = p * Math.PI
    fronts.forEach((o, i) => { o.visible = i === now && p < 0.5 }); backs.forEach((o, i) => { o.visible = i === next && p >= 0.5 })
  }
  let last = -1
  return (t: number) => {
    value = t < 1.9 ? mix(0.42, 0.95, easeInOut(part(t, 0.2, 1.8))) : t < 4.4 ? mix(0.95, 0, easeInOut(part(t, 3.6, 4.2))) : mix(0, 0.42, easeInOut(part(t, 4.7, 5.85)))
    if (value !== last) { last = value; dial.redraw() }
    const a = part(t, 1.9, 2.3), b = part(t, 4.3, 4.7); if (t < 3.5) set(0, 1, a === 0 ? 0 : a * a); else set(1, 0, b * b)
    if (a === 0 && t < 3.5) tops.forEach((o, i) => { o.visible = i === 0 }); if (b === 0 && t >= 3.5) tops.forEach((o, i) => { o.visible = i === 1 })
    m.rotation.z = bump(t, 1.8, 0.6) * 0.04; f.rotation.x = -(bump(t, 2.28, 0.4) + bump(t, 4.68, 0.4)) * 0.08
    g.rotation.y = 0.24 + Math.sin((t / 6) * Math.PI * 2) * 0.04
  }
}

function ring(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.rotation.set(0, -0.24, 0); g.position.set(-6, 0, 0)
  add(new THREE.TorusGeometry(116, 13, 20, 90), { color: '#ffffff', shade: 0.16 }, [0, 212, 0], [0, 0.5, 0], g)
  const hang = (x: number, y: number, z: number, a: number, color: string, o: Parameters<typeof keyShape>[3]) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.z = Math.PI / 2 + a; g.add(s); keyShape(k, s, color, o) }
  hang(-92, 92, -46, -0.5, PAINT.sky, { r: 86, len: 390, d: 34, bow: 'square', teeth: [50, 84] })
  hang(80, 92, -36, 0.52, '#ffffff', { r: 88, len: 400, d: 34, bow: 'hex', teeth: [84, 50] })
  hang(-6, 66, 18, -0.04, PAINT.yellow, { r: 112, len: 480, d: 42 })
  add(pipe([[-6, 58, 30], [-6, 20, 74], [-6, -70, 84], [8, -92, 104], [20, -96, 84]], 5.5, 30), { color: PAINT.red, shade: 0.2 }, [0, 0, 0], [0, 0, 0], g)
  const tag = new THREE.Group(); tag.position.set(128, -132, 92); tag.rotation.z = -0.1; g.add(tag)
  add(slab(hole(rounded([[-150, -72], [150, -72], [150, 72], [-112, 72], [-150, 34]], [24, 24, 24, 18, 18]), 13, -116, 30), 12, 2), { color: '#ffffff', shade: 0.12 }, [0, 0, 0], [0, 0, 0], tag)
  print(k, 290, 136, c => { c.fillStyle = INK; c.font = `800 52px ${SIGN}`; c.fillText('Backup', 62, 58); c.fillStyle = '#00834c'; c.font = `700 40px ${UI}`; c.fillText('$82.29 left', 32, 112) }, [0, 0, 12.8], tag)
}

const Bar = ({ v, color, h = 16, w = '100%' }: { v: number; color: string; h?: number; w?: number | string }) => <div style={{ width: w, height: h, borderRadius: h, background: '#66656d' }}><div style={{ width: `${v}%`, height: h, borderRadius: h, background: color }} /></div>
function Menu() {
  const dot = (c: string, s = 34) => <div style={{ width: s, height: s, borderRadius: s, background: c, flex: 'none' }} />
  const row = (label: string, v: number, color: string) => <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 62 }}><div style={{ width: 138, fontWeight: 500 }}>{label}</div><div style={{ flex: 1 }}><Bar v={v} color={color} /></div><div style={{ width: 84, textAlign: 'right', fontWeight: 700 }}>{v}%</div></div>
  const card = { background: '#4b4a52', borderRadius: 30, padding: '20px 30px 16px', marginBottom: 14 } as const
  return <div style={{ position: 'absolute', inset: 0, background: PAINT.sky, fontFamily: UI, color: '#fff', fontSize: 36, letterSpacing: '-0.01em' }}>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 78, background: INK }}>
      <div style={{ position: 'absolute', left: 206, top: 12, height: 54, borderRadius: 27, background: '#5b5a62', display: 'flex', alignItems: 'center', gap: 14, padding: '0 22px' }}>
        {([[PAINT.orange, 42, 78], ['#ffffff', 93, 35]] as const).map(([c, a, b], i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: i ? 12 : 0 }}>{dot(c, 26)}<div style={{ display: 'grid', gap: 7 }}><Bar w={66} h={9} v={a} color={i ? '#ff5a4a' : '#fff'} /><Bar w={66} h={9} v={b} color={i ? '#fff' : PAINT.yellow} /></div></div>)}
      </div>
    </div>
    <div style={{ position: 'absolute', left: 44, top: 98, width: 632, height: 700, borderRadius: 44, background: '#36353b', border: '3px solid #17171a', boxSizing: 'border-box', padding: 18 }}>
      <div style={card}><div style={{ display: 'flex', alignItems: 'center', gap: 16, height: 56, fontSize: 42, fontWeight: 700 }}>{dot(PAINT.orange)}Claude Code<div style={{ marginLeft: 'auto', fontSize: 30, background: '#66656d', borderRadius: 24, padding: '5px 20px' }}>Max</div></div>{row('Session', 42, PAINT.sky)}{row('Weekly', 78, PAINT.yellow)}</div>
      <div style={card}><div style={{ display: 'flex', alignItems: 'center', gap: 16, height: 56, fontSize: 42, fontWeight: 700 }}>
        <svg width="50" height="34" viewBox="0 0 50 34"><path fillRule="evenodd" d="M16 1a16 16 0 1 0 14.4 23H34v7h7v-7h3v-14H30.4A16 16 0 0 0 16 1Zm0 10a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z" fill={PAINT.yellow} /></svg>
        Backup<div style={{ marginLeft: 'auto', fontSize: 38 }}>$82.29 left</div></div><div style={{ padding: '12px 0 14px' }}><Bar v={82} color="#35c77f" /></div></div>
      <div style={{ display: 'flex', alignItems: 'center', height: 62, padding: '0 14px', gap: 18, fontSize: 38, fontWeight: 500 }}><svg width="40" height="40" viewBox="0 0 40 40"><path d="M7 21 16 30 33 10" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>Subscription</div>
      <div style={{ display: 'flex', alignItems: 'center', height: 62, padding: '0 14px 0 72px', fontSize: 38, fontWeight: 500 }}>Backup<div style={{ marginLeft: 'auto', color: '#b4b3bb', letterSpacing: '0.02em' }}>••••7777</div></div>
    </div>
  </div>
}

export const pieces: Piece[] = [
  { id: 'switch', w: 1080, loop: 6, poster: 3, alt: 'A switch with a yellow key as its knob. It slides from Subscription to API key and back', View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: PAINT.yellow }}><Scene w={1080} t={t} build={toggle} ink="#8f8a7a" /></div> },
  { id: 'menu', w: 720, alt: 'The Keyshift menu in the top bar: usage of Claude Code, credit left on the Backup key and the sign-in in use', View: Menu },
  { id: 'limit', w: 1080, loop: 6, poster: 2.9, alt: 'The session meter reaches 95 percent and the sign next to it flips from Subscription to Backup key', View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#fff0b0' }}><Scene w={1080} t={t} build={limit} ink="#98938a" /></div> },
  { id: 'ring', w: 600, alt: 'Three keys on a ring. The tag on the yellow one says Backup, 82.29 dollars left', View: () => <div style={{ position: 'absolute', inset: 0, background: INK }}><Scene w={600} build={ring} ink="#8b8a92" /></div> },
]
