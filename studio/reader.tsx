'use client'
import * as THREE from 'three'
import { Scene, type Kit, type Piece } from './kit'
import { box2, canvasMap, clamp, easeInOut, extrude, face, mix, rounded, smooth } from '@/engine/toon'
import { INK } from '@/engine/art'

const C = { violet: '#6d45f0', shade: '#4a22c4', grape: '#231a4f', red: '#f0444a', redD: '#bf2a35', blue: '#3d8bff', blueD: '#2366d1', gold: '#ffc83d', goldD: '#e0a100', green: '#1fc59a', greenD: '#0e9474', orange: '#ff8a1f', lilac: '#efe9ff' }
const SIGN = '"Overpass Variable", Overpass, sans-serif', UI = '"Host Grotesk Variable", "Host Grotesk", sans-serif'
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const pop = (x: number) => { x = clamp(x); return x === 0 ? 0 : x === 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2) }
const slab = (shape: THREE.Shape, d: number, bevel = 0) => { const e = extrude(shape, d - bevel * 2, 24, bevel); e.translate(0, 0, bevel); return e }
const block = (w: number, h: number, d: number, r: number, bevel = 0) => { const e = slab(box2(w, d, r), h, bevel); e.rotateX(-Math.PI / 2); return e }
const round = (r: number) => new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) as THREE.Shape
const print = (k: Kit, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, at: [number, number, number], turn: [number, number, number], parent: THREE.Object3D) => k.add(new THREE.PlaneGeometry(w, h), { map: canvasMap(w, h, draw, 3).map, noInk: true, shade: 0, glow: 1 }, at, turn, parent)

const ROAD: [number, number][] = [[470, 520], [512, 408], [690, 372], [706, 262], [722, 160], [600, 150], [640, -20]]
const roadPath = () => { const p = new Path2D(), q = ROAD; p.moveTo(...q[0]); p.bezierCurveTo(...q[1], ...q[2], ...q[3]); p.bezierCurveTo(...q[4], ...q[5], ...q[6]); return p }

function book(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g)
  const W = 860, D = 500, Y = 46
  add(block(W + 40, 14, D + 36, 26), { color: C.grape, shade: 0.3 }, [0, -14, 0], [0, 0, 0], g)
  for (const s of [-1, 1]) add(block(W / 2 - 1, Y, D, 12), { color: '#ffffff', shade: 0.14 }, [s * W / 4, 0, 0], [0, 0, 0], g)
  let grow = 1
  const sheet = canvasMap(W, D, c => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, D)
    c.fillStyle = INK; c.font = `800 46px ${SIGN}`; c.fillText('Business', 40, 60); c.fillText('studies', 40, 106)
    const bar = (x: number, y: number, w: number, color = '#c9c7d6') => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, 15, 7.5); c.fill() }
    const lens = [340, 352, 318, 346, 220, 0, 344, 330, 352, 300, 338, 180]
    c.fillStyle = '#ffe28a'; c.fillRect(34, 200, 332, 31)
    for (const x of [40, 470]) lens.forEach((w, i) => { if (w) bar(x, 138 + i * 29, w, x === 40 && i === 2 ? '#8a7a45' : undefined) })
    if (grow > 0) {
      c.save(); c.beginPath()
      const R = 470 * grow; for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, r = R * (1 + 0.03 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 9)); c.lineTo(650 + Math.cos(a) * r * 0.62, 250 + Math.sin(a) * r) }
      c.closePath(); c.lineWidth = 12; c.strokeStyle = '#8fce74'; c.stroke(); c.clip(); c.fillStyle = '#bfe8a0'; c.fillRect(0, 0, W, D)
      c.fillStyle = '#a9dc88'; for (const [x, y, a, b] of [[470, 230, 70, 36], [800, 60, 90, 44], [800, 420, 80, 50], [430, 420, 60, 26]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill() }
      const p = roadPath(); c.lineCap = 'round'; c.strokeStyle = '#c3b0ff'; c.lineWidth = 70; c.stroke(p); c.strokeStyle = '#f6f2ff'; c.lineWidth = 56; c.stroke(p); c.strokeStyle = '#ddd0ff'; c.lineWidth = 7; c.setLineDash([16, 22]); c.stroke(p); c.restore()
    }
    c.fillStyle = '#d6d2e4'; c.fillRect(W / 2 - 1.5, 0, 3, D)
  }, 2)
  const top = face(box2(W, D, 12)); top.rotateX(-Math.PI / 2); add(top, { map: sheet.map, shade: 0, glow: 1 }, [0, Y + 0.6, 0], [0, 0, 0], g)

  const ups: { o: THREE.Group; at: number }[] = []
  const stand = (x: number, z: number, at: number, s = 1) => { const o = new THREE.Group(); o.position.set(x - W / 2, Y + 1, z - D / 2); const i = new THREE.Group(); i.scale.setScalar(s); o.add(i); g.add(o); ups.push({ o, at }); return i }
  const tree = (x: number, z: number, at: number, color: string, s = 1) => { const o = stand(x, z, at, s); add(new THREE.CylinderGeometry(6, 8, 40, 14), { color: '#8a5a3c', shade: 0.2 }, [0, 20, 0], [0, 0, 0], o); add(new THREE.SphereGeometry(34, 28, 20), { color, shade: 0.16 }, [0, 62, 0], [0, 0, 0], o) }
  const pine = (x: number, z: number, at: number, s = 1) => { const o = stand(x, z, at, s); add(new THREE.CylinderGeometry(6, 6, 24, 12), { color: '#8a5a3c', shade: 0.2 }, [0, 12, 0], [0, 0, 0], o); add(new THREE.ConeGeometry(34, 62, 26), { color: '#14a37f', shade: 0.2 }, [0, 50, 0], [0, 0, 0], o); add(new THREE.ConeGeometry(25, 50, 26), { color: '#1fc59a', shade: 0.2 }, [0, 82, 0], [0, 0, 0], o) }

  const mill = stand(500, 116, 0.1, 1.24)
  add(new THREE.CylinderGeometry(33, 50, 120, 8), { color: '#d9573f', shade: 0.2 }, [0, 60, 0], [0, 0.39, 0], mill)
  add(new THREE.CylinderGeometry(58, 58, 8, 8), { color: '#ffffff', shade: 0.14 }, [0, 58, 0], [0, 0.39, 0], mill)
  add(new THREE.SphereGeometry(35, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), { color: C.grape, shade: 0.3 }, [0, 120, 0], [0, 0, 0], mill)
  add(slab(rounded([[-12, 0], [12, 0], [12, 36], [-12, 36]], [0, 0, 11, 11]), 6), { color: C.gold, shade: 0.1 }, [0, 0, 43], [-0.14, 0, 0], mill)
  const sails = new THREE.Group(); sails.position.set(0, 128, 44); mill.add(sails)
  add(new THREE.CylinderGeometry(8, 8, 22, 18), { color: C.grape, shade: 0.3 }, [0, 0, -4], [Math.PI / 2, 0, 0], sails)
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * Math.PI / 2 + 0.5; sails.add(a); add(slab(box2(7, 108, 2), 5), { color: '#8a5a3c', shade: 0.1 }, [0, 54, 0], [0, 0, 0], a); add(slab(box2(26, 78, 4), 4), { color: '#ffffff', shade: 0.08 }, [15, 66, 1], [0, 0, 0], a) }

  const node = (x: number, z: number, at: number, color: string, text: string, fg: string, s = 1) => {
    const o = stand(x, z, at, s), d = new THREE.Group(); o.add(d)
    add(new THREE.CylinderGeometry(60, 60, 24, 48), { color, shade: 0.24 }, [0, 13, 0], [0, 0, 0], d)
    print(k, 110, 80, c => { c.fillStyle = fg; c.font = `800 52px ${SIGN}`; c.textAlign = 'center'; c.fillText(text, 55, 58) }, [0, 25.6, 0], [-Math.PI / 2, 0, 0], d)
    return d
  }
  node(560, 418, 0.5, C.green, '2.1', C.grape); const here = node(706, 262, 0.7, C.violet, '2.2', '#ffffff', 1.12); node(632, 92, 0.9, '#ffffff', '2.3', '#8d86ab', 0.86)
  const sign = stand(706, 160, 1, 1.05), plate = slab(box2(178, 62, 18), 12, 2)
  add(new THREE.CylinderGeometry(5, 5, 70, 14), { color: '#ffffff', shade: 0.14 }, [70, 35, -8], [0, 0, 0], sign)
  add(plate, { color: C.grape, shade: 0.3 }, [70, 86, -6], [0, 0, 0], sign)
  print(k, 170, 56, c => { c.fillStyle = '#fff'; c.font = `800 38px ${SIGN}`; c.textAlign = 'center'; c.fillText('Continue', 85, 42) }, [70, 86, 6.8], [0, 0, 0], sign)

  tree(412, 392, 0.35, '#ffab5e', 1.1); tree(462, 330, 0.45, '#ffc98a', 0.8); tree(816, 380, 0.6, '#ffab5e', 1.05); tree(770, 452, 0.7, C.gold, 0.86); tree(822, 96, 0.5, '#ffc98a', 0.86)
  pine(424, 250, 0.3, 0.9); pine(676, 462, 0.65, 0.72); pine(778, 46, 0.4, 0.9)

  g.position.set(4, -62, -40); g.scale.setScalar(1.04)
  return (t: number) => {
    const next = easeInOut(part(t, 0.15, 1.2)) - easeInOut(part(t, 5.15, 5.85))
    if (next !== grow) { grow = next; sheet.redraw() }
    for (const u of ups) { const s = Math.max(0.001, pop(part(t, 0.45 + u.at * 0.9, 0.95 + u.at * 0.9)) - easeInOut(part(t, 4.85 + (1 - u.at) * 0.25, 5.35 + (1 - u.at) * 0.25))); u.o.scale.set(mix(0.4, 1, Math.min(1, s)), s, mix(0.4, 1, Math.min(1, s))); u.o.visible = s > 0.01 }
    sails.rotation.z = -(t / 6) * Math.PI * 2
    here.position.y = Math.abs(Math.sin((t / 6) * Math.PI * 6)) * 13
    g.rotation.set(0.72, -0.2 + Math.sin((t / 6) * Math.PI * 2) * 0.05, 0.03)
  }
}

const mixHex = (a: string, b: string, t: number) => { const n = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], t))).join(',')})` }
const Shape = ({ kind, fill }: { kind: number; fill: string }) => <svg width="52" height="52" viewBox="0 0 58 58">{[
  <path key="a" d="M29 8 51 48 H7 Z" fill={fill} stroke={fill} strokeWidth="6" strokeLinejoin="round" />, <path key="b" d="M29 5 52 29 29 53 6 29 Z" fill={fill} stroke={fill} strokeWidth="5" strokeLinejoin="round" />,
  <circle key="c" cx="29" cy="29" r="25" fill={fill} />, <rect key="d" x="6" y="6" width="46" height="46" rx="10" fill={fill} />][kind]}</svg>
const ANSWERS = [['Psychology', C.red, C.redD, '#ffffff'], ['Economics', C.blue, C.blueD, '#ffffff'], ['Astronomy', C.gold, C.goldD, '#4a3200'], ['Sociology', C.green, C.greenD, '#ffffff']] as const
const PLAYERS = [[C.red], [], [C.violet, C.orange, C.red], [C.blue]]

function Quiz({ t }: { t: number }) {
  const show = smooth(part(t, 2.1, 2.4)) - smooth(part(t, 4.55, 4.9)), press = smooth(part(t, 1.6, 1.72)) - smooth(part(t, 1.9, 2.1)), time = t < 2.1 ? 1 - part(t, 0, 2.1) * 0.62 : mix(0.38, 1, smooth(part(t, 4.55, 4.95)))
  return <div style={{ position: 'absolute', inset: 0, background: C.grape, fontFamily: SIGN, color: '#fff' }}>
    <div style={{ position: 'absolute', left: 44, top: 38, height: 58, padding: '4px 26px 0', borderRadius: 29, background: C.violet, fontSize: 32, fontWeight: 800, lineHeight: '58px' }}>Question 3 of 10</div>
    <div style={{ position: 'absolute', right: 44, top: 56, width: 560, height: 22, borderRadius: 11, background: '#40356f' }}><div style={{ width: `${time * 100}%`, height: 22, borderRadius: 11, background: C.gold }} /></div>
    <div style={{ position: 'absolute', left: 44, top: 122, fontSize: 58, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.02em' }}>Which discipline is not part<br />of business studies?</div>
    {ANSWERS.map(([name, color, side, fg], i) => {
      const right = i === 2, dim = right ? 0 : show, down = right ? press * 12 : 0, bg = mixHex(color, '#3a2f68', dim)
      return <div key={name} style={{ position: 'absolute', left: i % 2 ? 536 : 44, top: (i > 1 ? 454 : 276) + down, width: 460, height: 150, borderRadius: 34, background: bg, boxShadow: `0 ${14 - down}px 0 ${mixHex(side, '#2f2559', dim)}` }}>
        {right && <div style={{ position: 'absolute', inset: 0, borderRadius: 34, border: `${8 * show}px solid #fff`, boxSizing: 'border-box' }} />}
        <div style={{ position: 'absolute', left: 28, top: 20 }}><Shape kind={i} fill={right ? '#5a3a00' : mixHex('#ffffff', color, dim)} /></div>
        <div style={{ position: 'absolute', left: 30, bottom: 6, fontSize: 48, fontWeight: 800, letterSpacing: '-0.01em', color: right ? fg : mixHex('#ffffff', '#a99fd0', dim) }}>{name}</div>
        <div style={{ position: 'absolute', right: 22, top: 20, display: 'flex', alignItems: 'center' }}>
          {PLAYERS[i].map((p, j) => <div key={j} style={{ width: 56, height: 56, borderRadius: 28, boxSizing: 'border-box', background: p, border: `5px solid ${right ? '#fff' : '#3a2f68'}`, marginLeft: j ? -18 : 0, transform: `scale(${Math.max(0, pop(part(t, 2.4 + (i * 2 + j) * 0.07, 2.75 + (i * 2 + j) * 0.07)) - smooth(part(t, 4.5, 4.75)))})` }} />)}
          {right && <svg width="64" height="64" viewBox="0 0 64 64" style={{ marginLeft: 14, transform: `scale(${Math.max(0, pop(part(t, 2.75, 3.1)) - smooth(part(t, 4.5, 4.75)))})` }}><circle cx="32" cy="32" r="32" fill="#fff" /><path d="M18 33 28 43 47 22" fill="none" stroke={C.greenD} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </div>
              </div>
    })}
  </div>
}

function cards(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.rotation.set(-0.14, 0.2, 0); g.position.set(0, -6, 0)
  const card = (x: number, y: number, z: number, r: number, color = '#ffffff') => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.z = r; g.add(s); add(slab(box2(500, 372, 40), 16), { color, shade: 0.14 }, [0, 0, 0], [0, 0, 0], s); return s }
  card(40, 112, -90, -0.2, C.violet); card(20, 104, -50, -0.1, '#efe9ff')
  const f = card(0, 92, 0, 0.045)
  print(k, 480, 352, c => {
    c.fillStyle = INK; c.font = `800 72px ${SIGN}`; (c as unknown as { letterSpacing: string }).letterSpacing = '-1.5px'; c.fillText('Stakeholder', 26, 92)
    c.fillStyle = C.lilac; c.beginPath(); c.roundRect(28, 124, 424, 8, 4); c.fill()
    c.fillStyle = '#453c6b'; c.font = `600 42px ${UI}`; (c as unknown as { letterSpacing: string }).letterSpacing = '-0.5px'
    ;['A person or group', 'with an interest in', 'the organisation.'].forEach((s, i) => c.fillText(s, 28, 194 + i * 54))
  }, [0, 0, 17], [0, 0, 0], f)
  ;([['Again', C.red, C.redD], ['Hard', C.orange, '#c9610a'], ['Good', C.green, C.greenD], ['Easy', C.blue, C.blueD]] as const).forEach(([s, color, side], i) => {
    const b = new THREE.Group(); b.position.set(-222 + i * 148, -200, 40); b.rotation.set(0.14, -0.2, 0); g.add(b); const dn = i === 2 ? 14 : 0
    add(slab(box2(134, 116, 28), 14), { color: side, shade: 0.1 }, [0, -13, -16], [0, 0, 0], b); add(slab(box2(134, 116, 28), 14, 2), { color, shade: 0.12 }, [0, -dn * 0.6, 0], [0, 0, 0], b)
    print(k, 124, 60, c => { c.fillStyle = '#fff'; c.font = `800 38px ${SIGN}`; c.textAlign = 'center'; c.fillText(s, 60, 43) }, [0, -dn * 0.6, 14.8], [0, 0, 0], b)
  })
}

function podium(k: Kit) {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.rotation.set(0.16, -0.26, 0); g.position.set(0, -190, -40); g.scale.setScalar(0.95)
  const step = (x: number, h: number, color: string, n: string, points: string, fg: string) => {
    const e = block(212, h, 210, 16); add(e, { color, shade: 0.18 }, [x, 0, 0], [0, 0, 0], g)
    print(k, 200, 170, c => { c.fillStyle = fg; c.textAlign = 'center'; c.font = `800 96px ${SIGN}`; c.fillText(n, 100, 82); c.font = `800 44px ${SIGN}`; c.fillText(points, 100, 130) }, [x, h - 88, 106], [0, 0, 0], g)
  }
  step(0, 286, C.gold, '1', '2,450', C.grape); step(-214, 214, '#b9c4da', '2', '2,100', C.grape); step(214, 190, '#e59b62', '3', '1,980', C.grape)
  const pawn = (x: number, y: number, color: string, s: number, happy = false) => {
    const o = new THREE.Group(); o.position.set(x, y, 10); o.scale.setScalar(s); g.add(o)
    add(new THREE.CylinderGeometry(25, 47, 72, 34), { color, shade: 0.18 }, [0, 36, 0], [0, 0, 0], o); add(new THREE.SphereGeometry(44, 36, 26), { color, shade: 0.18 }, [0, 98, 0], [0, 0, 0], o)
    for (const e of [-1, 1]) { const m = new THREE.SphereGeometry(5.6, 14, 12); m.scale(1, 1.5, 0.6); add(m, { color: INK, shade: 0, noInk: true }, [e * 14 + 4, 102, 42], [0, 0, 0], o) }
    const mouth = new THREE.TorusGeometry(happy ? 11 : 7, 2.8, 10, 20, Math.PI); add(mouth, { color: INK, shade: 0, noInk: true }, [4, happy ? 92 : 90, 43], [0.1, 0, Math.PI], o)
    return o
  }
  const win = pawn(0, 286, C.violet, 1.14, true); pawn(-214, 214, C.green, 1); pawn(214, 190, C.red, 1)
  const crown = slab(rounded([[-36, 0], [36, 0], [42, 46], [19, 25], [0, 54], [-19, 25], [-42, 46]], [6, 6, 5, 3, 5, 3, 5]), 16, 2); add(crown, { color: C.gold, shade: 0.16 }, [2, 132, -2], [0, 0, -0.1], win)
}
const Slash = () => <div style={{ position: 'absolute', left: 36, right: 36, bottom: 28, height: 96, borderRadius: 26, background: '#2b2c33', border: '3px solid #17171a', boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 24px', fontFamily: UI, color: '#fff', fontSize: 46, fontWeight: 600 }}>
  <svg width="56" height="56" viewBox="0 0 120 120" style={{ marginRight: 22 }}><rect x="6" y="6" width="51" height="51" rx="15" fill={C.red} /><rect x="63" y="6" width="51" height="51" rx="15" fill={C.blue} /><rect x="6" y="63" width="51" height="51" rx="15" fill={C.gold} /><rect x="63" y="63" width="51" height="51" rx="15" fill={C.green} /></svg>
  /battle<div style={{ width: 4, height: 50, background: '#fff', marginLeft: 6 }} /><span style={{ marginLeft: 'auto', color: '#a3a5b0', fontSize: 36, fontWeight: 500 }}># class-1a</span>
</div>

export const pieces: Piece[] = [
  { id: 'book', w: 1080, loop: 6, poster: 3, alt: 'A course reader lies open. The text turns into a map with a road, a windmill and lessons 2.1, 2.2 and 2.3', View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: C.violet }}><Scene w={1080} t={t} build={book} ink="#8c84a8" /></div> },
  { id: 'quiz', w: 1040, loop: 5, poster: 0.6, alt: 'A quiz battle question with four coloured answers. Astronomy is correct', View: Quiz },
  { id: 'cards', w: 640, alt: 'Flashcard: a stakeholder is a person or group with an interest in the organisation. Buttons: Again, Hard, Good, Easy', View: () => <div style={{ position: 'absolute', inset: 0, background: '#ffe2b8' }}><Scene w={640} build={cards} ink="#9a93ad" /></div> },
  { id: 'podium', w: 760, alt: 'Three players on the podium of a quiz battle that was started in Discord with /battle', View: () => <div style={{ position: 'absolute', inset: 0, background: '#8fc0ff' }}><Scene w={760} build={podium} ink="#7f86a0" /><Slash /></div> },
]
