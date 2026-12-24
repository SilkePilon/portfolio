import * as THREE from 'three'
import { U, Spring, clamp, shadowChunk, focusChunk, gateChunk, type Num, type Ctx } from './kit'
import type { State } from './part'

export type Art = {
  w: number; h: number
  draw: (c: Ctx) => void
  ink?: (c: Ctx) => void
  edge?: number
  close?: number
  per?: number
  res?: number
}

export type Print = { map: THREE.DataTexture; w: number; h: number; per: number; reach: number; inside: (x: number, y: number) => boolean; fold: (dx: number, dy: number, share: number) => [start: number, long: number] }

const FAR = 1e12
function distances(g: Float32Array, w: number, h: number) {
  const n = Math.max(w, h), f = new Float64Array(n), z = new Float64Array(n + 1), v = new Int32Array(n)
  const line = (from: number, by: number, len: number) => {
    let k = 0
    for (let i = 0; i < len; i++) f[i] = g[from + i * by]
    v[0] = 0; z[0] = -FAR; z[1] = FAR
    for (let q = 1; q < len; q++) {
      let s = 0
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2 } while (s <= z[k] && --k > -1)
      k++; v[k] = q; z[k] = s; z[k + 1] = FAR
    }
    for (let q = 0, i = 0; q < len; q++) { while (z[i + 1] < q) i++; const r = v[i]; g[from + q * by] = f[r] + (q - r) * (q - r) }
  }
  for (let x = 0; x < w; x++) line(x, w, h)
  for (let y = 0; y < h; y++) line(y * w, 1, w)
}

const REACH = 7

export function print(art: Art): Print {
  const res = art.res ?? 8, per = art.per ?? 0.01, e = (art.edge ?? 1.6) * res, close = Math.max(REACH, (art.close ?? 1) * res)
  const pad = (e + close + 2) / res, W = Math.ceil((art.w + pad * 2) * res), H = Math.ceil((art.h + pad * 2) * res)
  const el = document.createElement('canvas'); el.width = W; el.height = H
  const c = el.getContext('2d', { willReadFrequently: true })!
  const paint = (d: (c: Ctx) => void) => { c.setTransform(res, 0, 0, res, W / 2, H / 2); c.lineJoin = c.lineCap = 'round'; c.save(); d(c); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0) }
  const n = W * H, field = new Float32Array(n), soft = (a: number) => (a <= 0 ? FAR : a >= 1 ? 0 : Math.max(0, 0.5 - a) ** 2)
  if (art.ink) { paint(art.ink); const a = c.getImageData(0, 0, W, H).data; for (let i = 0; i < n; i++) field[i] = soft(a[i * 4 + 3] / 255); c.clearRect(0, 0, W, H) }
  paint(art.draw)
  if (!art.ink) { const a = c.getImageData(0, 0, W, H).data; for (let i = 0; i < n; i++) field[i] = soft(a[i * 4 + 3] / 255) }
  c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H)
  const px = c.getImageData(0, 0, W, H).data

  distances(field, W, H)
  const paper = new Float32Array(n), open = new Uint8Array(n), todo: number[] = []
  for (let i = 0; i < n; i++) paper[i] = clamp(e + close - Math.sqrt(field[i]) + 0.5, 0, 1)
  const visit = (i: number) => { if (!open[i] && paper[i] < 0.5) { open[i] = 1; todo.push(i) } }
  for (let x = 0; x < W; x++) { visit(x); visit(n - 1 - x) }
  for (let y = 0; y < H; y++) { visit(y * W); visit(y * W + W - 1) }
  while (todo.length) { const i = todo.pop()!, x = i % W; if (x > 0) visit(i - 1); if (x < W - 1) visit(i + 1); if (i >= W) visit(i - W); if (i < n - W) visit(i + W) }
  const edge = (i: number) => open[i] || open[i - 1] || open[i + 1] || open[i - W] || open[i + W] || open[i - W - 1] || open[i - W + 1] || open[i + W - 1] || open[i + W + 1]
  for (let i = 0; i < n; i++) field[i] = edge(i) ? soft(1 - paper[i]) : FAR
  for (let x = 0; x < W; x++) { field[x] = 0; field[n - 1 - x] = 0 }
  for (let y = 0; y < H; y++) { field[y * W] = 0; field[y * W + W - 1] = 0 }
  distances(field, W, H)
  const data = new Uint8Array(n * 4), inn = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const d = Math.sqrt(field[i]) - close
    data[i * 4] = px[i * 4]; data[i * 4 + 1] = px[i * 4 + 1]; data[i * 4 + 2] = px[i * 4 + 2]
    data[i * 4 + 3] = Math.round(clamp(0.5 + d / (REACH * 2), 0, 1) * 255); inn[i] = d > 0 ? 1 : 0
  }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat)
  map.colorSpace = THREE.NoColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true
  const s = per / res
  return {
    map, w: W * s, h: H * s, per, reach: REACH * 2 * s,
    inside: (x, y) => { const i = Math.floor(x / s + W / 2), j = Math.floor(H / 2 - y / s); return i >= 0 && j >= 0 && i < W && j < H && inn[j * W + i] === 1 },
    fold: (dx, dy, share) => {
      const bins = new Float64Array(400), half = Math.hypot(W, H) / 2
      let all = 0
      for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) if (inn[j * W + i]) { all++; bins[Math.floor(((((i - W / 2) * dx - (j - H / 2) * dy) / half) * 0.5 + 0.5) * 399)]++ }
      let k = 399, top = 399, sum = 0
      while (top > 0 && !bins[top]) top--
      while (k > 0 && (sum += bins[k]) < all * share) k--
      return [((k / 399) * 2 - 1) * half * s, ((top - k) / 399) * 2 * half * s]
    },
  }
}

export type Ground =
  | { kind: 'flat'; z: number }
  | { kind: 'round'; r: number }
  | { kind: 'rim'; n: [number, number]; d: number; thick: number; z: number }

const surface = `
  uniform vec4 uPut, uRim, uPeel, uAir; uniform vec3 uKey; uniform vec2 uSpan; uniform float uKind, uRound, uBase, uLift, uOrder, uTurn, uStuck;
  varying vec2 vP, vQ; varying vec3 vL, vN, vW; varying float vHigh, vBend, vOver;
  const float K = 0.004;
  float air(vec2 p) { float d = max(0.0, length(p) - uStuck); return uAir.x + dot(p, uAir.yz) + uAir.w * d * d; }
  void lay(vec2 q, float h, out vec3 p, out vec3 a, out vec3 b, out vec3 n) {
    vOver = 0.0;
    if (uKind > 1.5) {
      vec3 o = vec3(uRim.xy, 0.0), e = vec3(-uRim.y, uRim.x, 0.0), up = vec3(0.0, 0.0, 1.0), t;
      float s = dot(q, uRim.xy) - (uRim.z - K), arc = K * 1.5708, wall = uRim.w - 2.0 * K, x, z, w;
      if (s <= 0.0) { x = s; z = h; w = 0.0; }
      else if (s < arc) { w = s / K; x = (K + h) * sin(w); z = (K + h) * cos(w) - K; }
      else if (s < arc + wall) { w = 1.5708; x = K + h; z = -K - (s - arc); }
      else if (s < arc * 2.0 + wall) { w = 1.5708 + (s - arc - wall) / K; x = (K + h) * sin(w); z = -K - wall + (K + h) * cos(w); }
      else { w = 3.14159; x = -(s - arc * 2.0 - wall); z = -uRim.w - h; }
      vOver = w;
      n = o * sin(w) + up * cos(w); t = o * cos(w) - up * sin(w);
      a = uRim.x * t - uRim.y * e; b = uRim.y * t + uRim.x * e;
      p = o * (uRim.z - K + x) + e * dot(q, e.xy) + up * (z + uBase);
    } else if (uKind > 0.5) {
      float g = q.x / uRound; n = vec3(sin(g), 0.0, cos(g)); a = vec3(cos(g), 0.0, -sin(g)); b = vec3(0.0, 1.0, 0.0);
      p = n * (uRound + h); p.y = q.y;
    } else { p = vec3(q, uBase + h); a = vec3(1.0, 0.0, 0.0); b = vec3(0.0, 1.0, 0.0); n = vec3(0.0, 0.0, 1.0); }
  }`

const vertex = (flap: boolean) => `
  attribute vec2 at;
  ${surface}
  void main() {
    vec2 q = at * uSpan; float h = 0.0; vP = q; vBend = 0.0;
    ${flap ? `
    float s = dot(q, uPeel.xy) - uPeel.z, R = uPeel.w;
    if (s > 0.0) {
      float w = min(s / R, uTurn), rest = s - R * w;
      q += uPeel.xy * (R * sin(w) + rest * cos(w) - s); h = R * (1.0 - cos(w)) + rest * sin(w); vBend = w;
    }
    vHigh = h; h += air(q);` : 'vHigh = 0.0;'}
    vQ = q;
    vec3 p, a, b, n;
    lay(vec2(uPut.x * q.x - uPut.y * q.y, uPut.y * q.x + uPut.x * q.y) + uPut.zw, h + uLift, p, a, b, n);
    mat3 m = mat3(modelMatrix);
    float la = dot(uKey, m * a), lb = dot(uKey, m * b);
    vN = m * n; vL = vec3(uPut.x * la + uPut.y * lb, uPut.x * lb - uPut.y * la, dot(uKey, vN));
    vec4 w4 = modelMatrix * vec4(p, 1.0); vW = w4.xyz;
    gl_Position = projectionMatrix * viewMatrix * w4;
    gl_Position.z -= uOrder * 1.6e-5 * gl_Position.w;
  }`

const shared = `
  uniform sampler2D uMap; uniform vec4 uPeel, uAir; uniform vec2 uArt; uniform float uInk, uTurn, uStuck, uAlpha, uTakes, uKind;
  varying vec2 vP, vQ; varying vec3 vL, vN, vW; varying float vHigh, vBend, vOver;
  ${shadowChunk}
  ${focusChunk}
  ${gateChunk}
  float air(vec2 p) { float d = max(0.0, length(p) - uStuck); return uAir.x + dot(p, uAir.yz) + uAir.w * d * d; }
  vec2 texel(vec2 p) { return vec2(p.x, -p.y) / uArt + 0.5; }
  float paper(vec2 p, float w) { return clamp((textureLod(uMap, texel(p), 0.0).a - 0.5) * uInk / w + 0.5, 0.0, 1.0); }
  vec3 lamp(vec3 l) { return vec3(l.xy, max(l.z, 0.38)); }
  float flap(vec2 p, float z, vec3 l, float w) {
    vec2 d = uPeel.xy, e = vec2(-d.y, d.x); float R = uPeel.w, s = dot(p, d) - uPeel.z, t = dot(p, e), ls = dot(l.xy, d), lt = dot(l.xy, e), got = 0.0;
    float A = ls * ls + l.z * l.z, B = s * ls + (z - R) * l.z, C = s * s + (z - R) * (z - R) - R * R, D = B * B - A * C;
    if (D > 0.0) {
      D = sqrt(D);
      for (int i = 0; i < 2; i++) {
        float k = (i == 0 ? -B - D : -B + D) / A;
        if (k > 0.0015) { float g = atan(s + k * ls, R - z - k * l.z); if (g < 0.0) g += 6.28319; if (g < uTurn) got = max(got, paper(d * (uPeel.z + R * g) + e * (t + k * lt), w)); }
      }
    }
    float sn = sin(uTurn), cs = cos(uTurn), S = R * sn, Z = R * (1.0 - cs), den = ls * sn - l.z * cs;
    if (abs(den) > 1e-4) {
      float k = ((S - s) * sn - (Z - z) * cs) / den;
      if (k > 0.0015) { float u = (s + k * ls - S) * cs + (z + k * l.z - Z) * sn; if (u >= 0.0) got = max(got, paper(d * (uPeel.z + R * uTurn + u) + e * (t + k * lt), w)); }
    }
    return got;
  }`

const paperFragment = `
  uniform float uGloss;
  ${shared}
  void main() {
    vec4 t = texture2D(uMap, texel(vP));
    vec2 gx = dFdx(vP), gy = dFdy(vP), qx = dFdx(vQ), qy = dFdy(vQ);
    float d = (t.a - 0.5) * uInk, px = max(1e-5, 0.5 * (length(gx) + length(gy)));
    float a = clamp(d / max(length(vec2(dFdx(d), dFdy(d))), px * 0.35) + 0.5, 0.0, 1.0) * uAlpha;
    if (a < 0.01) discard;
    vec3 l = normalize(vL), c; float dark = 0.0;
    float s = uTakes > 0.0 ? shadowAt(vW + normalize(vN) * 0.012) * smoothstep(0.0, 0.06, l.z) * uTakes : 0.0;
    float along = dot(l.xy, uPeel.xy);
    if (gl_FrontFacing) {
      c = t.rgb;
      float back = dot(vP, uPeel.xy) - uPeel.z, e = fwidth(back), r = uPeel.w;
      float gleam = smoothstep(-e, e, back + r * 0.62) * smoothstep(e, -e, back + r * 0.10) + smoothstep(-e, e, back + r * 0.98) * smoothstep(e, -e, back + r * 0.80);
      c = mix(c, vec3(1.0), 0.20 * gleam * uGloss);
      c *= 1.0 - 0.11 * smoothstep(0.35, 1.5, vBend);
      if (back < 0.0 && back > -uPeel.w * 9.0 - 0.06 && l.z > 0.05 && vOver < 0.04) {
        float q = 0.0; vec3 k = lamp(l);
        q += flap(vQ + qx * 0.125 + qy * 0.375, vHigh, k, px); q += flap(vQ - qx * 0.375 + qy * 0.125, vHigh, k, px);
        q += flap(vQ + qx * 0.375 - qy * 0.125, vHigh, k, px); q += flap(vQ - qx * 0.125 - qy * 0.375, vHigh, k, px);
        s = max(s, q * 0.25);
      }
      if (uKind > 0.5 && uKind < 1.5) { float w = fwidth(l.z); c *= 1.0 - 0.03 * smoothstep(0.30 - w, 0.30 + w, l.z) * (1.0 - smoothstep(0.47 - w, 0.47 + w, l.z)); }
    } else {
      float f = sin(vBend) * along - cos(vBend) * l.z;
      float end = clamp((dot(vP, uPeel.xy) - uPeel.z - uPeel.w * vBend) / 0.05, 0.0, 1.0);
      c = mix(vec3(0.865, 0.865, 0.88), vec3(0.985, 0.985, 0.99), smoothstep(-0.35, 0.75, f + end * 0.55));
      c += 0.05 * smoothstep(0.10, 0.45, end) * (1.0 - smoothstep(0.55, 0.95, end));
      c *= 1.0 - 0.10 * (1.0 - smoothstep(0.0, 0.0032, d));
      s *= 0.55;
    }
    c = mix(c, c * mix(0.86, 0.80, smoothstep(0.7, 1.0, min(c.r, min(c.g, c.b)))), uNight);
    c *= mix(vec3(1.0), mix(vec3(0.742, 0.742, 0.75), vec3(0.52), uNight), s);
    gl_FragColor = vec4(focused(min(c, 1.0)) * a, a);
    gate();
  }`

const shadeFragment = `
  uniform float uThick;
  ${shared}
  float shade(vec2 p, vec3 l, float w) {
    vec2 k = l.xy / l.z, q = p; float h = uThick + air(p);
    for (int i = 0; i < 3; i++) { q = p + k * h; h = uThick + air(q); }
    float lies = dot(q, uPeel.xy) < uPeel.z ? paper(q, w) : 0.0;
    return vOver < 0.04 ? max(lies, flap(p, -uAir.x, l, w)) : lies;
  }
  void main() {
    vec3 l = normalize(vL);
    vec2 gx = dFdx(vP), gy = dFdy(vP); float px = max(1e-5, 0.5 * (length(gx) + length(gy)));
    if (l.z < 0.03) discard;
    vec3 k = lamp(l);
    float a = shade(vP + gx * 0.125 + gy * 0.375, k, px) + shade(vP - gx * 0.375 + gy * 0.125, k, px) + shade(vP + gx * 0.375 - gy * 0.125, k, px) + shade(vP - gx * 0.125 - gy * 0.375, k, px);
    if (a < 0.01) discard;
    float s = shadowAt(vW + normalize(vN) * 0.012) * smoothstep(0.0, 0.06, l.z);
    a *= 0.25 * mix(0.262, 0.48, uNight) * (1.0 - s * 0.72) * mix(0.68, 1.0, uFocus) * smoothstep(0.03, uKind > 0.5 && uKind < 1.5 ? 0.42 : 0.16, l.z) * uAlpha;
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
    gate();
  }`

const grids = new Map<string, THREE.BufferGeometry>()

function weave(us: number[], vs: number[], put: (u: number, v: number) => [number, number], dir: [number, number]) {
  const m = vs.length, at = new Float32Array(us.length * m * 2), cells: [number, number][] = []
  us.forEach((u, i) => vs.forEach((v, j) => { const p = put(u, v); at[(i * m + j) * 2] = p[0]; at[(i * m + j) * 2 + 1] = p[1] }))
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; cells.push([a, at[a * 2] * dir[0] + at[a * 2 + 1] * dir[1]]) }
  cells.sort((a, b) => a[1] - b[1])
  const ix: number[] = []
  for (const [a] of cells) ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('at', new THREE.BufferAttribute(at, 2)); g.setIndex(ix)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length / 2 * 3), 3))
  g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0)
  return g
}
const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

function grid(nx: number, ny: number, dir: [number, number]) {
  const o = (Math.round((Math.atan2(dir[1], dir[0]) / Math.PI) * 4) + 8) % 8, key = `${nx},${ny},${o}`
  let g = grids.get(key)
  if (!g) { g = weave(steps(-0.5, 0.5, nx), steps(-0.5, 0.5, ny), (u, v) => [u, v], [Math.cos((o * Math.PI) / 4), Math.sin((o * Math.PI) / 4)]); grids.set(key, g) }
  return g
}

export type Peel = { to: number; share?: number; r?: number; turn?: number }
export type SheetOptions = { ground: Ground; at: [number, number]; turn?: number; focus: Num; peel?: Peel; order?: number; seed?: number; grid?: [number, number]; gloss?: number; thick?: number; margin?: number; scale?: number; takes?: number; lift?: number; lively?: number }

export class Sheet {
  root = new THREE.Group()
  u: Record<string, { value: any }>
  print: Print
  lift = 0
  dark: Num = { value: 1 }
  private turn: Spring; private raise = new Spring(0, 90, 12)
  private rest: number; private start: number; private seed: number; private lively: number
  private own: THREE.BufferGeometry[] = []
  private long: number; private radius?: number; private margin: number; private scale = 1; private fold = 0
  readonly sheet: THREE.Mesh; readonly shade: THREE.Mesh

  constructor(p: Print, o: SheetOptions) {
    const a = o.turn ?? 0, peel = o.peel ?? { to: -40 }, to = (peel.to * Math.PI) / 180, dir: [number, number] = [Math.cos(to), Math.sin(to)]
    this.print = p; this.seed = o.seed ?? Math.random(); this.lively = o.lively ?? 1
    this.rest = ((peel.turn ?? 150) * Math.PI) / 180; const [start, long] = p.fold(dir[0], dir[1], peel.share ?? 0.13); this.start = start; this.turn = new Spring(this.rest, 120, 9)
    const g = o.ground, margin = o.margin ?? 0.1; this.margin = margin; this.long = long; this.radius = peel.r
    this.scale = o.scale ?? 1; const wide = p.w * this.scale, high = p.h * this.scale
    this.u = {
      ...U, uFocus: o.focus, uMap: { value: p.map }, uArt: { value: new THREE.Vector2() }, uInk: { value: 1 }, uAlpha: { value: 1 }, uTakes: { value: o.takes ?? 0.5 },
      uPut: { value: new THREE.Vector4(Math.cos(a), Math.sin(a), ...o.at) }, uPeel: { value: new THREE.Vector4(dir[0], dir[1], 0, 0.02) }, uTurn: { value: this.rest },
      uAir: { value: new THREE.Vector4() }, uStuck: { value: 9 }, uKind: { value: 0 }, uRound: { value: 1 }, uBase: { value: 0 }, uRim: { value: new THREE.Vector4() },
      uGloss: { value: o.gloss ?? 1 }, uThick: { value: o.thick ?? 0.0042 },
    }
    this.ground(g)
    const order = o.order ?? 0, lift = o.lift ?? 0.0036, [nx, ny] = o.grid ?? [56, 56], cut = (m: number): [THREE.BufferGeometry, THREE.Vector2] => {
      if (g.kind !== 'rim') return [grid(nx, ny, dir), new THREE.Vector2(wide + m * 2, high + m * 2)]
      const n = [Math.cos(a) * g.n[0] + Math.sin(a) * g.n[1], Math.cos(a) * g.n[1] - Math.sin(a) * g.n[0]], far = Math.hypot(wide, high) / 2 + m, edge = g.d - 0.004 - (o.at[0] * g.n[0] + o.at[1] * g.n[1]), arc = 0.004 * 1.5708, wall = g.thick - 0.008
      const us = [...steps(-far, edge, Math.max(2, Math.ceil((edge + far) / 0.006))), ...steps(edge, edge + arc, 6).slice(1), ...steps(edge + arc, edge + arc + wall, 10).slice(1), ...steps(edge + arc + wall, edge + arc * 2 + wall, 5).slice(1), Math.max(far, edge + arc * 2 + wall + 0.02)]
      const geo = weave(us, steps(-far, far, 60), (u, v) => [n[0] * u - n[1] * v, n[1] * u + n[0] * v], dir)
      this.own.push(geo); return [geo, new THREE.Vector2(1, 1)]
    }
    const make = (flap: boolean, frag: string, m: number, side: THREE.Side, uLift: number, uOrder: number) => {
      const [geo, span] = cut(m)
      const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...this.u, uSpan: { value: span }, uLift: { value: uLift }, uOrder: { value: uOrder }, ...(flap ? {} : { uAlpha: this.dark }) }, vertexShader: vertex(flap), fragmentShader: frag, side, transparent: true, premultipliedAlpha: true, depthWrite: flap }))
      mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 10 + order * 2 + (flap ? 1 : 0); return mesh
    }
    this.shade = make(false, shadeFragment, margin, THREE.FrontSide, lift - 0.0008, order * 2)
    this.sheet = make(true, paperFragment, 0, THREE.DoubleSide, lift, order * 2 + 1)
    this.root.add(this.shade, this.sheet)
    this.size(this.scale, false)
  }

  size(k: number, span = true) {
    const { u, print: p } = this
    this.scale = k; this.fold = this.start * k
    u.uArt.value.set(p.w * k, p.h * k); u.uInk.value = p.reach * k; u.uPeel.value.z = this.fold; u.uPeel.value.w = this.radius ?? clamp(this.long * k * 0.24, 0.012, 0.05)
    if (span) for (const [m, by] of [[this.sheet, 0], [this.shade, this.margin]] as const) (m.material as THREE.ShaderMaterial).uniforms.uSpan.value.set(p.w * k + by * 2, p.h * k + by * 2)
  }
  covers(x: number, y: number) { return this.print.inside(x / this.scale, y / this.scale) }

  ground(g: Ground) {
    const u = this.u
    u.uKind.value = g.kind === 'flat' ? 0 : g.kind === 'round' ? 1 : 2
    if (g.kind === 'round') u.uRound.value = g.r; else u.uBase.value = g.z
    if (g.kind === 'rim') u.uRim.value.set(g.n[0], g.n[1], g.d, g.thick)
  }

  step(dt: number, s: State) {
    const k = this.seed * 6.283, u = this.u
    if (s.calm) { u.uTurn.value = this.rest + this.lift * 0.35; u.uPeel.value.z = this.fold; this.turn.x = this.rest; return }
    const gust = Math.min(1, Math.abs(s.wind) * 1.15), slow = Math.sin(s.t * (0.9 + this.seed * 0.7) + k), quick = Math.sin(s.t * (8.5 + this.seed * 5) + k * 3) * Math.sin(s.t * 2.3 + k)
    this.turn.to = this.rest + this.lively * (slow * 0.09 * (0.4 + gust) + s.wind * 0.13 + quick * gust * gust * 0.22)
    this.raise.to = this.lift
    this.turn.step(dt); this.raise.step(dt)
    u.uTurn.value = clamp(this.turn.x + this.raise.x * 0.42, 0.1, 4.2)
    u.uPeel.value.z = this.fold - this.raise.x * 0.022
  }

  dispose(all = true) {
    this.root.removeFromParent(); for (const g of this.own) g.dispose()
    ;(this.sheet.material as THREE.Material).dispose(); (this.shade.material as THREE.Material).dispose()
    if (all) this.print.map.dispose()
  }
}

