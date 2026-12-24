'use client'
import * as THREE from 'three'
import { Scene, H, type Kit, type Piece } from './kit'
import { Ink, box2, canvasMap, clamp, extrude, mix, newId, paint, shared, smooth } from '@/engine/toon'

const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
type P3 = [number, number, number]

const CREAM = '#f7ead0', SHADE = '#ead7b2', ROOF = '#3a3a47', DOME = '#5b7391', GLASS = '#4a6c96', HEATH = '#e2703f', MOSS = '#5aa565', ROAD = '#f3d9bd'

type Block = { at: P3; size: P3; color: string; thin?: boolean; stack?: boolean }
const HALL = { x0: -172, x1: 40, z: 48, h: 72 }, TOWER = { x: 76, w: 74, h: 164 }
const blocks: Block[] = []
{
  const b = (at: P3, size: P3, color: string, o: Partial<Block> = {}) => blocks.push({ at, size, color, ...o })
  const hw = HALL.x1 - HALL.x0, hx = (HALL.x0 + HALL.x1) / 2
  b([hx, HALL.h / 2, 0], [hw, HALL.h, HALL.z * 2], CREAM)
  b([hx, HALL.h + 5, 0], [hw - 6, 10, HALL.z * 2 - 8], ROOF); b([hx, HALL.h + 14, -4], [hw - 12, 9, 62], ROOF); b([hx, HALL.h + 22, -8], [hw - 18, 8, 32], ROOF)
  const bay = hw / 7
  for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) b([HALL.x0 + i * bay, HALL.h / 2 + 2, s * (HALL.z + 1)], [6, HALL.h + 4, 7], SHADE, { thin: true })
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b([HALL.x0 + (i + 0.5) * bay, 42, s * HALL.z], [13, 42, 1.6], GLASS, { thin: true })
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) b([HALL.x0 + 28 + i * 32, HALL.h + [10.6, 19, 26.6][r], [36, 19, -1][r]], [15, 1.4, 5], '#ffffff', { thin: true })
  const { x, w, h } = TOWER
  b([x, h / 2, 0], [w, h, w], CREAM)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b([x + sx * (w / 2 - 5), 59, sz * (w / 2 - 5)], [20, 118, 20], CREAM, { stack: true }); b([x + sx * (w / 2 - 6), 74, sz * (w / 2 - 6)], [15, 148, 15], CREAM, { stack: true }) }
  for (const s of [-1, 1]) { b([x, h + 2, s * w / 2], [w + 5, 5, 6], SHADE, { thin: true }); b([x + s * w / 2, h + 2, 0], [6, 5, w + 5], SHADE, { thin: true }) }
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const put = (u: number, y: number, a: number, c: number, color: string) => b([x + nx * (w / 2 + 0.4) + nz * u, y, nz * (w / 2 + 0.4) + nx * u], nx ? [1.8, c, a] : [a, c, 1.8], color, { thin: true })
    for (const u of [-13, 0, 13]) { put(u, 66, 5.6, 78, GLASS); put(u, 126, 5.6, 9, GLASS) }
    put(0, 148, 10, 8, GLASS)
  }
  b([66, 17, 80], [84, 34, 66], CREAM); b([66, 35.5, 80], [78, 4, 60], ROOF)
  for (const u of [-24, 0, 24]) b([66 + u, 18, 113.4], [11, 12, 1.6], GLASS, { thin: true })
  b([132, 16, -2], [38, 32, 44], CREAM); b([132, 33.5, -2], [33, 4, 39], ROOF)
}

function dome(w: number, h: number) {
  const N = 40, M = 14, pos: number[] = [], idx: number[] = []
  for (let j = 0; j <= M; j++) {
    const a = (j / M) * Math.PI / 2, r = Math.pow(Math.cos(a), 0.62) * w / 2, y = Math.sin(a) * h
    for (let i = 0; i <= N; i++) { const u = (i / N) * Math.PI * 2, c = Math.cos(u), s = Math.sin(u), k = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -1 / 5); pos.push(c * k * r, y, s * k * r) }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
const edge = (a: number) => 1 + 0.09 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5 + 2)
const RX = 232, RZ = 172, CX = -6, CZ = 22
function land(k = 1) { const s = new THREE.Shape(); for (let i = 0; i <= 72; i++) { const a = (i / 72) * Math.PI * 2, r = edge(a) * k; const x = Math.cos(a) * RX * r, y = Math.sin(a) * RZ * r; if (i) s.lineTo(x, y); else s.moveTo(x, y) } return s }
const road = (x: number, z: number) => Math.abs(z - (122 + 14 * Math.sin(x / 60))) < 15 && x < 60 || (x > 28 && z > 44 && z < 140) || (Math.abs(x - 176) < 14 && z > -80)

function solid(parent: THREE.Object3D, ground = true) {
  const g = new THREE.Group(); parent.add(g)
  const add = (geo: THREE.BufferGeometry, look: Parameters<typeof paint>[1], at: P3) => { const m = paint(geo, look); m.position.set(...at); g.add(m); return m }
  const skin = newId(), dark = newId()
  for (const b of blocks) add(new THREE.BoxGeometry(...b.size), { color: b.color, shade: b.color === GLASS ? 0.05 : 0.17, id: b.color === CREAM ? skin : b.color === ROOF ? dark : undefined }, b.at)
  add(dome(TOWER.w - 2, 34), { color: DOME, shade: 0.24 }, [TOWER.x, TOWER.h + 4, 0])
  if (ground) {
    const e = extrude(land(), 12, 14); e.rotateX(-Math.PI / 2); add(e, { color: HEATH, shade: 0.16 }, [CX, -12.5, CZ])
    const s = new THREE.Shape(); s.moveTo(-200, 100); s.bezierCurveTo(-120, 150, -60, 92, 24, 124); s.lineTo(24, 44); s.lineTo(150, 44); s.lineTo(150, 150); s.lineTo(30, 158); s.bezierCurveTo(-60, 124, -110, 176, -196, 128); s.closePath()
    const f = new THREE.ShapeGeometry(s, 20); f.rotateX(Math.PI / 2); add(f, { color: ROAD, shade: 0, side: THREE.DoubleSide, back: ROAD }, [0, 0.4, 0])
    for (const [x, z, r] of [[-196, 60, 15], [-206, 28, 11], [-150, -96, 17], [-90, -110, 13], [30, -112, 16], [150, -76, 14], [196, 30, 12]] as P3[]) { const t = new THREE.SphereGeometry(r, 22, 14); t.scale(1.15, 0.9, 1); add(t, { color: MOSS, shade: 0.2 }, [x, r * 0.55, z]) }
  }
  return g
}

type Splat = { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; c: THREE.Color; ground: boolean; r: number; r2: number }

function makeSplats(step: number, seed = 7) {
  const rnd = seeded(seed), out: Splat[] = [], Z = V(0, 0, 1)
  const push = (p: THREE.Vector3, n: THREE.Vector3, a: number, b: number, color: string, ground = false, wob = 1) => {
    const q = new THREE.Quaternion().setFromUnitVectors(Z, n); q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, (rnd() - 0.5) * 0.7 * wob))
    q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.16 * wob, (rnd() - 0.5) * 0.16 * wob, 0)))
    const c = new THREE.Color(color), l = 1 + (rnd() - 0.5) * 0.1 * wob; c.r = clamp(c.r * l); c.g = clamp(c.g * l); c.b = clamp(c.b * l)
    out.push({ p: p.clone().addScaledVector(n, (rnd() - 0.5) * step * 0.22), q, s: V(a, b, Math.max(1.6, Math.min(a, b) * 0.42)), c, ground, r: rnd(), r2: rnd() })
  }
  const inside = (p: THREE.Vector3, me: Block) => blocks.some(b => b !== me && !b.thin && Math.abs(p.x - b.at[0]) < b.size[0] / 2 - 0.5 && Math.abs(p.y - b.at[1]) < b.size[1] / 2 - 0.5 && Math.abs(p.z - b.at[2]) < b.size[2] / 2 - 0.5)
  for (const b of blocks) {
    const [w, h, d] = b.size, at = V(...b.at)
    if (b.stack) {
      const top = at.y + h / 2, low = h > 130 ? 118 : 0, n = Math.round((top - low) / (step * 1.25)), dy = (top - low) / n
      for (let i = 0; i < n; i++) { push(V(at.x, low + (i + 0.5) * dy, at.z), V(0, 0, 1), w * 0.6, dy * 0.66, b.color, false, 0.5); out[out.length - 1].s.z = d * 0.6 }
      continue
    }
    if (b.thin) {
      const k = [w, h, d], long = k.indexOf(Math.max(...k)), side = k.filter((_, i) => i !== long).sort((x, y) => y - x)[0], n = Math.max(1, Math.round(k[long] / Math.max(step * 1.9, side * 1.4)))
      for (let i = 0; i < n; i++) { const p = at.clone(), len = k[long] / n; p.setComponent(long, p.getComponent(long) + (i - (n - 1) / 2) * len); const s = V(w, h, d).multiplyScalar(0.56); s.setComponent(long, len * 0.62); for (let j = 0; j < 3; j++) s.setComponent(j, Math.max(s.getComponent(j), 1.8)); const c = new THREE.Color(b.color); if (b.color === GLASS) { const o = w < d ? 0 : 2; p.setComponent(o, p.getComponent(o) + Math.sign(p.getComponent(o) - (o ? 0 : p.x > TOWER.x ? TOWER.x : p.x > HALL.x1 ? TOWER.x : 0)) * 4.2); s.setComponent(o, 3.6); s.y *= 1.06; s.setComponent(2 - o, s.getComponent(2 - o) * 1.12) } out.push({ p, q: new THREE.Quaternion(), s, c, ground: false, r: rnd(), r2: rnd() }) }
      continue
    }
    const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3, number, number, number][] = [[V(0, 0, 1), V(1), V(0, 1), w, h, d], [V(0, 0, -1), V(1), V(0, 1), w, h, d], [V(1), V(0, 0, 1), V(0, 1), d, h, w], [V(-1), V(0, 0, 1), V(0, 1), d, h, w], [V(0, 1), V(1), V(0, 0, 1), w, d, h]]
    for (const [n, u, v, a, c, dep] of faces) {
      const st = b.color === ROOF ? step * 1.35 : step, nu = Math.max(1, Math.round(a / st)), nv = Math.max(1, Math.round(c / st))
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const du = a / nu, dv = c / nv, ju = nu > 2 ? (rnd() - 0.5) * 0.45 : 0, jv = nv > 2 ? (rnd() - 0.5) * 0.45 : 0
        const p = at.clone().addScaledVector(u, (i + 0.5 + ju - nu / 2) * du).addScaledVector(v, (j + 0.5 + jv - nv / 2) * dv).addScaledVector(n, dep / 2 - 1)
        if (inside(p.clone().addScaledVector(n, 2), b)) continue
        if (n.y < 0.5 && blocks.some(o => o.color === GLASS && Math.abs(p.clone().sub(V(...o.at)).dot(n)) < 5 && Math.abs(p.clone().sub(V(...o.at)).dot(u)) < Math.max(o.size[0] * Math.abs(u.x), o.size[2] * Math.abs(u.z)) / 2 + 1 && Math.abs(p.y - o.at[1]) < o.size[1] / 2)) continue
        push(p, n, du * (0.62 + rnd() * 0.16), dv * (0.62 + rnd() * 0.16), b.color)
      }
    }
  }
  const D = dome(TOWER.w - 2, 34), dp = D.attributes.position, dn = D.attributes.normal, k = Math.max(2, Math.round(step / 4.4))
  for (let j = 0; j <= 14; j += Math.max(2, Math.round(k * 0.9))) for (let i = 0; i < 40; i += j > 11 ? 10 : j > 8 ? k * 2 : k) { const m = j * 41 + i; push(V(dp.getX(m) + TOWER.x, dp.getY(m) + TOWER.h + 4, dp.getZ(m)), V(dn.getX(m), dn.getY(m), dn.getZ(m)).normalize(), step * 0.95, step * 0.8, DOME) }
  const gs = step * 1.75
  for (let x = -RX * 1.15; x < RX * 1.15; x += gs) for (let z = -RZ * 1.15; z < RZ * 1.15; z += gs) {
    const X = x + (rnd() - 0.5) * gs * 0.6, Zz = z + (rnd() - 0.5) * gs * 0.6, a = Math.atan2(Zz / RZ, X / RX), r = Math.hypot(X / RX, Zz / RZ) / edge(-a)
    if (r > 0.98) continue
    const wx = X + CX, wz = Zz + CZ
    const green = !road(wx, wz) && rnd() < 0.2
    push(V(wx, green ? 3 + rnd() * 5 : 0, wz), V(0, 1, 0), gs * (0.62 + rnd() * 0.2), gs * (0.6 + rnd() * 0.2), road(wx, wz) ? ROAD : green ? MOSS : rnd() < 0.3 ? '#ef8a55' : HEATH, true, green ? 1.6 : 0.8)
  }
  return out
}

function cloud(splats: Splat[], parent: THREE.Object3D, seg = 14) {
  const geo = new THREE.SphereGeometry(1, seg + 4, seg), n = splats.length
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(splats.flatMap(s => [s.c.r, s.c.g, s.c.b])), 3))
  geo.setAttribute('aId', new THREE.InstancedBufferAttribute(new Float32Array(splats.map((_, i) => ((i * 37) % 251 + 2) / 255)), 1))
  const vertexShader = `attribute vec3 aCol; attribute float aId; varying vec3 vN, vC; varying float vI;
    void main() { mat4 m = modelMatrix * instanceMatrix; mat3 r = mat3(m); vN = normalize(r * (normal / vec3(dot(r[0], r[0]), dot(r[1], r[1]), dot(r[2], r[2])))); vC = aCol; vI = aId; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }`
  const uniforms = { uKey: shared.uKey }
  const colour = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: `varying vec3 vN, vC; uniform vec3 uKey; void main() { float d = dot(normalize(vN), uKey); float s = mix(0.8, 1.0, smoothstep(-0.04, 0.02, d)) * mix(0.9, 1.0, smoothstep(0.36, 0.40, d)); gl_FragColor = vec4(vC * s, 1.0); }` })
  const id = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: `varying float vI; void main() { gl_FragColor = vec4(vI, 0.5, 0.5, 1.0); }`, blending: THREE.NoBlending })
  const mesh = new THREE.InstancedMesh(geo, colour, n) as THREE.InstancedMesh & { ink?: unknown }
  mesh.ink = { colour, id }; mesh.frustumCulled = false; parent.add(mesh)
  const M = new THREE.Matrix4()
  const put = (i: number, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3) => mesh.setMatrixAt(i, M.compose(p, q, s))
  splats.forEach((s, i) => put(i, s.p, s.q, s.s))
  return { mesh, put, done: () => { mesh.instanceMatrix.needsUpdate = true } }
}

const SHOT = { w: 300, h: 214 }
function takePhotos(views: { turn: number; tilt: number; zoom: number; x: number; y: number; sky: string }[]) {
  const el = document.createElement('canvas'), eng = new Ink(el, { preserve: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, SHOT.w / SHOT.h, 50, 9000)
  eng.width = 1.2; eng.size(SHOT.w, SHOT.h, 3); cam.position.z = SHOT.h / 2 / Math.tan(Math.PI / 15)
  const g = solid(scene)
  const out = views.map(v => {
    g.rotation.set(v.tilt, v.turn, 0, 'XYZ'); g.scale.setScalar(v.zoom); g.position.set(v.x, v.y, 0); g.updateMatrixWorld(true); eng.render(scene, cam)
    const pic = document.createElement('canvas'); pic.width = el.width; pic.height = el.height; pic.getContext('2d')!.drawImage(el, 0, 0)
    const { map } = canvasMap(SHOT.w, SHOT.h, c => { c.fillStyle = v.sky; c.fillRect(0, 0, SHOT.w, SHOT.h); c.drawImage(pic, 0, 0, SHOT.w, SHOT.h) }, 3)
    cam.updateMatrixWorld(true)
    const seen = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(g.matrixWorld)
    return { map, seen }
  })
  eng.dispose(); return out
}
function print(k: Kit, map: THREE.Texture, w: number, parent: THREE.Object3D = k.scene) {
  const g = new THREE.Group(), h = (w * SHOT.h) / SHOT.w, m = w * 0.055; parent.add(g)
  k.add(extrude(box2(w + m * 2, h + m * 2, 9), 5, 8), { color: '#ffffff', shade: 0.12 }, [0, 0, -5], [0, 0, 0], g)
  k.add(new THREE.PlaneGeometry(w, h), { map, glow: 1, shade: 0 }, [0, 0, 0.6], [0, 0, 0], g)
  return g
}

const gather = (k: Kit) => {
  const { scene } = k, g = new THREE.Group(); scene.add(g)
  const views = [
    { turn: -0.55, tilt: 0.2, zoom: 0.62, x: 0, y: -44, sky: '#ffe3a3' }, { turn: 0.5, tilt: 0.34, zoom: 0.6, x: 6, y: -34, sky: '#ffc58c' }, { turn: -1.25, tilt: 0.14, zoom: 0.9, x: 10, y: -78, sky: '#a9d5ff' },
    { turn: -0.2, tilt: 0.62, zoom: 0.56, x: 0, y: -26, sky: '#c9f0d2' }, { turn: 0.15, tilt: 0.1, zoom: 1.02, x: -62, y: -90, sky: '#ffe7ae' },
  ]
  const shots = takePhotos(views)
  const place: { at: P3; turn: P3; w: number }[] = [
    { at: [-318, 196, 20], turn: [0.06, 0.42, 0.13], w: 236 }, { at: [-352, -22, 90], turn: [0, 0.5, -0.09], w: 214 }, { at: [-262, -226, 170], turn: [-0.16, 0.36, 0.12], w: 206 },
    { at: [352, 214, -40], turn: [0.1, -0.42, -0.14], w: 232 }, { at: [372, -204, 130], turn: [-0.12, -0.5, 0.1], w: 212 },
  ]
  const cards = place.map((p, i) => { const c = print(k, shots[i].map, p.w); c.position.set(...p.at); c.rotation.set(...p.turn); return c })
  const list = makeSplats(12.5), c = cloud(list, g)
  const from = list.map((s, i) => { const n = i % 5, v = s.p.clone().applyMatrix4(shots[n].seen); return { n, x: clamp(v.x, -0.94, 0.94) * place[n].w / 2, y: clamp(v.y, -0.94, 0.94) * place[n].w * SHOT.h / SHOT.w / 2 } })
  const inv = new THREE.Matrix4(), a = V(), b = V(), s = V(), q = new THREE.Quaternion()
  return (t: number) => {
    const w = (t / 6) * Math.PI * 2
    g.rotation.set(0.4, -0.62 + Math.sin(w) * 0.2, 0); g.scale.setScalar(1.36); g.position.set(26, -118, -40); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert()
    cards.forEach((x, i) => { x.position.y = place[i].at[1] + Math.sin(w + i * 1.3) * 5; x.rotation.z = place[i].turn[2] + Math.sin(w + i) * 0.012; x.updateMatrixWorld(true) })
    list.forEach((sp, i) => {
      if (sp.ground) return
      const o = from[i], hgt = clamp(sp.p.y / 200), d = hgt * 1.7 + sp.r * 0.7 - 0.25, x = (((t - d) % 6) + 6) % 6, back = 4.35 + (1 - hgt) * 0.5 + sp.r2 * 0.4 - d
      const u = ease(x / 1.15) * (1 - ease((x - back) / 0.85))
      a.set(o.x, o.y, 2).applyMatrix4(cards[o.n].matrixWorld).applyMatrix4(inv)
      b.lerpVectors(a, sp.p, u); b.y += Math.sin(u * Math.PI) * (26 + sp.r2 * 60); b.x += Math.sin(u * Math.PI) * (sp.r - 0.5) * 60
      q.copy(sp.q); const spin = (1 - u) * (sp.r2 - 0.5) * 7; q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(spin, spin * 0.7, 0)))
      s.copy(sp.s).multiplyScalar(smooth(u * 5) * (1 + Math.sin(u * Math.PI) * 0.12)); if (u < 0.075) s.setScalar(0.0001)
      c.put(i, b, q, s)
    })
    c.done()
  }
}

function key(k: Kit, parent: THREE.Object3D, at: THREE.Vector3, to: THREE.Vector3, size: number, r = 1.5) {
  const g = new THREE.Group(); g.position.copy(at); parent.add(g); g.lookAt(to.clone().applyMatrix4(parent.matrixWorld)); const w = size, h = size * 0.62, d = size * 1.05, id = newId()
  const c: P3[] = [[-w / 2, -h / 2, d], [w / 2, -h / 2, d], [w / 2, h / 2, d], [-w / 2, h / 2, d]]
  const bar = (a: P3, b: P3) => k.add(new THREE.TubeGeometry(new THREE.LineCurve3(V(...a), V(...b)), 1, r, 8), { color: '#ffc21a', glow: 1, id, noInk: true }, [0, 0, 0], [0, 0, 0], g)
  c.forEach((p, i) => { bar(p, c[(i + 1) % 4]); bar([0, 0, 0], p) })
  return g
}
function toyCamera(k: Kit) {
  const g = new THREE.Group(), flip = Math.PI / 2; k.scene.add(g)
  k.add(extrude(box2(112, 76, 17), 50, 10, 4), { color: '#ffcf0a', shade: 0.17 }, [0, 0, -29], [0, 0, 0], g)
  k.add(extrude(box2(44, 20, 6), 34, 8), { color: '#ffcf0a', shade: 0.17 }, [0, 44, -20], [0, 0, 0], g)
  k.add(new THREE.CylinderGeometry(9, 9, 10, 26), { color: '#ea2a1f', shade: 0.2 }, [36, 42, -2], [0, 0, 0], g)
  k.add(new THREE.CylinderGeometry(31, 31, 26, 44), { color: '#ffffff', shade: 0.15 }, [0, -2, 34], [flip, 0, 0], g)
  k.add(new THREE.CylinderGeometry(25, 25, 27, 44), { color: '#17171a', shade: 0.3 }, [0, -2, 36], [flip, 0, 0], g)
  k.add(new THREE.CircleGeometry(17, 40), { color: '#4aa8ff', shade: 0 }, [0, -2, 50], [0, 0, 0], g)
  k.add(new THREE.CircleGeometry(5, 24), { color: '#ffffff', shade: 0, glow: 1, noInk: true }, [-7, 5, 50.6], [0, 0, 0], g)
  return g
}

const aim = (g: THREE.Object3D, p: P3, x: number, y: number) => { g.position.set(0, 0, 0); g.updateMatrixWorld(true); const q = V(...p).applyMatrix4(g.matrixWorld); g.position.set(x - q.x, y - q.y, -q.z); g.updateMatrixWorld(true) }

const studio = (k: Kit) => {
  const g = new THREE.Group(); k.scene.add(g); g.rotation.set(0.36, -0.6, 0); g.scale.setScalar(1.14); aim(g, [0, 60, 0], -128, -54)
  solid(g)
  const inv = g.matrixWorld.clone().invert(), eye = V(446, 196, 170), look = V(60, 80, 0), lens = V(414, 180, 170)
  const keys = [V(330, 30, 70), V(236, 118, -190), V(-40, 150, -300), V(-330, 128, -120), V(-300, 120, 170), V(110, 172, 262)]
  const path = new THREE.CatmullRomCurve3([...keys, lens.applyMatrix4(inv)], false, 'centripetal')
  k.add(new THREE.TubeGeometry(path, 400, 2.6, 10), { color: '#4aa8ff', glow: 1, noInk: true }, [0, 0, 0], [0, 0, 0], g)
  keys.slice(0, 5).forEach(p => key(k, g, p, look, 62, 2.1))
  const c = toyCamera(k); c.position.copy(eye); c.lookAt(look.clone().applyMatrix4(g.matrixWorld)); c.scale.setScalar(1.36)
}

const INK = '#17171c', BAR = '#26262d'
const ui = { fontFamily: '"Host Grotesk Variable"', fontWeight: 700, letterSpacing: '-0.01em' } as const
const Icon = ({ d, fill, size = 46, color = '#fff' }: { d: string; fill?: boolean; size?: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? color : 'none'} stroke={color} strokeWidth={fill ? 0 : 2.1} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const I = {
  wave: 'M3 8 q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0 M3 13 q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0 M3 18 q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0',
  dots: [5, 12, 19].flatMap(x => [5, 12, 19].map(y => `M${x - 1.7} ${y} a1.7 1.7 0 1 0 3.4 0 a1.7 1.7 0 1 0 -3.4 0`)).join(' '),
  camera: 'M4 8 h3.5 l1.6 -2.6 h5.8 L16.500 8 H20 a1.500 1.500 0 0 1 1.500 1.500 v8.500 a1.500 1.500 0 0 1 -1.500 1.500 H4 a1.500 1.500 0 0 1 -1.500 -1.500 V9.500 A1.500 1.500 0 0 1 4 8 Z M8.500 13.500 a3.500 3.500 0 1 0 7 0 a3.500 3.500 0 1 0 -7 0',
  check: 'M3 12 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M8 12.300 l2.800 2.800 l5.200 -5.600',
  disc: 'M4 12 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
  box: 'M4 8 V4 h4 M11 4 h2 M16 4 h4 v4 M20 11 v2 M20 16 v4 h-4 M13 20 h-2 M8 20 H4 v-4 M4 13 v-2',
  undo: 'M8.500 4.500 L4 9 l4.500 4.500 M4 9 h10 a5.500 5.500 0 0 1 0 11 h-3',
  bin: 'M4 6.500 h16 M9 6 V3.500 h6 V6 M6 6.500 l1 14 h10 l1 -14 M10 10.500 v6 M14 10.500 v6',
  play: 'M6 3.500 L20.500 12 L6 20.500 Z', prev: 'M4 4 h3 v16 H4 Z M20.500 4 v16 L8.500 12 Z', next: 'M17 4 h3 v16 h-3 Z M3.500 4 v16 L15.500 12 Z', plus: 'M12 4 v16 M4 12 h16', minus: 'M4 12 h16',
}
const Rule = ({ h = 46 }: { h?: number }) => <i style={{ width: 3, height: h, background: '#44444e', flex: 'none' }} />

const loupe = (k: Kit) => {
  const { add } = k, g = new THREE.Group(); k.scene.add(g); g.position.set(26, 34, 0)
  add(new THREE.TorusGeometry(214, 20, 20, 120), { color: '#ffffff', shade: 0.14 }, [0, 0, 0], [0, 0, 0], g)
  const a = -0.83, h = new THREE.Group(); h.rotation.z = a; g.add(h)
  add(new THREE.CylinderGeometry(17, 17, 60, 30), { color: '#d9d9dd', shade: 0.16 }, [250, 0, 0], [0, 0, Math.PI / 2], h)
  add(new THREE.CylinderGeometry(33, 30, 300, 36), { color: '#2b4dff', shade: 0.2 }, [420, 0, 0], [0, 0, Math.PI / 2], h)
}
const near = (zoom: number, x: number, y: number, dots: boolean) => (k: Kit) => {
  const g = new THREE.Group(); k.scene.add(g); g.rotation.set(0.2, -0.62, 0); g.scale.setScalar(zoom); aim(g, [76, 150, 0], x, y)
  if (dots) cloud(makeSplats(9.5, 11), g, 26); else solid(g)
}

const LEN = 1080, X0 = -40, KEYS = [0.1, 0.262, 0.4, 0.52, 0.7, 0.862]
const played = (k: Kit) => {
  const g = new THREE.Group(); k.scene.add(g)
  const list = makeSplats(12.5, 3), c = cloud(list, g, 16), s = V(), p = V()
  return (t: number) => {
    const u = t / 6, w = u * Math.PI * 2
    g.rotation.set(0.3, 0.62 + Math.sin(w) * 0.16, 0); g.scale.setScalar(1.86); g.position.set(-24, -78, 0)
    list.forEach((sp, i) => {
      if (sp.ground) { if (sp.p.z > 150) c.put(i, sp.p, sp.q, s.setScalar(0.0001)); return }
      const h = clamp(sp.p.y / 205), a = smooth((u - h * 0.18 - sp.r * 0.06) / 0.06), b = smooth((u - 0.47 - (1 - h) * 0.24 - sp.r * 0.07) / 0.07), z = smooth((u - 0.88 - sp.r * 0.07) / 0.05)
      const dot = 2.3
      s.set(mix(sp.s.x, dot, b), mix(sp.s.y, dot, b), mix(sp.s.z, dot, b)).multiplyScalar(Math.max(0.0001, a * (1 - z)))
      p.copy(sp.p); p.y += (1 - a) * 40 * (0.4 + sp.r2)
      c.put(i, p, sp.q, s)
    })
    c.done()
  }
}

export const pieces: Piece[] = [
  {
    id: 'gather', w: 900, loop: 6, poster: 2.25, alt: 'Loose photos of Radio Kootwijk, and hundreds of coloured ellipsoids that fly out of them and build the same building in 3D',
    View: ({ t }) => <div style={{ position: 'absolute', inset: 0, background: '#c4e6ff' }}><Scene w={900} t={t} build={gather} /></div>,
  },
  {
    id: 'window', w: 1180, alt: 'The OpenGaussian window: the building in a dark viewer, with a blue camera path around it that runs out of the window to a yellow camera',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#f08050' }}>
      <div style={{ position: 'absolute', left: -60, top: 52, width: 1010, height: 720, borderRadius: 40, background: '#fff', boxShadow: '0 0 0 3px #a8a8b0' }}>
        <div style={{ position: 'absolute', inset: 14, borderRadius: 28, background: INK, overflow: 'hidden' }}>
          <div style={{ height: 88, background: BAR, display: 'flex', alignItems: 'center', gap: 36, padding: '0 0 0 76px' }}>
            <span style={{ background: '#45454f', borderRadius: 14, padding: 11, display: 'flex' }}><Icon d={I.wave} /></span><Icon d={I.dots} fill /><Icon d={I.camera} /><Rule /><Icon d={I.check} /><Icon d={I.disc} fill /><Icon d={I.box} /><Icon d={I.undo} /><span style={{ background: '#5a2a2f', borderRadius: 14, padding: 11, display: 'flex' }}><Icon d={I.bin} color="#ff7a74" /></span>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 488, height: 260, background: BAR, borderTop: '3px solid #3a3a44' }} />
          <div style={{ position: 'absolute', left: 76, right: 44, top: 491, height: 84, display: 'flex', alignItems: 'center', gap: 32, color: '#fff', ...ui, fontSize: 36 }}>
            <Icon d={I.play} fill /><Icon d={I.prev} fill /><Icon d={I.next} fill /><Rule />Add effect…<span style={{ marginLeft: 'auto', color: '#c5c5cf', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>0:20.0</span>
          </div>
        </div>
      </div>
      <Scene w={1180} build={studio} />
    </div>,
  },
  {
    id: 'loupe', w: 620, alt: 'A magnifying glass over the tower shows that the model is made of small ellipsoids',
    View: () => <div style={{ position: 'absolute', inset: 0, background: '#ffcf3a' }}>
      <Scene w={620} build={near(1.72, 26, 34, false)} />
      <div style={{ position: 'absolute', left: 310 + 26 - 208, top: 320 - 34 - 208, width: 416, height: 416, borderRadius: 999, overflow: 'hidden', background: '#fff1bf' }}><Scene w={620} build={near(3.5, 26, 34, true)} style={{ left: -128, top: -78 }} /></div>
      <Scene w={620} build={loupe} />
    </div>,
  },
  {
    id: 'timeline', w: 1000, loop: 6, poster: 3.75, alt: 'The timeline of OpenGaussian: while the playhead passes the clips Dissolve and Point cloud, the building appears and turns into points',
    View: ({ t }) => {
      const x = X0 + (t / 6) * LEN
      return <div style={{ position: 'absolute', inset: 0, background: '#3d7bff' }}>
        <Scene w={1000} t={t} build={played} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 262, background: INK, borderTop: '3px solid #a8a8b0' }}>
          <svg width={1000} height={262} style={{ position: 'absolute', inset: 0 }}>
            <path d="M0 62 H1000" stroke="#5b5b67" strokeWidth={5} />
            {KEYS.map(k => { const X = X0 + k * LEN, on = Math.abs(X - x) < 26; return <rect key={k} x={-19} y={-19} width={38} height={38} rx={6} transform={`translate(${X} 62) rotate(45) scale(${on ? 1.2 : 1})`} fill="#4aa8ff" stroke={on ? '#fff' : '#4aa8ff'} strokeWidth={5} /> })}
            <rect x={-40} y={180} width={X0 + 0.275 * LEN + 40} height={60} rx={14} fill="#2f5f96" stroke="#5aa0ea" strokeWidth={4} />
            <rect x={X0 + 0.255 * LEN + 34} y={110} width={1000} height={60} rx={14} fill="#5b3fa8" stroke="#a583ff" strokeWidth={4} />
            <text x={30} y={222} fill="#fff" fontSize={36} style={ui}>Dissolve</text><text x={X0 + 0.255 * LEN + 58} y={152} fill="#fff" fontSize={36} style={ui}>Point cloud</text>
          </svg>
          <i style={{ position: 'absolute', left: x - 4, top: -4, width: 8, height: 270, background: '#fff' }} /><i style={{ position: 'absolute', left: x - 22, top: -26, width: 44, height: 44, borderRadius: 14, background: '#fff', boxShadow: '0 0 0 3px #a8a8b0' }} />
        </div>
      </div>
    },
  },
]
