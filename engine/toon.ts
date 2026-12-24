import * as THREE from 'three'

THREE.ColorManagement.enabled = false

export const shared = {
  uPrint: { value: 1e5 },
  uWire: { value: -1e5 },
  uHot: { value: 0 },
  uLayers: { value: 0 },
  uNight: { value: 0 },
  uLamp: { value: new THREE.Vector3(200, 300, 60) },
  uLampOn: { value: 0 },
  uKey: { value: new THREE.Vector3(-0.42, 0.62, 0.66).normalize() },
}

const vertex = `
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

const colour = `
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  uniform vec3 uColor; uniform sampler2D uMap; uniform float uHasMap, uFocus, uPaper, uAlpha, uShade, uGlow, uPrint, uHot, uLayers, uNight, uLampOn;
  uniform vec3 uKey, uLamp; uniform vec3 uBack;
  void main() {
    if (vW.y > uPrint) discard;
    vec4 t = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
    float a = t.a * uAlpha;
    if (a < 0.02) discard;
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 c = gl_FrontFacing ? uColor * t.rgb : uBack;
    float paper = gl_FrontFacing ? uPaper : 1.0;
    vec3 dark = c * vec3(0.2, 0.21, 0.245);
    c = mix(c, mix(c * 0.82, dark, paper), uNight * (1.0 - uGlow));
    float d = dot(n, uKey);
    float s = mix(1.0 - uShade, 1.0, smoothstep(-0.04, 0.02, d));
    s *= mix(1.0 - uShade * 0.55, 1.0, smoothstep(0.36, 0.40, d));
    c *= mix(s, 1.0, uGlow);
    vec2 toLamp = vW.xy - uLamp.xy;
    float cone = smoothstep(-20.0, 60.0, -toLamp.y) * smoothstep(1.15, 0.2, abs(toLamp.x) / max(60.0, -toLamp.y + 70.0));
    float reach = smoothstep(760.0, 40.0, length(toLamp));
    c += (vec3(1.0, 0.86, 0.6) * (0.10 + 0.5 * c)) * cone * reach * uLampOn * uNight * (1.0 - uGlow) * smoothstep(-0.2, 0.3, n.z);
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    vec3 pale = mix(mix(vec3(l), vec3(1.0), 0.46), mix(vec3(l), vec3(0.11, 0.115, 0.13), 0.55), uNight);
    c = mix(pale, c, uFocus);
    c *= 1.0 - 0.07 * uLayers * step(0.55, fract(vW.y / 4.5));
    float hot = smoothstep(9.0, 0.0, uPrint - vW.y) * uHot;
    c = mix(c, vec3(1.0, 0.45, 0.08), hot);
    gl_FragColor = vec4(c * a, a);
  }`

const ident = `
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  uniform sampler2D uMap; uniform float uHasMap, uAlpha, uId, uFocus, uPrint;
  void main() {
    if (vW.y > uPrint) discard;
    if (uHasMap > 0.5 && texture2D(uMap, vUv).a < 0.5) discard;
    if (uAlpha < 0.5) discard;
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    gl_FragColor = vec4(uId, n.xy * 0.5 + 0.5, 0.5 + 0.5 * uFocus);
  }`

export type Look = {
  color?: string
  map?: THREE.Texture | null
  paper?: number
  shade?: number
  glow?: number
  alpha?: number
  side?: THREE.Side
  back?: string
  id?: number
  noInk?: boolean
  focus?: { value: number }
}

let nextId = 1
export const newId = () => (nextId = (nextId % 250) + 1)

type InkMesh = THREE.Mesh & { ink?: { colour: THREE.ShaderMaterial; id: THREE.ShaderMaterial | null } }

export function paint(geo: THREE.BufferGeometry, look: Look = {}): InkMesh {
  const col = new THREE.Color(look.color ?? '#ffffff')
  const u = {
    ...shared,
    uColor: { value: new THREE.Vector3(col.r, col.g, col.b) },
    uBack: { value: new THREE.Vector3(0.93, 0.93, 0.94) },
    uMap: { value: look.map ?? null },
    uHasMap: { value: look.map ? 1 : 0 },
    uFocus: look.focus ?? { value: 1 },
    uPaper: { value: look.paper ?? 0 },
    uAlpha: { value: look.alpha ?? 1 },
    uShade: { value: look.shade ?? 0.1 },
    uGlow: { value: look.glow ?? 0 },
    uId: { value: (look.id ?? newId()) / 255 },
  }
  if (look.back) { const b = new THREE.Color(look.back); u.uBack.value.set(b.r, b.g, b.b) }
  const side = look.side ?? THREE.FrontSide
  const c = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: colour, side, transparent: !!look.map || (look.alpha ?? 1) < 1, premultipliedAlpha: true, depthWrite: (look.alpha ?? 1) > 0.5 })
  const i = look.noInk ? null : new THREE.ShaderMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: ident, side, blending: THREE.NoBlending })
  const m = new THREE.Mesh(geo, c) as InkMesh
  m.ink = { colour: c, id: i }
  return m
}

export const uniform = (m: THREE.Object3D, name: string) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms[name]

export function wire(geo: THREE.BufferGeometry, color = '#2f55ff', angle = 12) {
  const col = new THREE.Color(color)
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new THREE.Vector3(col.r, col.g, col.b) } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform vec3 uColor; uniform float uPrint, uWire, uNight; void main(){ if (vW.y > uWire || vW.y < uPrint) discard; float a = 0.6 * smoothstep(0.0, 60.0, uWire - vW.y); vec3 c = mix(uColor, vec3(0.55,0.65,1.0), uNight); gl_FragColor = vec4(c * a, a); }`,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
  })
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo, angle), mat)
}

const composite = `
  varying vec2 vUv;
  uniform sampler2D tColor, tId; uniform vec2 uPx; uniform float uWidth, uNight, uOpacity; uniform vec3 uInk, uInkPale, uInkNight;
  float jump(vec4 a, vec4 b) {
    float id = step(0.002, abs(a.r - b.r));
    float n = step(0.42, distance(a.gb, b.gb)) * step(0.1, a.a) * step(0.1, b.a);
    return max(id, n);
  }
  void main() {
    vec4 c = texture2D(tColor, vUv);
    float e = 0.0, f = 0.0;
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
      vec2 p = vUv + (vec2(float(x), float(y)) - 0.5) * 0.5 * uPx;
      vec2 o = uPx * uWidth * 0.5;
      vec4 a = texture2D(tId, p + vec2(o.x, o.y)), b = texture2D(tId, p - vec2(o.x, o.y));
      vec4 g = texture2D(tId, p + vec2(o.x, -o.y)), h = texture2D(tId, p + vec2(-o.x, o.y));
      e += max(jump(a, b), jump(g, h));
      f = max(f, max(max(a.a, b.a), max(g.a, h.a)));
    }
    e *= 0.25;
    vec3 ink = mix(mix(uInkPale, uInk, smoothstep(0.55, 0.95, f)), uInkNight, uNight);
    vec4 line = vec4(ink, 1.0) * e;
    vec4 o = line + c * (1.0 - e);
    gl_FragColor = o * uOpacity;
  }`

export class Ink {
  renderer: THREE.WebGLRenderer
  private colour: THREE.WebGLRenderTarget
  private id: THREE.WebGLRenderTarget
  private quad: THREE.Mesh
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private mat: THREE.ShaderMaterial
  private over: number
  width = 1.15

  constructor(canvas: HTMLCanvasElement, opts: { over?: number; preserve?: boolean } = {}) {
    this.over = opts.over ?? 2
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: opts.preserve })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0, 0)
    this.renderer.autoClear = false
    this.colour = new THREE.WebGLRenderTarget(4, 4, { samples: 4, depthBuffer: true })
    this.id = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true })
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.colour.texture }, tId: { value: this.id.texture }, uPx: { value: new THREE.Vector2() }, uWidth: { value: 1 }, uNight: shared.uNight, uOpacity: { value: 1 },
        uInk: { value: new THREE.Vector3(0.66, 0.66, 0.69) }, uInkPale: { value: new THREE.Vector3(0.79, 0.79, 0.81) }, uInkNight: { value: new THREE.Vector3(0.42, 0.43, 0.48) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: composite, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)
    this.quad.frustumCulled = false
  }

  set opacity(v: number) { this.mat.uniforms.uOpacity.value = v }
  setInk(hex: string) { const c = new THREE.Color(hex); this.mat.uniforms.uInk.value.set(c.r, c.g, c.b) }

  size(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr)
    this.colour.setSize(pw, ph)
    const k = dpr >= 2 ? Math.min(this.over, 1.5) : this.over
    this.id.setSize(Math.round(pw * k), Math.round(ph * k))
    this.mat.uniforms.uPx.value.set(1 / pw, 1 / ph)
    this.mat.uniforms.uWidth.value = this.width * dpr
  }

  render(scene: THREE.Scene, camera: THREE.Camera) {
    const r = this.renderer, hidden: THREE.Object3D[] = [], swapped: InkMesh[] = []
    r.setRenderTarget(this.colour); r.clear(); r.render(scene, camera)
    scene.traverseVisible(o => {
      const m = o as InkMesh
      if (m.ink?.id) { m.material = m.ink.id; swapped.push(m) }
      else if ((o as THREE.Mesh).isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) hidden.push(o)
    })
    for (const o of hidden) o.visible = false
    r.setRenderTarget(this.id); r.clear(); r.render(scene, camera)
    for (const m of swapped) m.material = m.ink!.colour
    for (const o of hidden) o.visible = true
    r.setRenderTarget(null); r.clear(); r.render(this.quad as unknown as THREE.Scene, this.flat)
  }

  dispose() { this.colour.dispose(); this.id.dispose(); this.mat.dispose(); this.renderer.dispose() }
}

export function rounded(points: [number, number][], r: number | number[]) {
  const s = new THREE.Shape(), n = points.length
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], rr = Array.isArray(r) ? r[i] : r
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1])
    const ang = Math.acos(((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (da * db))
    const t = Math.min(rr / Math.tan(ang / 2), da / 2, db / 2)
    const A: [number, number] = [p[0] + ((a[0] - p[0]) / da) * t, p[1] + ((a[1] - p[1]) / da) * t]
    const B: [number, number] = [p[0] + ((b[0] - p[0]) / db) * t, p[1] + ((b[1] - p[1]) / db) * t]
    if (i === 0) s.moveTo(...A); else s.lineTo(...A)
    const h = 1 - (4 / 3) * Math.tan((Math.PI - ang) / 4) * (Math.tan(ang / 2))
    s.bezierCurveTo(A[0] + (p[0] - A[0]) * (1 - h), A[1] + (p[1] - A[1]) * (1 - h), B[0] + (p[0] - B[0]) * (1 - h), B[1] + (p[1] - B[1]) * (1 - h), ...B)
  })
  s.closePath()
  return s
}
export const box2 = (w: number, h: number, r: number) => rounded([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r)

export const extrude = (shape: THREE.Shape, depth: number, curve = 14, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: curve })
  return g
}

export function face(shape: THREE.Shape, curve = 20) {
  const g = new THREE.ShapeGeometry(shape, curve)
  g.computeBoundingBox()
  const b = g.boundingBox!, p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y))
  return g
}

export function patch(r: number, w: number, h: number, at = 0) {
  const t = w / r
  return new THREE.CylinderGeometry(r, r, h, Math.max(8, Math.ceil(w / 5)), 1, true, at - t / 2, t)
}

export function pipe(points: [number, number, number][], r: number, bend = 26, seg = 14) {
  const v = points.map(p => new THREE.Vector3(...p)), path = new THREE.CurvePath<THREE.Vector3>()
  let from = v[0]
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i].clone().sub(v[i - 1]), b = v[i + 1].clone().sub(v[i])
    const k = Math.min(bend, a.length() / 2, b.length() / 2)
    const A = v[i].clone().sub(a.normalize().multiplyScalar(k)), B = v[i].clone().add(b.normalize().multiplyScalar(k))
    path.add(new THREE.LineCurve3(from, A)); path.add(new THREE.QuadraticBezierCurve3(A, v[i], B)); from = B
  }
  path.add(new THREE.LineCurve3(from, v[v.length - 1]))
  return new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 12 * v.length + 10, r, seg, false)
}

export function canvasMap(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, scale = 3) {
  const el = document.createElement('canvas')
  el.width = Math.round(w * scale); el.height = Math.round(h * scale)
  const c = el.getContext('2d', { willReadFrequently: true })!
  const t = new THREE.CanvasTexture(el)
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter
  const redraw = (d = draw) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.scale(scale, scale); d(c, w, h); t.needsUpdate = true }
  redraw()
  return { map: t, redraw }
}

export { Spring } from './spring'
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3)
export const easeInOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
