import { Spring, clamp, type Num, type Ctx } from '../kit'
import { bar, drawCase } from '../sign-walker'
import { diamond, patch, TONE } from './diamond'
import type { Part, State } from '../part'

const INK = TONE.ink, FLOOR = 40, X = 5
type V = [number, number]

function still(c: Ctx) {
  c.save(); c.translate(X, 0); c.fillStyle = INK
  c.fillRect(-48, 8.4, 47, 3.6); c.fillRect(-45, 12, 3.6, FLOOR - 12); c.fillRect(-6.4, 12, 3.6, FLOOR - 12)
  c.beginPath(); c.roundRect(4, 23.6, 22, 3.6, 1.2); c.fill(); c.fill(bar([[25.4, 25], [29.4, -7]], 3.6)); c.fillRect(13.4, 27, 3.4, FLOOR - 29); c.beginPath(); c.roundRect(3.6, FLOOR - 3.4, 23, 3.4, 1.2); c.fill()
  c.save(); c.translate(-24.4, FLOOR - 20.2); c.scale(0.83, 0.83); drawCase(c, INK, TONE.plate); c.restore()
  c.restore()
}

function person(c: Ctx, tap: number, nod: number, lit: number) {
  c.save(); c.translate(X, 0)
  const hip: V = [16, 18], chest: V = [13.2, -12], sh: V = [11.6, -9.4], elbow: V = [4.6, 3.4], hand: V = [-9.6, 4.4 - tap * 1.6]
  const lay = (p: Path2D, gap: number) => { c.lineJoin = 'round'; c.strokeStyle = TONE.plate; c.lineWidth = gap * 2; if (gap) c.stroke(p); c.fillStyle = INK; c.fill(p) }
  lay(bar([chest, hip, [-4.4, 18], [-1.4 + 0.6, FLOOR]], [14, 10.4, 9, 9], 1), 0)
  c.fillStyle = INK; c.beginPath(); c.roundRect(-31, 5.4, 20, 2.2, 0.8); c.fill(); c.fill(bar([[-30, 6.6], [-37.4, -12.6]], 2.4))
  if (lit > 0.01) { c.globalAlpha = lit; c.fillStyle = '#fff'; const p = new Path2D('M-34.4 -11 L-28.4 4.2 L-14 4.2 L-14 -2 Z'); c.globalAlpha = lit * 0.55; c.fill(p); c.globalAlpha = 1 }
  lay(bar([sh, elbow, hand], 7.4), 2)
  const skull = new Path2D(); skull.arc(10.4 - nod * 1.1, -12 - 2.1 - 9 + nod * 0.7, 8.4, 0, 7); lay(skull, 2.1)
  c.restore()
}

export function desk(focus: Num): Part {
  let tap = 0, nod = 0, lit = 0
  const { root } = diamond(focus, { art: still }), box = [-34, -36, 62, 78] as const
  const move = patch(focus, ...box, c => { c.fillStyle = TONE.plate; c.fillRect(...box); still(c); person(c, tap, nod, lit) }); root.add(move.mesh)
  const on = new Spring(0, 90, 16); let seen = [0, 0, 0]
  return { root, step(dt: number, s: State) {
    on.to = s.hover > 0.3 ? 1 : 0; if (s.calm) on.set(on.to); else on.step(dt)
    const k = clamp(on.x), t = s.t
    tap = s.calm ? 0 : k * Math.max(0, Math.sin(t * 23)) * (Math.sin(t * 3.1) > -0.55 ? 1 : 0); nod = k * (0.6 + (s.calm ? 0 : 0.4 * Math.sin(t * 2.2))); lit = k
    const now = [tap, nod, lit]; if (now.every((v, i) => Math.abs(v - seen[i]) < 0.03)) return
    seen = now; move.redraw()
  } }
}
