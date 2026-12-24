'use client'
import { useLayoutEffect, useRef } from 'react'
import { Scene, H, type Kit, type Piece } from './kit'
import { canvasMap } from '@/engine/toon'
import { U, View } from '@/engine/pole/kit'
import { rack } from '@/engine/pole/object-rack'
import { dial, issDial } from './rackscreen'
import { slab } from './shapes'
import { eliteDesk, pi5 } from './devices'
import { Scene as World } from 'three'

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const mix = (a: number, b: number, x: number) => a + (b - a) * x

const CARD = { x: 48, y: 112, w: 500, h: 416 }
function Diff({ y, glow }: { y: number; glow: number }) {
  const row = (text: string, look: React.CSSProperties = {}) => <div style={{ height: 66, display: 'flex', alignItems: 'center', padding: '0 34px', whiteSpace: 'pre', ...look }}>{text}</div>
  return <div style={{ position: 'absolute', left: CARD.x, top: CARD.y + y, width: CARD.w, height: CARD.h, boxSizing: 'border-box', background: '#fff', border: '3px solid #a8a8b0', borderRadius: 34, overflow: 'hidden', font: '500 36px "Host Grotesk Variable"', color: '#17171a', letterSpacing: -0.4 }}>
    <div style={{ height: 96, display: 'flex', alignItems: 'center', padding: '0 34px', background: '#17171a', color: '#fff', font: '700 38px "Host Grotesk Variable"' }}>alloy.yaml</div>
    <div style={{ paddingTop: 22 }}>
      {row('kind: DaemonSet')}{row('image:')}
      {row('\u2212  grafana/alloy:v1.22.1', { background: '#ffe6c4', color: '#b4470a' })}
      {row('+  grafana/alloy:v1.23.0', { background: glow > 0 ? `color-mix(in srgb, #00a862 ${glow * 100}%, #c9f3dd)` : '#c9f3dd', color: glow > 0.5 ? '#fff' : '#007a48', fontWeight: 700 })}
    </div>
  </div>
}

function Booth({ w, tall, middle, x = 0, pitch, turn, roll = 0, line, res }: { w: number; tall: number; middle: number; x?: number; pitch: number; turn: number; roll?: number; line: number; res?: number }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const canvas = document.createElement('canvas'); canvas.style.cssText = `position:absolute;inset:0;width:${w}px;height:${H}px`; box.current!.append(canvas)
    const view = new View(canvas, { preserve: true }), world = new World(), k = 4.6 / 770
    const r = rack({ shadow: true, res, dials: [(c, t) => dial(c, 'nodes', t), (c, t) => dial(c, 'cpu', t), c => issDial(c, 1), (c, t) => dial(c, 'weather', t)] })
    U.uNight.value = 0; r.root.scale.setScalar(k); r.root.position.set(-x * k, -middle * k, 0); r.root.rotation.y = turn; world.add(r.root)
    view.size(w, H, 2); view.tall = tall * k; view.pitch = pitch; view.roll = roll; view.linePx = line; view.aim(); view.draw(world)
    return () => { view.dispose(); canvas.remove() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div ref={box} style={{ position: 'absolute', inset: 0 }} />
}

export const pieces: Piece[] = [
  {
    id: 'rack', w: 540, alt: 'The home rack, a printed KWS Rack v2 with big handles: round displays on top, a row of Raspberry Pis, a white network switch full of cables and three HP EliteDesk minis',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#00a862' }}>
      <Booth w={540} tall={862} middle={377} pitch={-13} turn={-0.52} line={1.7} />
    </div>,
  },
  {
    id: 'close', w: 1080, alt: 'The top of the rack up close: a handle, the round displays and the Raspberry Pis with their network cables',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#ffcf0a' }}>
      <Booth w={1080} tall={262} middle={668} x={-14} pitch={-9} turn={0.36} roll={-3} line={3} res={2.6} />
    </div>,
  },
  {
    id: 'push', w: 1180, loop: 6, poster: 3.2, alt: 'One changed line in a YAML file sends a block to each of the seven nodes, and the sign turns to Synced',
    View: ({ t }) => {
      const out = ease((t - 4.7) / 0.7), drop = pulseAt(t, 0.62, 0.34)
      return <div style={{ position: 'absolute', inset: 0, background: '#cdeedd' }}>
        <Diff y={H * (1 - ease((t - 5) / 0.8))} glow={0} />
        <Diff y={-H * out + drop * 12} glow={ease((t - 0.3) / 0.25) } />
        <Scene w={1180} t={t} line={1.4} build={k => {
          const { scene, THREE, add } = k, world = new THREE.Group(); scene.add(world); world.scale.setScalar(0.96); world.position.set(272, -146, 0); world.rotation.set(0.62, -0.2, 0)
          const nodes = [0, 1, 2, 3, 4, 5, 6].map(i => { const g = new THREE.Group(), small = i > 2; world.add(g); if (small) { pi5(k, g); g.scale.setScalar(1.45) } else { eliteDesk(k, g, i ? 'g6' : 'g5', i === 1 ? 'i5' : 'i7'); g.scale.setScalar(1.02) } g.position.set(small ? (i - 4.5) * 146 : (i - 1) * 200, 0, small ? 110 : -110); return { g, small, x: g.position.x, z: g.position.z, top: small ? 20 : 35 } })
          const S = 44, cubes = nodes.map(() => add(slab(S, S, S, 7, 3), { color: '#3ddc84', shade: 0.2 }, [0, 0, 0], [0, 0, 0], world))
          const post = new THREE.Group(); scene.add(post); post.position.set(292, 0, -260); add(new THREE.CylinderGeometry(9, 9, 340, 30), { paper: 1, shade: 0.13 }, [0, 92, 0], [0, 0, 0], post)
          const sign = new THREE.Group(); sign.position.set(0, 268, 16); post.add(sign)
          const plate = (text: string, color: string, ink: string, back: boolean) => { const g = new THREE.Group(); if (back) g.rotation.x = Math.PI; sign.add(g); add(slab(392, 116, 8, 24), { paper: 1, shade: 0.12 }, [0, 0, 4], [0, 0, 0], g); const map = canvasMap(368, 92, c => { c.fillStyle = color; c.beginPath(); c.roundRect(0, 0, 368, 92, 15); c.fill(); c.fillStyle = ink; c.font = '700 64px "Overpass Variable"'; c.textAlign = 'center'; c.fillText(text, 184, 68) }, 4).map; add(new THREE.PlaneGeometry(368, 92), { map, shade: 0 }, [0, 0, 8.6], [0, 0, 0], g) }
          plate('Synced', '#00a862', '#ffffff', false); plate('Out of sync', '#ffcf0a', '#17171a', true)
          const inv = new THREE.Matrix4(), from = new THREE.Vector3()
          return t => {
            sign.rotation.x = Math.PI * (1 - ease((t - 2.5) / 0.6) + ease((t - 5.1) / 0.6))
            world.updateMatrixWorld(); inv.copy(world.matrixWorld).invert(); from.set(CARD.x + CARD.w - 90 - 590, 320 - (CARD.y + 383), 60).applyMatrix4(inv)
            nodes.forEach((n, i) => {
              const order = [2, 4, 6, 1, 3, 5, 0][i], t0 = 0.62 + order * 0.13, f = clamp((t - t0) / 0.95), hit = t - t0 - 0.95, sink = ease((t - 4.1 - order * 0.05) / 0.5), c = cubes[i]
              const bump = hit > 0 && hit < 0.6 ? Math.sin(hit * 16) * Math.exp(-hit * 7) : 0
              const y1 = n.top + S / 2 + 1
              c.position.set(mix(from.x, n.x, f), mix(from.y, y1, f) + 4 * 190 * f * (1 - f) - bump * 8 - sink * (S + 2), mix(from.z, n.z, f)); c.rotation.set(0, f * Math.PI, f * Math.PI)
              c.scale.set(ease(f / 0.12) * (1 + bump * 0.14), ease(f / 0.12) * (1 - bump * 0.2), ease(f / 0.12)); c.visible = f > 0 && sink < 1
              n.g.position.y = -bump * 9
            })
          }
        }} />
      </div>
    },
  },
  {
    id: 'nodes', w: 820, alt: 'The seven nodes of the cluster: a stack of three HP EliteDesk minis with four Raspberry Pi 5s around it, each with its fan and silver cooler',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#ececf0' }}>
      <Scene w={820} line={1.15} build={k => {
        const { scene, THREE } = k, g = new THREE.Group(); scene.add(g); g.rotation.x = 0.68; g.position.set(0, -44, 0); const w = new THREE.Group(); g.add(w); w.rotation.y = -0.62; w.scale.setScalar(1.86)
        const at = (x: number, y: number, z: number) => { const n = new THREE.Group(); n.position.set(x, y, z); w.add(n); return n }
        eliteDesk(k, at(-66, 0, -40), 'g5', 'i7'); eliteDesk(k, at(-66, 34.6, -40), 'g6', 'i5'); eliteDesk(k, at(-66, 69.2, -40), 'g6', 'i7')
        for (const [x, z] of [[80, -66], [80, 12], [80, 90], [-28, 90]]) pi5(k, at(x, 0, z))
      }} />
    </div>,
  },
]
function pulseAt(t: number, at: number, d: number) { const x = (t - at + d / 2) / d; return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0 }
