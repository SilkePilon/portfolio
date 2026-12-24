import * as THREE from 'three'

THREE.ColorManagement.enabled = false

export const U = {
  uKey: { value: new THREE.Vector3(-0.3, 0.86, 0.62).normalize() },
  uShadow: { value: null as THREE.Texture | null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowPx: { value: new THREE.Vector2(1, 1) },
  uReach: { value: 1.7 },
  uNight: { value: 0 },
  uLine: { value: 0.001 },
  uGrow: { value: 1 },
  uTime: { value: 0 },
  uGate: { value: 0 },
  uGateAt: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
}

export type Num = { value: number }

const solidVertex = `
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

export const shadowChunk = `
  uniform sampler2D uShadow; uniform mat4 uShadowMat; uniform vec2 uShadowPx; uniform float uReach;
  float shadowAt(vec3 w) {
    vec3 s = (uShadowMat * vec4(w, 1.0)).xyz;
    if (any(lessThan(s.xy, vec2(0.01))) || any(greaterThan(s.xy, vec2(0.99)))) return 0.0;
    vec2 p = s.xy * uShadowPx - 0.5, f = fract(p); ivec2 b = ivec2(floor(p));
    float sum = 0.0;
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
      float d = s.z - texelFetch(uShadow, b + ivec2(x, y), 0).r;
      vec2 k = clamp(vec2(2.0) - abs(vec2(float(x), float(y)) - f), 0.0, 1.0) / 3.0;
      sum += k.x * k.y * step(0.035, d) * step(d, uReach);
    }
    return smoothstep(0.34, 0.66, sum);
  }`

export const focusChunk = `
  uniform float uFocus, uNight;
  vec3 focused(vec3 c) {
    float l = dot(c, vec3(0.30, 0.56, 0.14));
    vec3 day = vec3(mix(l, 1.0, 0.30)), night = vec3(mix(l, 0.13, 0.45)) * vec3(0.97, 0.98, 1.04);
    return mix(mix(mix(day, night, uNight), c, min(uFocus, 1.0)), vec3(mix(1.0, 0.9, uNight)), max(uFocus - 1.0, 0.0));
  }`

export const gateChunk = `
  uniform float uGate; uniform vec4 uGateAt[3];
  void gate() {
    if (uGate < 0.5) return;
    bool past = false; vec2 p = gl_FragCoord.xy;
    for (int i = 0; i < 3; i++) past = past || (all(greaterThan(p, uGateAt[i].xy)) && all(lessThan(p, uGateAt[i].zw)));
    if (past != (uGate < 1.5)) discard;
  }`

const solidFragment = `
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  uniform vec3 uColor, uKey, uBackColor; uniform sampler2D uMap; uniform float uHasMap, uFlat, uPaper, uTakes, uAlpha, uShadeBy, uLit;
  ${shadowChunk}
  ${focusChunk}
  ${gateChunk}
  void main() {
    vec4 t = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    vec3 c = gl_FrontFacing ? uColor * t.rgb : uBackColor;
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float l = dot(n, uKey);
    float e = max(fwidth(l), 0.002);
    float band = smoothstep(0.30 - e, 0.30 + e, l) * (1.0 - smoothstep(0.47 - e, 0.47 + e, l));
    float under = 1.0 - smoothstep(-0.42 - e, -0.42 + e, l);
    float tone = 1.0 - (0.048 * band + 0.035 * under) * uShadeBy * (1.0 - uFlat);
    vec3 metal = c * vec3(0.165, 0.17, 0.196) + band * 0.035 * (1.0 - uFlat);
    vec3 paint = c * 0.86;
    c = mix(c * tone, mix(paint, metal, uPaper), uNight * (1.0 - uLit));
    float s = uTakes > 0.0 ? shadowAt(vW + n * 0.012) * smoothstep(0.0, 0.06, l) * uTakes : 0.0;
    c *= mix(vec3(1.0), mix(vec3(0.742, 0.742, 0.75), vec3(0.52), uNight), s);
    c = focused(c);
    gl_FragColor = vec4(c * a, a);
    gate();
  }`

const hullVertex = `
  attribute vec3 off; uniform float uLine, uGrow, uLineBy;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    float far = (projectionMatrix * viewMatrix * w).w;
    vec3 d = mat3(modelMatrix) * off / length(modelMatrix[0].xyz);
    w.xyz += d * uLine * far * uGrow * uLineBy;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

const hullFragment = `
  uniform float uFocus, uNight, uAlpha;
  ${gateChunk}
  void main() {
    vec3 day = mix(vec3(0.835), vec3(0.735, 0.735, 0.745), min(uFocus, 1.0)), night = mix(vec3(0.27), vec3(0.37, 0.375, 0.42), min(uFocus, 1.0));
    gl_FragColor = vec4(mix(day, night, uNight) * uAlpha, uAlpha);
    gate();
  }`

export type Look = {
  color?: string
  map?: THREE.Texture | null
  flat?: boolean
  paper?: number
  lit?: number
  takes?: number
  casts?: boolean
  bare?: boolean
  line?: number
  alpha?: number
  shade?: number
  side?: THREE.Side
  back?: string
  focus?: Num
}

const rgb = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b) }
export const CASTS = 1

export function solid(geo: THREE.BufferGeometry, look: Look = {}) {
  const alpha = { value: look.alpha ?? 1 }, focus = look.focus ?? { value: 1 }
  const soft = !!look.map || alpha.value < 1
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...U, uFocus: focus, uAlpha: alpha,
      uColor: { value: rgb(look.color ?? '#ffffff') }, uBackColor: { value: rgb(look.back ?? '#ffffff') },
      uMap: { value: look.map ?? null }, uHasMap: { value: look.map ? 1 : 0 }, uFlat: { value: look.flat ? 1 : 0 },
      uPaper: { value: look.paper ?? (look.color || look.map ? 0 : 1) }, uTakes: { value: look.takes ?? 1 }, uShadeBy: { value: look.shade ?? 1 }, uLit: { value: look.lit ?? 0 },
    },
    vertexShader: solidVertex, fragmentShader: solidFragment, side: look.side ?? THREE.FrontSide,
    transparent: soft, premultipliedAlpha: true, depthWrite: true,
  })
  const m = new THREE.Mesh(geo, mat)
  if (look.casts) m.layers.enable(CASTS)
  if (!look.bare) m.add(hull(geo, { focus, alpha, line: look.line }))
  return m
}

export function hull(geo: THREE.BufferGeometry, look: { focus?: Num; alpha?: Num; line?: number } = {}) {
  if (!geo.attributes.off) miter(geo)
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...U, uFocus: look.focus ?? { value: 1 }, uAlpha: look.alpha ?? { value: 1 }, uLineBy: { value: look.line ?? 1 } },
    vertexShader: hullVertex, fragmentShader: hullFragment, side: THREE.BackSide, premultipliedAlpha: true,
  }))
  m.renderOrder = -1
  m.userData.hull = true
  m.raycast = () => {}
  return m
}

function miter(geo: THREE.BufferGeometry) {
  const p = geo.attributes.position, idx = geo.index, tri = (idx ? idx.count : p.count) / 3
  const at = (i: number) => (idx ? idx.getX(i) : i)
  const key = (i: number) => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`
  const keys = Array.from({ length: p.count }, (_, i) => key(i)), sets = new Map<string, THREE.Vector3[]>()
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let t = 0; t < tri; t++) {
    const ids = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)]
    a.fromBufferAttribute(p, ids[0]); b.fromBufferAttribute(p, ids[1]); c.fromBufferAttribute(p, ids[2])
    const n = b.clone().sub(a).cross(c.clone().sub(a))
    if (n.lengthSq() < 1e-16) continue
    n.normalize()
    for (const i of ids) {
      const l = sets.get(keys[i]) ?? []
      if (!l.some(o => o.dot(n) > 0.995)) l.push(n)
      sets.set(keys[i], l)
    }
  }
  const done = new Map<string, THREE.Vector3>()
  sets.forEach((ns, k) => {
    const d = new THREE.Vector3()
    for (let r = 0; r < 24; r++) for (const n of ns) d.addScaledVector(n, (1 - d.dot(n)) * 0.7)
    if (d.length() > 1.7) d.setLength(1.7)
    done.set(k, d)
  })
  const off = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { const d = done.get(keys[i]); if (d) d.toArray(off, i * 3) }
  geo.setAttribute('off', new THREE.BufferAttribute(off, 3))
}

export const setLook = (o: THREE.Object3D, name: string, value: unknown) => o.traverse(m => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.[name]) u[name].value = value })

type P2 = [number, number]

export function rounded(points: P2[], r: number | number[]) {
  const s = new THREE.Shape(), n = points.length
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], want = Array.isArray(r) ? r[i] : r
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1])
    const ua: P2 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub: P2 = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb]
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1])))
    const t = Math.min(want / Math.tan(ang / 2), la / 2, lb / 2), rad = t * Math.tan(ang / 2)
    const k = (4 / 3) * Math.tan((Math.PI - ang) / 4) * rad
    const A: P2 = [p[0] + ua[0] * t, p[1] + ua[1] * t], B: P2 = [p[0] + ub[0] * t, p[1] + ub[1] * t]
    if (i === 0) s.moveTo(...A); else s.lineTo(...A)
    s.bezierCurveTo(A[0] - ua[0] * k, A[1] - ua[1] * k, B[0] - ub[0] * k, B[1] - ub[1] * k, ...B)
  })
  s.closePath()
  return s
}
export const rect = (w: number, h: number, r: number) => rounded([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r)

export function inset(points: P2[], d: number): P2[] {
  const n = points.length, area = points.reduce((s, p, i) => s + p[0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * p[1], 0), sg = Math.sign(area)
  return points.map((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n]
    const na = norm([-(p[1] - a[1]) * sg, (p[0] - a[0]) * sg]), nb = norm([-(b[1] - p[1]) * sg, (b[0] - p[0]) * sg])
    const k = d / (1 + na[0] * nb[0] + na[1] * nb[1])
    return [p[0] + (na[0] + nb[0]) * k, p[1] + (na[1] + nb[1]) * k]
  })
}
const norm = (v: P2): P2 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l] }

export const slab = (shape: THREE.Shape, depth: number, curve = 16, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: curve }).translate(0, 0, bevel)

export function sheet(shape: THREE.Shape, curve = 24) {
  const g = new THREE.ShapeGeometry(shape, curve)
  g.computeBoundingBox()
  const b = g.boundingBox!, p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y))
  return g
}

export function pipe(points: [number, number, number][], r: number, bend = 0.19, sides = 20) {
  const v = points.map(p => new THREE.Vector3(...p)), path = new THREE.CurvePath<THREE.Vector3>()
  let from = v[0]
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i].clone().sub(v[i - 1]), b = v[i + 1].clone().sub(v[i]), k = Math.min(bend, a.length() / 2, b.length() / 2)
    const A = v[i].clone().addScaledVector(a.normalize(), -k), B = v[i].clone().addScaledVector(b.normalize(), k)
    path.add(new THREE.LineCurve3(from, A)); path.add(new THREE.QuadraticBezierCurve3(A, v[i], B)); from = B
  }
  path.add(new THREE.LineCurve3(from, v[v.length - 1]))
  return new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 60 * v.length, r, sides, false)
}

export function drum(r: number, h: number, soft = 0.02, sides = 48) {
  const pts = [new THREE.Vector2(0.0001, -h / 2)]
  for (const [y, a0] of [[-h / 2 + soft, -Math.PI / 2], [h / 2 - soft, 0]] as const) for (let i = 0; i <= 5; i++) { const a = a0 + (i / 5) * (Math.PI / 2); pts.push(new THREE.Vector2(r - soft + Math.cos(a) * soft, y + Math.sin(a) * soft)) }
  pts.push(new THREE.Vector2(0.0001, h / 2))
  return new THREE.LatheGeometry(pts, sides)
}

export function wrap(r: number, w: number, h: number, at = 0) {
  const t = Math.min(Math.PI * 2, w / r)
  return new THREE.CylinderGeometry(r, r, h, Math.max(12, Math.ceil(t * 16)), Math.max(1, Math.ceil(h / 0.05)), true, at - t / 2, t)
}

export type Ctx = CanvasRenderingContext2D

export function print(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void, res = 2) {
  const el = document.createElement('canvas')
  el.width = Math.round(w * res); el.height = Math.round(h * res)
  const c = el.getContext('2d', { willReadFrequently: true })!, map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.NoColorSpace; map.anisotropy = 16; map.premultiplyAlpha = false
  const redraw = (d = draw) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(res, 0, 0, res, 0, 0); d(c, w, h); map.needsUpdate = true }
  redraw()
  return { map, redraw, canvas: el }
}

export function cut(c: Ctx, path: Path2D, fill: string, o: { shade?: string; dy?: number; dx?: number; blur?: number; rule?: CanvasFillRule } = {}) {
  const k = c.getTransform().a
  c.save(); c.fillStyle = fill; c.fill(path, o.rule ?? 'nonzero'); c.clip(path, o.rule ?? 'nonzero')
  const far = 9000, hole = new Path2D()
  hole.rect(-4000, -4000, 8000, 8000); hole.addPath(path)
  c.shadowColor = o.shade ?? 'rgba(0,0,0,.2)'; c.shadowBlur = (o.blur ?? 9) * k; c.shadowOffsetX = (far + (o.dx ?? 0)) * k; c.shadowOffsetY = (o.dy ?? 6) * k
  c.translate(-far, 0); c.fillStyle = '#000'; c.fill(hole, 'evenodd')
  c.restore()
}

export function raised(c: Ctx, path: Path2D, fill: string, shade: string, o: { dx?: number; dy?: number; blur?: number; rule?: CanvasFillRule } = {}) {
  const k = c.getTransform().a
  c.save(); c.shadowColor = shade; c.shadowBlur = (o.blur ?? 1.2) * k; c.shadowOffsetX = (o.dx ?? 2.4) * k; c.shadowOffsetY = (o.dy ?? 3) * k
  c.fillStyle = fill; c.fill(path, o.rule ?? 'nonzero'); c.restore()
}

export { Spring, clamp, mix, smooth, easeOut, easeInOut } from '../toon'

const depthMat = new THREE.ShaderMaterial({
  vertexShader: 'varying float vZ; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vZ = -(modelViewMatrix * vec4(position, 1.0)).z; }',
  fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(vZ, 0.0, 0.0, 1.0); }', side: THREE.DoubleSide,
})

const KEY = U.uKey.value.clone(), UP = new THREE.Vector3(0, 1, 0), FAR = new THREE.Color(900, 0, 0)

export class View {
  renderer: THREE.WebGLRenderer
  camera = new THREE.PerspectiveCamera(5, 1, 1, 200)
  linePx = 1.7
  tall = 4.8
  pitch = 13.5
  roll = 4.4
  centre = { x: 0, y: 0 }
  look = new THREE.Vector3()
  turn = 0
  private round = new THREE.Quaternion(); private seen = new THREE.Vector3(); private fwd = new THREE.Vector3()
  private light = new THREE.OrthographicCamera(-3.2, 3.2, 4.2, -4.2, 0, 24)
  private map: THREE.WebGLRenderTarget
  private w = 1; private h = 1

  constructor(canvas: HTMLCanvasElement, opts: { preserve?: boolean; small?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: opts.preserve })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0, 0)
    const wide = opts.small ? 1200 : 1900, type = this.renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType
    this.map = new THREE.WebGLRenderTarget(wide, Math.round((wide * 8.4) / 6.4), { type, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true })
    U.uShadow.value = this.map.texture; U.uShadowPx.value.set(this.map.width, this.map.height)
    this.light.layers.set(CASTS)
  }

  size(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); if (!this.centre.x) this.centre = { x: w / 2, y: h / 2 } }

  aim() {
    const c = this.camera, d2r = Math.PI / 180, dist = this.tall / 2 / Math.tan((c.fov * d2r) / 2)
    const p = this.pitch * d2r, fwd = this.fwd.set(0, Math.sin(p), -Math.cos(p))
    this.seen.copy(this.look); U.uKey.value.copy(KEY)
    c.position.copy(this.look).addScaledVector(fwd, -dist); c.rotation.set(p, 0, this.roll * d2r)
    if (this.turn) { const q = this.round.setFromAxisAngle(UP, -this.turn); c.position.applyQuaternion(q); c.quaternion.premultiply(q); this.seen.applyQuaternion(q); U.uKey.value.applyQuaternion(q) }
    c.near = Math.max(1, dist - 14); c.far = dist + 14; c.aspect = this.w / this.h
    this.window(0, 0, this.w, this.h); c.updateMatrixWorld()
    U.uLine.value = (this.linePx * 2 * Math.tan((c.fov * d2r) / 2)) / this.h
  }
  window(x: number, y: number, w: number, h: number) {
    this.camera.setViewOffset(this.w, this.h, this.w / 2 - this.centre.x + x, this.h / 2 - this.centre.y + y, w, h)
    this.camera.updateProjectionMatrix()
  }

  private send(scene: THREE.Scene) {
    scene.traverse(o => {
      const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (!m?.uniforms) return
      let maps = this.maps.get(m); if (!maps) this.maps.set(m, (maps = Object.keys(m.uniforms).filter(k => k !== 'uShadow' && (m.uniforms[k].value as THREE.Texture | null)?.isTexture)))
      for (const k of maps) { const t = m.uniforms[k].value as THREE.Texture | null; if (t?.version && this.sent.get(t) !== t.version) { this.sent.set(t, t.version); this.renderer.initTexture(t) } }
    })
  }
  private maps = new WeakMap<THREE.Material, string[]>(); private sent = new WeakMap<THREE.Texture, number>()

  shadow(scene: THREE.Scene) {
    const l = this.light, k = U.uKey.value, r = this.renderer
    this.send(scene)
    U.uShadow.value = this.map.texture; U.uShadowPx.value.set(this.map.width, this.map.height)
    l.position.copy(this.seen).addScaledVector(k, 12); l.up.set(0, 1, 0); l.lookAt(this.seen); l.updateMatrixWorld()
    scene.updateMatrixWorld()
    U.uShadowMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 12, 12, 0, 0, 0, 1).multiply(l.projectionMatrix).multiply(l.matrixWorldInverse)
    scene.overrideMaterial = depthMat
    r.setRenderTarget(this.map); r.setClearColor(FAR, 1); r.render(scene, l)
    scene.overrideMaterial = null
    r.setRenderTarget(null); r.setClearColor(0, 0)
    r.getContext().flush()
  }

  draw(scene: THREE.Scene) {
    this.shadow(scene); this.renderer.render(scene, this.camera)
    this.renderer.getContext().flush()
  }

  dispose() { this.map.dispose(); this.renderer.dispose() }
}
