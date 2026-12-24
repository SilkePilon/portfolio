'use client'
import * as THREE from 'three'
import { Scene, type Kit, type Piece } from './kit'
import { box2, canvasMap, clamp, easeInOut, extrude, mix, rounded, smooth } from '@/engine/toon'
import { INK, PAINT } from '@/engine/art'

const SIGN = '"Overpass Variable", Overpass, sans-serif', UI = '"Host Grotesk Variable", "Host Grotesk", sans-serif'
const MINT = '#bfeed4', DEEP = '#00784a'
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const pop = (x: number) => { x = clamp(x); return x === 0 ? 0 : x === 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2) }
const bump = (t: number, at: number, len = 0.5) => { const x = (t - at) / len; return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI * 2) * (1 - x) }
const slab = (shape: THREE.Shape, d: number, bevel = 0) => { const e = extrude(shape, d - bevel * 2, 48, bevel); e.translate(0, 0, bevel); return e }

const print = (k: Kit, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: [number, number, number], parent: THREE.Object3D) => k.add(new THREE.PlaneGeometry(w, h), { map: canvasMap(w, h, draw, 3).map, noInk: true, shade: 0, glow: 1 }, at, [0, 0, 0], parent)

function envelope(k: Kit, parent: THREE.Object3D) {
  const g = new THREE.Group(); parent.add(g)
  k.add(slab(box2(180, 126, 20), 24, 3), { color: '#ffffff', shade: 0.12 }, [0, 0, 0], [0, 0, 0], g)
  k.add(slab(rounded([[-84, 58], [84, 58], [0, -16]], [12, 12, 20]), 7, 2), { color: '#ffffff', shade: 0.12 }, [0, 0, 23], [0, 0, 0], g)
  return g
}

function wire(k: Kit) {
  const { THREE: T, add } = k, tilt = new T.Group(), g = new T.Group(); k.scene.add(tilt); tilt.add(g)
  tilt.rotation.x = -0.52; tilt.position.set(22, 26, -40); g.rotation.z = 0.12
  const S = 60, dots = canvasMap(S, S, c => { c.fillStyle = '#00a862'; c.fillRect(0, 0, S, S); c.fillStyle = '#008f53'; c.beginPath(); c.arc(S / 2, S / 2, 5, 0, 7); c.fill() }, 3).map
  dots.wrapS = dots.wrapT = T.RepeatWrapping
  const ground = new T.PlaneGeometry(S * 40, S * 40), uv = ground.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 40)
  add(ground, { map: dots, noInk: true, shade: 0, glow: 1 }, [0, 0, -1], [0, 0, 0], g)

  const A: [number, number] = [-408, 92], B: [number, number] = [212, -28], a = 284, b = 366, D = 84
  const tube = (p: [number, number][], r: number) => { const c = new T.CubicBezierCurve3(...(p.map(([x, y]) => new T.Vector3(x, y, 22)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3])); add(new T.TubeGeometry(c, 60, r, 16), { color: '#ffffff', shade: 0.13 }, [0, 0, 0], [0, 0, 0], g); return c }
  const one = tube([[A[0] + a / 2, A[1]], [A[0] + a / 2 + 150, A[1]], [B[0] - b / 2 - 150, B[1]], [B[0] - b / 2, B[1]]], 11)
  const two = tube([[B[0] + b / 2, B[1]], [B[0] + b / 2 + 160, B[1]], [B[0] + 300, B[1] + 150], [B[0] + 660, B[1] + 150]], 11)
  for (const [x, y] of [[A[0] + a / 2 + 4, A[1]], [B[0] + b / 2 + 4, B[1]]]) add(new T.SphereGeometry(23, 28, 20), { color: '#ffffff', shade: 0.13 }, [x, y, 24], [0, 0, 0], g)
  add(slab(box2(26, 62, 8), 42, 2), { color: '#ffffff', shade: 0.13 }, [B[0] - b / 2 - 6, B[1], 4], [0, 0, 0], g)

  const trig = new T.Group(); trig.position.set(A[0], A[1], 0); g.add(trig)
  const h = a / 2
  add(slab(rounded([[-h, -h], [h, -h], [h, h], [-h, h]], [104, 36, 36, 104]), D, 5), { color: '#ffffff', shade: 0.13 }, [0, 0, 0], [0, 0, 0], trig)
  add(slab(new T.Shape().absarc(0, 0, 76, 0, Math.PI * 2, false) as THREE.Shape, 14, 3), { color: INK, shade: 0.25 }, [0, 0, D - 2], [0, 0, 0], trig)
  add(new T.CircleGeometry(59, 56), { color: '#ffffff', shade: 0 }, [0, 0, D + 12.6], [0, 0, 0], trig)
  const hand = (len: number, w: number, color: string, z: number) => { const s = slab(box2(w, len, w / 2), 7); s.translate(0, len / 2 - w / 2, 0); return add(s, { color, shade: 0.1 }, [0, 0, z], [0, 0, 0], trig) }
  hand(36, 13, INK, D + 13).rotation.z = 2.1; const minute = hand(52, 11, PAINT.green, D + 19); add(new T.CylinderGeometry(9, 9, 8, 24), { color: INK }, [0, 0, D + 28], [Math.PI / 2, 0, 0], trig)

  const node = new T.Group(); node.position.set(B[0], B[1], 0); g.add(node)
  add(slab(box2(b, b, 56), D, 5), { color: '#23232a', shade: 0.42 }, [0, 0, 0], [0, 0, 0], node)
  const tick = new T.Group(); tick.position.set(b / 2 - 26, -b / 2 + 28, D - 4); node.add(tick)
  add(slab(new T.Shape().absarc(0, 0, 42, 0, Math.PI * 2, false) as THREE.Shape, 22, 3), { color: PAINT.yellow, shade: 0.15 }, [0, 0, 0], [0, 0, 0], tick)
  print(k, 60, 60, c => { c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(13, 31); c.lineTo(25, 43); c.lineTo(47, 19); c.stroke() }, [0, 0, 22.8], tick)

  const label = (s: string, x: number, y: number, size: number, w = 520) => print(k, w, size * 1.5, c => { c.fillStyle = '#fff'; c.font = `700 ${size}px ${SIGN}`; c.textAlign = 'center'; c.fillText(s, w / 2, size * 1.1) }, [x, y, 1], g)
  label('Schedule', A[0] + 14, A[1] - a / 2 - 64, 62); label('Resend', B[0], B[1] - b / 2 - 74, 92)

  const mail = [envelope(k, g), envelope(k, g)], p = new T.Vector3()
  const pose = (m: THREE.Group, u: number) => {
    m.visible = u > 0.02 && u < 8.9; if (!m.visible) return
    let s = 0.72, z = 46, r = 0
    if (u < 2.05) { const q = easeInOut(part(u, 0.25, 2)) * 0.97; one.getPoint(q, p); s *= Math.max(0.01, pop(part(u, 0, 0.4))); r = Math.sin(q * Math.PI) * -0.28; z += Math.sin(q * Math.PI) * 26 }
    else if (u < 7.05) { const q = smooth(part(u, 2.05, 2.5)); one.getPoint(0.97, p); p.x = mix(p.x, B[0], q); p.y = mix(p.y, B[1], q); s = mix(0.72, 1.3, q); z = mix(46, D, q) + Math.sin(q * Math.PI) * 100; r = bump(u, 2.5) * 0.07 }
    else { const q = smooth(part(u, 7.05, 7.4)), f = easeInOut(part(u, 7.2, 8.9)) * 0.98; two.getPoint(f, p); p.x = mix(B[0], p.x, q); p.y = mix(B[1], p.y, q); s = mix(1.3, 0.72, q); z = mix(D, 46, q) + Math.sin(q * Math.PI) * 60; r = Math.sin(f * Math.PI) * 0.25 }
    m.position.set(p.x, p.y, z); m.scale.setScalar(s); m.rotation.z = r
  }
  return (t: number) => {
    pose(mail[0], t); pose(mail[1], t + 5)
    minute.rotation.z = -Math.PI * 2 * easeInOut(part(t, 1.6, 5))
    trig.scale.setScalar(1 + bump(t, 0.02) * 0.05); trig.scale.z = 1 + bump(t, 0.02) * 0.2
    node.scale.set(1 + bump(t, 2.45) * 0.045, 1 + bump(t, 2.45) * 0.045, 1 - bump(t, 2.45) * 0.22)
    tick.scale.setScalar(Math.max(0.001, t < 2.3 ? 1 - smooth(part(t, 1.75, 1.95)) : pop(part(t, 2.65, 3.05))))
  }
}

const PULLS: [number, string, string, string][] = [
  [240, 'fix: send failed items to the error output', '#ffffff', INK],
  [219, 'test: end-to-end tests against a fake Resend API', PAINT.green, '#ffffff'],
  [201, 'feat(automations): add cancel run operation', INK, '#ffffff'],
  [137, 'feat(broadcasts): add cancel operation', '#ffffff', INK],
  [127, 'feat(suppressions): add Suppression resource', PAINT.yellow, INK],
  [113, 'feat: add OAuth2 + PKCE credential support', '#ffffff', INK],
  [40, 'feat(resend): add send-and-wait email operation', PAINT.green, '#ffffff'],
  [1, 'feat: Add Resend node and trigger', '#ffffff', INK],
]

function pulls(k: Kit) {
  const { THREE: T, add } = k, g = new T.Group(); k.scene.add(g); g.rotation.set(0.2, -0.17, 0); g.position.set(8, 66, -120)
  const W = 860, h = 62, D = 330, dx = [6, -14, 10, -4, 18, -10, 4, -6], ry = [0.02, -0.05, 0.03, -0.02, 0.05, -0.03, 0.02, 0]
  PULLS.forEach(([n, title, bg, fg], i) => {
    const s = new T.Group(); s.position.set(dx[i], -h / 2 - i * (h + 1), 0); s.rotation.y = ry[i]; g.add(s)
    const e = slab(box2(W, h, 12), D, 3); e.translate(0, 0, -D / 2)
    add(e, { color: bg, shade: bg === INK ? 0.3 : 0.14 }, [0, 0, 0], [0, 0, 0], s)
    print(k, W - 20, h - 6, c => { c.textBaseline = 'middle'; c.fillStyle = fg; c.font = `700 32px ${UI}`; c.fillText(title, 102, 30); c.globalAlpha = 0.62; c.font = `700 30px ${UI}`; c.fillText(String(n), 16, 30) }, [0, 0, D / 2 + 1], s)
  })
  const digit = rounded([[-34, 0], [34, 0], [34, 236], [-4, 236], [-62, 204], [-62, 152], [-34, 164]], [8, 8, 12, 12, 12, 12, 2])
  for (const [i, c] of [PAINT.green, INK, PAINT.green].entries()) add(slab(digit, 92, 6), { color: c, shade: c === INK ? 0.42 : 0.2 }, [-296 + i * 146, 0, -60 + i * 6], [0, 0.12 - i * 0.07, 0], g)
}

function wait(k: Kit) {
  const { THREE: T, add } = k, g = new T.Group(); k.scene.add(g); g.rotation.set(0.1, 0.3, -0.06); g.position.set(0, -40, 0)
  const W = 520, E = 320
  add(slab(box2(W, E, 26), 12), { color: '#dfe6e2', shade: 0.12 }, [0, -120, -34], [0, 0, 0], g)
  add(slab(rounded([[-W / 2 + 8, 0], [W / 2 - 8, 0], [0, 214]], [16, 16, 40]), 10, 3), { color: '#eef2f0', shade: 0.12 }, [0, 22, -38], [0, 0, 0], g)
  const paper = new T.Group(); g.add(paper)
  add(slab(box2(456, 620, 22), 10), { color: '#ffffff', shade: 0.1 }, [0, -95, 0], [0, 0, 0], paper)
  print(k, 400, 180, c => { c.fillStyle = INK; c.beginPath(); c.roundRect(10, 20, 250, 26, 13); c.fill(); c.fillStyle = '#d3d9d6'; for (const [y, w] of [[74, 376], [108, 340]]) { c.beginPath(); c.roundRect(10, y, w, 18, 9); c.fill() } }, [0, 110, 11], paper)
  const key = (x: number, color: string, side: string, text: string, fg: string) => {
    const s = new T.Group(); s.position.set(x, -20, 10); paper.add(s)
    add(slab(box2(204, 96, 24), 8, 1), { color: side, shade: 0.1 }, [0, 0, 0], [0, 0, 0], s)
    const cap = new T.Group(); s.add(cap); add(slab(box2(192, 84, 22), 30, 4), { color, shade: 0.16 }, [0, 0, 0], [0, 0, 0], cap)
    print(k, 180, 70, c => { c.fillStyle = fg; c.font = `800 42px ${SIGN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 90, 39) }, [0, 0, 31], cap)
    return cap
  }
  const yes = key(-109, PAINT.green, DEEP, 'Approve', '#ffffff'); key(109, '#eceff0', '#c6cccb', 'Decline', INK)
  const front = new T.Group(); g.add(front)
  const f = W / 2, pocket = new T.Shape(); pocket.moveTo(-f, 40); pocket.lineTo(-20, -110); pocket.quadraticCurveTo(0, -124, 20, -110); pocket.lineTo(f, 40); pocket.lineTo(f, -340); pocket.lineTo(-f, -340); pocket.closePath()
  add(slab(pocket, 14), { color: '#ffffff', shade: 0.12 }, [0, 0, 24], [0, 0, 0], front)
  const seal = new T.Group(); seal.position.set(196, -150, 40); g.add(seal)
  add(slab(new T.Shape().absarc(0, 0, 74, 0, Math.PI * 2, false) as THREE.Shape, 26, 4), { color: PAINT.green, shade: 0.18 }, [0, 0, 0], [0, 0, 0], seal)
  print(k, 110, 110, c => { c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(24, 57); c.lineTo(46, 79); c.lineTo(86, 35); c.stroke() }, [0, 0, 27], seal)
  const hand = new T.Group(); g.add(hand)
  add(slab(rounded([[0, 0], [0, -104], [26, -82], [44, -122], [66, -112], [48, -74], [82, -72]], [6, 8, 2, 8, 8, 2, 8]), 16, 3), { color: PAINT.yellow, shade: 0.16 }, [0, 0, 0], [0, 0, 0], hand)
  return (t: number) => {
    const down = smooth(part(t, 1.7, 1.9)) - smooth(part(t, 2.15, 2.45)), near = smooth(part(t, 0.7, 1.55)) - smooth(part(t, 2.7, 3.6))
    paper.position.set(0, 104 + Math.sin((t / 5) * Math.PI * 2) * 8, -14)
    yes.position.z = -down * 20
    hand.position.set(mix(40, -52, near), mix(-190, 84, near) + Math.sin((t / 5) * Math.PI * 2) * 8, mix(120, 66, near) - down * 18); hand.rotation.z = mix(-0.2, 0.12, near)
    seal.scale.setScalar(Math.max(0.001, pop(part(t, 2.25, 2.7)) - smooth(part(t, 4.3, 4.6)))); seal.rotation.z = -0.1 + bump(t, 2.3, 0.8) * 0.2
    g.rotation.y = 0.3 + Math.sin((t / 5) * Math.PI * 2) * 0.06; g.rotation.x = 0.1 + down * 0.03
  }
}

const Chevron = ({ up }: { up?: boolean }) => <svg width="34" height="34" viewBox="0 0 34 34" style={{ transform: up ? 'rotate(180deg)' : undefined }}><path d="M7 12 17 22 27 12" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
const LINE = '#a9a9b0'

function Settings() {
  const row = (s: string, on?: boolean) => <div key={s} style={{ height: 86, display: 'flex', alignItems: 'center', padding: '0 34px', fontSize: 42, fontWeight: on ? 700 : 500, background: on ? PAINT.green : undefined, color: on ? '#fff' : INK }}>{s}</div>
  const field = (y: number, label: string, value: string, open?: boolean) => <>
    <div style={{ position: 'absolute', left: 52, top: y, fontSize: 32, fontWeight: 700, color: '#5c5c66' }}>{label}</div>
    <div style={{ position: 'absolute', left: 52, right: 60, top: y + 46, height: 84, border: `3px solid ${open ? PAINT.green : LINE}`, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px 0 32px', fontSize: 42, fontWeight: 500 }}>{value}<Chevron up={open} /></div>
  </>
  return <div style={{ position: 'absolute', inset: 0, background: MINT, fontFamily: UI, color: INK, letterSpacing: '-0.01em' }}>
    <div style={{ position: 'absolute', left: 84, top: 84, width: 800, height: 700, background: '#fff', border: `3px solid ${LINE}`, borderRadius: 40 }}>
      <div style={{ position: 'absolute', left: 104, top: 22, fontSize: 44, fontWeight: 700 }}>Resend</div>{field(96, 'Resource', 'Email')}{field(254, 'Operation', 'Send', true)}
      <div style={{ position: 'absolute', left: 52, right: 60, top: 400, height: 400, background: '#fff', border: `3px solid ${LINE}`, borderRadius: 18, overflow: 'hidden' }}>{row('Send and Wait for Response', true)}{row('Send Batch')}</div>
    </div>
    <div style={{ position: 'absolute', left: 30, top: 26, width: 132, height: 132, borderRadius: 34, background: INK, border: '7px solid #fff', outline: `3px solid ${LINE}` }}><svg width="132" height="132" viewBox="0 0 132 132"><rect x="29" y="38" width="74" height="54" rx="10" fill="#fff" /><path d="M37 47 66 71 95 47" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
    <svg width="90" height="104" viewBox="0 0 90 104" style={{ position: 'absolute', left: 738, top: 528 }}><path d="M8 6 V82 L28 65 L41 95 L57 88 L44 59 L70 57 Z" fill={INK} stroke="#fff" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" /></svg>
  </div>
}

export const pieces: Piece[] = [
  { id: 'wire', w: 1120, loop: 5, poster: 1.3, alt: 'A workflow in n8n: a schedule sends an envelope along the wire into the Resend node', View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: PAINT.green }}><Scene w={1120} t={t} build={wire} ink="#7f8a86" /></div> },
  { id: 'settings', w: 860, alt: 'Settings of the Resend node: resource Email, operation Send and Wait for Response', View: Settings },
  { id: 'wait', w: 640, loop: 5, poster: 2.75, alt: 'An email with an Approve and a Decline button. The workflow waits until someone presses one', View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: INK }}><Scene w={640} t={t} build={wait} ink="#8e9693" /></div> },
  { id: 'pulls', w: 940, alt: 'A pile of pull requests with their real titles and the number 111 on top', View: () => <div style={{ position: 'absolute', inset: 0, background: '#e4f7ec' }}><Scene w={940} build={pulls} /><div style={{ position: 'absolute', left: 556, top: 44, fontFamily: SIGN, fontWeight: 800, fontSize: 66, lineHeight: 0.98, letterSpacing: '-0.025em', color: INK }}>merged<br />pull<br />requests</div></div> },
]
