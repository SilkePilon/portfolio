import * as THREE from 'three'
import { solid, slab, Spring, clamp, smooth, type Num } from '../kit'
import { diamond, pane, TONE } from './diamond'
import type { Part, State } from '../part'

const R = 0.182, WIDE = 0.15, TOP = 0.355, LEFT = -0.045, RIGHT = 0.045, START = 0.245, END = -0.17, TIP = -0.365, HEAD = 0.15, THICK = 0.034
type V = [number, number]

function middle() {
  const pts: V[] = [], line = (a: V, b: V) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02); for (let i = 0; i < n; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]) }
  const arc = (x: number, y: number, from: number, to: number) => { for (let i = 0; i < 28; i++) { const a = from + ((to - from) * i) / 28; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]) } }
  line([START, TOP], [LEFT, TOP]); arc(LEFT, TOP - R, Math.PI / 2, Math.PI * 1.5)
  line([LEFT, TOP - 2 * R], [RIGHT, TOP - 2 * R]); arc(RIGHT, TOP - 3 * R, Math.PI / 2, -Math.PI / 2)
  line([RIGHT, TOP - 4 * R], [END, TOP - 4 * R]); pts.push([END, TOP - 4 * R])
  return pts
}
function sides(pts: V[], w: number) {
  const L: V[] = [], Rr: V[] = []
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; L.push([p[0] + (n[0] * w) / 2, p[1] + (n[1] * w) / 2]); Rr.push([p[0] - (n[0] * w) / 2, p[1] - (n[1] * w) / 2]) })
  return [L, Rr]
}

export function road(focus: Num): Part {
  const { root } = diamond(focus), pts = middle(), [L, Rr] = sides(pts, WIDE), y = TOP - 4 * R, all = new THREE.Group()
  const outline = [...L, [END, y - HEAD], [TIP, y], [END, y + HEAD], ...Rr.reverse()] as V[]
  const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(...p)))
  all.add(solid(slab(shape, THICK, 4), { color: TONE.ink, focus, casts: true })); all.position.set(0.035, 0.008, 0); all.scale.set(0.95, 0.95, 1); root.add(all)

  const [l, r] = sides(pts, 0.03), at: number[] = [], uv: number[] = [], idx: number[] = []; let far = 0
  pts.forEach((p, i) => { if (i) far += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); at.push(...l[i], 0, ...r[i], 0); uv.push(far, 0, far, 1); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  const u = { uRun: { value: 0 }, uOn: { value: 0 }, uFar: { value: far } }
  const marks = pane(g, `uniform float uRun, uOn, uFar;
    vec4 paint() {
      float s = fract((vUv.x - uRun) / 0.15), e = fwidth(vUv.x / 0.15) + 0.001, on = smoothstep(0.0, e, s) * (1.0 - smoothstep(0.52, 0.52 + e, s));
      float ends = smoothstep(0.04, 0.05, vUv.x) * (1.0 - smoothstep(uFar - 0.03, uFar - 0.02, vUv.x)), grown = step(vUv.x, uOn * (uFar + 0.1));
      return vec4(vec3(0.96), on * ends * grown);
    }`, u, focus)
  marks.position.z = THICK + 0.002; (marks.material as THREE.ShaderMaterial).side = THREE.DoubleSide; all.add(marks)

  const on = new Spring(0, 60, 15); let run = 0
  return { root, step(dt: number, s: State) {
    on.to = s.hover > 0.3 ? 1 : 0; if (s.calm) on.set(on.to); else on.step(dt)
    if (on.x > 0.002 && !s.calm) run += dt * (0.32 + 0.9 * smooth(clamp(1 - s.pressed / 0.9)))
    u.uOn.value = clamp(on.x); u.uRun.value = run; marks.visible = on.x > 0.004
  } }
}
