import * as THREE from 'three'
import type { Id } from './pole'
import type { Shot } from './opening'
import { U, gateChunk, type View } from './kit'

export type Piece = Id | 'rest'
export const PIECES: Piece[] = ['rest', 'me', 'contact', 'resend', 'work', 'signal', 'ask']
export const LAYER = { full: 8, draft: 16 }
export type Lanes = Map<THREE.Object3D, 0 | 1 | 2>
type Gate = { value: THREE.Vector4[] }

const STEP = 0.35
const FLOATS = 13
const SMOOTH = 0, EDGE = 1, OPEN = 2

type V = THREE.Vector3
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

class Bag {
  a = new Float32Array(4096); n = 0
  need(k: number) { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a.subarray(0, this.n)); this.a = b } }
  v(p: V) { this.a[this.n++] = p.x; this.a[this.n++] = p.y; this.a[this.n++] = p.z }
  get out() { return this.a.slice(0, this.n) }
}

class Sketch {
  body = new Bag(); lines = new Bag()
  tri(a: V, b: V, c: V) { this.body.need(9); this.body.v(a); this.body.v(b); this.body.v(c) }
  quad(a: V, b: V, c: V, d: V) { this.tri(a, b, c); this.tri(a, c, d) }
  line(a: V, b: V, n: V, m: V, kind: number) { const l = this.lines; l.need(FLOATS); l.v(a); l.v(b); l.v(n); l.v(m); l.a[l.n++] = kind }

  prism(ring: V[], axis: V, low: number, high: number) {
    const n = ring.length, end = (at: number) => ring.map(p => p.clone().addScaledVector(axis, at - p.dot(axis))), A = end(low), B = end(high), mid = vec()
    for (const p of A) mid.addScaledVector(p, 1 / n)
    const area = vec(); for (let i = 0; i < n; i++) area.add(A[i].clone().sub(mid).cross(A[(i + 1) % n].clone().sub(mid)))
    const sense = Math.sign(area.dot(axis)) || 1, long: number[] = [], walls: V[] = [], down = axis.clone().negate()
    for (let i = 0; i < n; i++) { const e = A[(i + 1) % n].clone().sub(A[i]); long.push(e.length()); walls.push(e.cross(axis).multiplyScalar(sense).normalize()) }
    let round = 0; for (const l of long) round += l
    let turned = 0, gone = 1
    const first = long.indexOf(Math.max(...long))
    for (let k = 1; k <= n; k++) {
      const i = (first + k) % n, before = (i + n - 1) % n, angle = walls[before].angleTo(walls[i])
      turned += angle; gone += long[before]
      const corner = angle > 0.55, straight = Math.max(long[before], long[i]) > 0.09 && round > 0.7
      const show = corner || (straight && angle > 0.015) || (turned >= STEP - 0.02 && gone > 0.0165)
      this.line(A[i], B[i], walls[before], walls[i], show ? EDGE : SMOOTH)
      if (show) turned = gone = 0
      const j = (i + 1) % n
      this.line(A[i], A[j], walls[i], down, EDGE); this.line(B[i], B[j], walls[i], axis, EDGE)
      this.quad(A[i], A[j], B[j], B[i])
    }
    const u = A[(first + 1) % n].clone().sub(A[first]).normalize(), w = axis.clone().cross(u), flat = A.map(p => new THREE.Vector2(p.dot(u), p.dot(w)))
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) { this.tri(A[a], A[b], A[c]); this.tri(B[a], B[b], B[c]) }
  }

  tube(rings: V[][], closed: boolean, r: number) {
    const mids = rings.map(q => { const m = vec(); for (const p of q) m.addScaledVector(p, 1 / q.length); return m }), way = mids.map((m, i) => mids[Math.min(i + 1, mids.length - 1)].clone().sub(mids[Math.max(0, i - 1)]).normalize())
    const keep: number[] = [0]
    for (let i = 1; i < rings.length - 1; i++) {
      const last = keep[keep.length - 1], turn = way[last].angleTo(way[i])
      if (turn > 0.17 || (turn > 0.004 && way[last].angleTo(way[i - 1]) <= 0.004 && i - 1 > last && keep.push(i - 1))) keep.push(i)
    }
    if (keep[keep.length - 1] !== rings.length - 1) keep.push(rings.length - 1)
    const s = rings[0].length, every = Math.max(1, Math.round(STEP / ((Math.PI * 2) / s)), Math.ceil(0.0125 / ((Math.PI * 2 * r) / s)))
    const face = (a: number, j: number) => { const p = rings[keep[a]][j], q = rings[keep[a]][(j + 1) % s], o = rings[keep[a + 1]][j]; return q.clone().sub(p).cross(o.clone().sub(p)).normalize() }
    const N: V[][] = []; for (let a = 0; a < keep.length - 1; a++) N.push(Array.from({ length: s }, (_, j) => face(a, j)))
    if (N[0][0].dot(rings[0][0].clone().sub(mids[0])) < 0) for (const row of N) for (const v of row) v.negate()
    for (let a = 0; a < keep.length - 1; a++) for (let j = 0; j < s; j++) {
      const p = rings[keep[a]], q = rings[keep[a + 1]], k = (j + 1) % s
      this.quad(p[j], p[k], q[k], q[j])
      this.line(p[j], q[j], N[a][(j + s - 1) % s], N[a][j], j % every ? SMOOTH : EDGE)
      if (a > 0) this.line(p[j], p[k], N[a - 1][j], N[a][j], r > 0.025 && way[keep[a - 1]].angleTo(way[keep[a + 1]]) > 0.1 ? EDGE : SMOOTH)
    }
    if (!closed) for (const [ring, n] of [[rings[0], way[0].clone().negate()], [rings[rings.length - 1], way[way.length - 1]]] as const) for (let j = 0; j < s; j++) { this.line(ring[j], ring[(j + 1) % s], n, n, OPEN); this.tri(ring[0], ring[j], ring[(j + 1) % s]) }
  }

  net(at: (i: number, j: number) => V, n: number, m: number, o: { side: number; across: number; out: number[]; rim?: boolean; body?: boolean }) {
    const N: V[][] = []
    for (let i = 0; i < n; i++) { N.push([]); for (let j = 0; j < m; j++) { const p = at(i, j), q = at(i + 1, j + 1), c = at(i + 1, j).sub(at(i, j + 1)); N[i].push(q.sub(p).cross(c).multiplyScalar(o.side).normalize()) } }
    const near = (i: number, j: number) => N[Math.min(n - 1, Math.max(0, i))][Math.min(m - 1, Math.max(0, j))]
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const p = at(i, j)
      if (j < m) this.line(p, at(i, j + 1), near(i - 1, j), near(i, j), i % o.across === 0 && i > 0 && i < n ? EDGE : SMOOTH)
      if (i < n) this.line(p, at(i + 1, j), near(i, j - 1), near(i, j), j === m && o.rim ? OPEN : o.out.includes(j) ? EDGE : SMOOTH)
      if (o.body !== false && i < n && j < m) this.quad(p, at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
    }
  }
}

function read(geo: THREE.BufferGeometry, m: THREE.Matrix4, to: Sketch, k: number) {
  const pos = geo.attributes.position, P = (i: number) => vec().fromBufferAttribute(pos, i).applyMatrix4(m), par = (geo as { parameters?: Record<string, any> }).parameters ?? {}
  const of = geo.userData.of as THREE.BufferGeometry[] | undefined
  if (of) { for (const g of of) read(g, m, to, k); return }
  if (geo.type !== 'SphereGeometry' && geo.type !== 'TubeGeometry') {
    if (!geo.boundingBox) geo.computeBoundingBox()
    const d = geo.boundingBox!.getSize(vec()).multiplyScalar(k).toArray().sort((a, b) => a - b)
    if ((d[0] < 0.036 && d[1] < 0.092) || d[2] < 0.05) return
  }
  if (geo.type === 'ExtrudeGeometry') {
    const o = par.options as { steps?: number; bevelEnabled?: boolean; bevelSegments?: number }, lid = geo.groups[0], bevel = o.bevelEnabled ? o.bevelSegments ?? 0 : 0
    const layers = (o.steps ?? 1) + bevel * 2, walls = (pos.count - lid.count) / 6 / layers, ring: V[] = []
    for (let i = 0; i < walls; i++) ring.push(P(lid.count + (i * layers + bevel) * 6))
    const at = lid.count + bevel * 6, axis = P(at + 5).sub(P(at)).normalize()
    to.prism(ring, axis, P(0).dot(axis), P(lid.count - 1).dot(axis))
  } else if (geo.type === 'LatheGeometry') {
    const pts = par.points as THREE.Vector2[], s = par.segments as number, wide = Math.max(...pts.map(p => p.x)), row = pts.findIndex(p => p.x > wide - 1e-6), ring = Array.from({ length: s }, (_, i) => P(i * pts.length + row))
    const a = P(0), b = P(pts.length - 1), axis = b.clone().sub(a).normalize()
    to.prism(ring, axis, a.dot(axis), b.dot(axis))
  } else if (geo.type === 'CylinderGeometry') {
    const s = par.radialSegments as number, ring = Array.from({ length: s }, (_, i) => P(i)), under = P(par.heightSegments * (s + 1)), axis = ring[0].clone().sub(under).normalize()
    to.prism(ring, axis, under.dot(axis), ring[0].dot(axis))
  } else if (geo.type === 'TubeGeometry') {
    const n = par.tubularSegments as number, s = par.radialSegments as number
    to.tube(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: s }, (_, j) => P(i * (s + 1) + j))), par.closed, par.radius * k)
  } else if (geo.type === 'SphereGeometry') {
    const w = par.widthSegments as number, h = par.heightSegments as number, n = 36, rows = 5
    if (w < 60) return
    to.net((i, j) => P(Math.round((j * h) / rows) * (w + 1) + ((Math.round((i * w) / n)) % w)), n, rows, { side: -1, across: 1e3, out: [], rim: true })
  } else if (geo.type === 'BufferGeometry' && geo.index) {
    const row = geo.index.getX(2), n = pos.count / (row * 2 + 2) - 1, m1 = row - 1, side = (n + 1) * row, thin = 3, cols = n / thin
    to.net((i, j) => P(i * thin * row + j), cols, m1, { side: 1, across: 4, out: [], rim: true })
    to.net((i, j) => P(side + i * thin * row + j), cols, m1, { side: -1, across: 4, out: [2, 4], body: false })
  }
}

const bodyVertex = 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const lineVertex = `
  attribute vec3 a, b, na, nb; attribute float kind;
  uniform vec2 uPx, uJit; uniform float uWide; varying float vD;
  void main() {
    vec3 A = (modelMatrix * vec4(a, 1.0)).xyz, B = (modelMatrix * vec4(b, 1.0)).xyz, eye = normalize(cameraPosition - A);
    float fa = dot(mat3(modelMatrix) * na, eye), fb = dot(mat3(modelMatrix) * nb, eye);
    if (kind < 0.5 ? fa * fb >= 0.0 : kind < 1.5 && fa < 0.0 && fb < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vD = 0.0; return; }
    mat4 m = projectionMatrix * viewMatrix; vec4 p = m * vec4(A + eye * 0.006, 1.0), q = m * vec4(B + eye * 0.006, 1.0);
    vec2 s = (q.xy / q.w - p.xy / p.w) * uPx * 0.5; float l = length(s);
    vec2 d = l > 1e-4 ? s / l : vec2(1.0, 0.0), n = vec2(-d.y, d.x);
    float half_ = uWide * 0.5 + 0.75;
    vec4 c = position.x < 0.5 ? p : q;
    vD = position.y * half_;
    gl_Position = c; gl_Position.xy += ((n * vD - uJit) / uPx * 2.0) * c.w;
  }`
const lineFragment = `
  varying float vD; uniform float uWide, uInk; uniform vec3 uBlue;
  ${gateChunk}
  void main() { float a = clamp(uWide * 0.5 + 0.5 - abs(vD), 0.0, 1.0) * uInk; if (a < 0.004) discard; gl_FragColor = vec4(uBlue * a, a); gate(); }`

export class Draft {
  ms = 0; count = 0
  u = { uPx: { value: new THREE.Vector2(1, 1) }, uJit: { value: new THREE.Vector2() }, uWide: { value: 1 }, uInk: { value: 0 }, uBlue: { value: new THREE.Vector3() } }
  private made: THREE.Mesh[] = []; private corner = new THREE.BufferGeometry()
  private body: THREE.ShaderMaterial[]; private ink: THREE.ShaderMaterial[]

  constructor(root: THREE.Object3D, moves: Set<THREE.Object3D>, skip: Set<THREE.Object3D>, lanes: Lanes, gates: Gate[]) {
    const left = { value: 2 }
    this.body = gates.map(uGateAt => new THREE.ShaderMaterial({ uniforms: { uGate: left, uGateAt }, vertexShader: bodyVertex, fragmentShader: `${gateChunk} void main() { gl_FragColor = vec4(0.0); gate(); }`, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }))
    this.ink = gates.map(uGateAt => new THREE.ShaderMaterial({ uniforms: { ...this.u, uGate: left, uGateAt }, vertexShader: lineVertex, fragmentShader: lineFragment, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false }))
    const t = performance.now(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), all = new Map<string, { of: THREE.Object3D; piece: Piece; lane: number; s: Sketch }>()
    root.updateMatrixWorld()
    const walk = (o: THREE.Object3D, mover: THREE.Object3D, piece: Piece, lane: number) => {
      if (skip.has(o) || !o.visible) return
      lane = lanes.get(o) ?? lane
      if (moves.has(o)) mover = o
      if (o.userData.id) piece = o.userData.id
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && !o.userData.hull && (o.children.some(c => c.userData.hull) || mesh.geometry.type === 'SphereGeometry')) {
        const key = mover.id + piece; let e = all.get(key); if (!e) all.set(key, (e = { of: mover, piece, lane, s: new Sketch() }))
        m.copy(inv.copy(mover.matrixWorld).invert()).multiply(o.matrixWorld)
        read(mesh.geometry, m, e.s, m.getMaxScaleOnAxis())
      }
      for (const c of o.children) walk(c, mover, piece, lane)
    }
    walk(root, root, 'rest', 0)
    this.corner.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); this.corner.setIndex([0, 1, 2, 0, 2, 3])
    for (const { of, piece, lane, s } of all.values()) {
      if (!s.lines.n) continue
      const bodies = new THREE.BufferGeometry(); bodies.setAttribute('position', new THREE.BufferAttribute(s.body.out, 3))
      const g = new THREE.InstancedBufferGeometry(); g.index = this.corner.index; g.setAttribute('position', this.corner.attributes.position); g.instanceCount = s.lines.n / FLOATS
      const data = new THREE.InstancedInterleavedBuffer(s.lines.out, FLOATS); ['a', 'b', 'na', 'nb'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(data, 3, i * 3))); g.setAttribute('kind', new THREE.InterleavedBufferAttribute(data, 1, 12))
      this.count += g.instanceCount
      for (const [geo, mat, order] of [[bodies, this.body[lane], -2], [g, this.ink[lane], 1e4]] as const) {
        const x = new THREE.Mesh(geo, mat); x.frustumCulled = false; x.raycast = () => {}; x.userData.hull = true; x.renderOrder = order
        x.layers.set(LAYER.draft + PIECES.indexOf(piece)); of.add(x); this.made.push(x)
      }
    }
    this.ms = performance.now() - t
  }

  dispose() { for (const m of this.made) { m.removeFromParent(); m.geometry.dispose() } this.made = []; for (const m of [...this.body, ...this.ink]) m.dispose(); this.corner.dispose() }
}

const copyVertex = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const copyFragment = 'varying vec2 vUv; uniform sampler2D uMap; uniform float uShare; void main() { gl_FragColor = texture2D(uMap, vUv) * uShare; }'

export class Sum {
  readonly one = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })
  private all = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })
  private u = { uMap: { value: null as THREE.Texture | null }, uShare: { value: 1 } }
  private mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: copyVertex, fragmentShader: copyFragment, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, premultipliedAlpha: true })
  private tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.mat)
  private cam = new THREE.Camera()
  constructor(private r: THREE.WebGLRenderer) { this.tri.frustumCulled = false }
  size(w: number, h: number) { this.one.setSize(w, h); this.all.setSize(w, h) }
  private put(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget | null, share: number, clear: boolean) {
    const r = this.r, was = r.autoClear
    this.u.uMap.value = from.texture; this.u.uShare.value = share; r.autoClear = clear; r.setRenderTarget(to); r.render(this.tri, this.cam); r.autoClear = was
  }
  add(share: number, first: boolean) { this.put(this.one, this.all, share, first) }
  show() { this.put(this.all, null, 1, true) }
  dispose() { this.one.dispose(); this.all.dispose(); this.mat.dispose(); this.tri.geometry.dispose() }
}

const DAY = new THREE.Vector3(0x0f / 255, 0x6b / 255, 1), NIGHT = new THREE.Vector3(0.36, 0.61, 1)
const LEVELS: [number, number][] = [[24, 1], [12, 0.75], [8, 0.6], [4, 0.6], [1, 1]]
const SHUTTER = 0.6, LONGEST = 44, BUDGET = 9
const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b) } return r }

export class Film {
  draft: Draft
  passes = 1
  level: number
  private sum: Sum; private w = 1; private h = 1; private dpr = 1; private late = 0; private cost = 0.4; private fine = 1; private frame = 0
  private at: Gate[] = [0, 1, 2].map(() => ({ value: [0, 1, 2].map(() => new THREE.Vector4()) })); private half = PIECES.map(() => ({ value: 0 }))

  constructor(private view: View, private scene: THREE.Scene, root: THREE.Object3D, moves: Set<THREE.Object3D>, skip: Set<THREE.Object3D>, private lanes: Lanes, small: boolean) {
    this.draft = new Draft(root, moves, skip, lanes, this.at); this.sum = new Sum(view.renderer); this.level = small ? 1 : 0
    this.tag()
  }

  tag() {
    const walk = (o: THREE.Object3D, k: number, lane: number) => {
      if (o.userData.id) k = PIECES.indexOf(o.userData.id)
      lane = this.lanes.get(o) ?? lane
      if ((o as THREE.Mesh).isMesh && o.layers.mask < 1 << LAYER.draft) { o.layers.enable(LAYER.full + k); const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; if (u?.uGate) { u.uGate = this.half[k]; u.uGateAt = this.at[lane] } }
      for (const c of o.children) walk(c, k, lane)
    }
    walk(this.scene, 0, 0)
  }
  size(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.dpr = dpr; if (w * h * dpr * dpr > 7e6) this.level = Math.max(this.level, 1); this.fit() }
  private fit() { this.fine = LEVELS[this.level][1]; this.sum.size(Math.round(this.w * this.dpr * this.fine), Math.round(this.h * this.dpr * this.fine)) }

  private paint(s: Shot, to: THREE.WebGLRenderTarget | null, than: number, jx: number, jy: number) {
    const { view: v } = this, r = v.renderer, k = to ? this.fine : 1, dpr = this.dpr * k, { w, h } = this, tall = Math.round(h * dpr), some = s.gates.some(l => l.length > 0)
    let mask = 0
    PIECES.forEach((p, i) => { const whole = s.full[p] > than; this.half[i].value = whole ? 0 : 1; if (whole || some) mask |= 1 << (LAYER.full + i); if (!whole) mask |= 1 << (LAYER.draft + i) })
    const px = (n: number, more = 0) => Math.round((Math.round(n * this.dpr) + more * this.dpr) * k)
    s.gates.forEach((l, lane) => this.at[lane].value.forEach((g, i) => { const a = l[i]; if (a && a.w >= 1 && a.h >= 1) g.set(px(a.x, 1), tall - px(a.y + a.h), px(a.x + a.w), tall - px(a.y, 1)); else g.set(1, 1, 0, 0) }))
    this.draft.u.uJit.value.set(-jx, jy); this.draft.u.uPx.value.set(w * dpr, h * dpr); this.draft.u.uWide.value = dpr
    v.window(jx / dpr, jy / dpr, w, h); v.camera.layers.mask = mask
    r.setRenderTarget(to); r.render(this.scene, v.camera)
  }

  draw(s: Shot, dt: number, place: (t: number) => void, reach: (a: number, b: number) => number) {
    const { view: v, scene, draft: d } = this, frame = Math.min(1 / 30, Math.max(1 / 120, dt)), night = U.uNight.value
    d.u.uInk.value = s.lines; d.u.uBlue.value.copy(DAY).lerp(NIGHT, night)
    let far = reach(s.t - frame, s.t), shut = SHUTTER * smooth(3, 10, far)
    if (far * shut > LONGEST) shut = LONGEST / far
    const most = Math.min(LEVELS[this.level][0], Math.max(4, Math.floor(BUDGET / this.cost))), fades = PIECES.some(p => s.full[p] > 0 && s.full[p] < 1)
    let n = shut > 0 ? Math.min(most, Math.max(4, Math.ceil(far * shut * 1.2))) : 1
    if (fades) n = Math.max(n, Math.min(8, most)); if (n < 4) n = 1
    this.passes = n
    place(s.t - frame * shut * 0.5); v.shadow(scene)
    if (n === 1) { place(s.t); this.paint(s, null, 0.5, 0, 0) }
    else {
      const start = halton(++this.frame, 2), t0 = performance.now()
      for (let i = 0; i < n; i++) {
        if (shut > 0) place(s.t - frame * shut * ((i + start) / n)); else if (i === 0) place(s.t)
        this.paint(s, this.sum.one, (((i * 5) % n) + 0.5) / n, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5); this.sum.add(1 / n, i === 0)
      }
      this.sum.show(); place(s.t); this.cost += ((performance.now() - t0) / n - this.cost) * 0.2
      this.late = dt > 0.021 && s.t > 0.5 ? this.late + 1 : 0
      if (this.late > 1 && this.level < LEVELS.length - 1) { this.level++; this.late = -2; this.fit() }
    }
    v.camera.layers.set(0); v.window(0, 0, this.w, this.h)
    v.renderer.getContext().flush()
  }

  warm() { const { view: v, scene } = this; v.aim(); v.shadow(scene); v.camera.layers.mask = -1; v.renderer.setRenderTarget(this.sum.one); v.renderer.render(scene, v.camera); this.sum.add(1, true); v.renderer.setRenderTarget(null); v.camera.layers.set(0) }
  dispose() { for (const h of this.half) h.value = 0; this.draft.dispose(); this.sum.dispose() }
}
const clamp = (x: number, b: number) => Math.min(b, Math.max(0, x))
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
