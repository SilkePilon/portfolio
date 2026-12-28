import * as THREE from 'three'
import { U, Spring, solid, slab, rect, sheet, drum, focusChunk, gateChunk, type Num, type Ctx, type print } from './kit'
import { board, colour, glow, ledChunk } from './signal-led'
import { join } from './signal-join'
import { Dots, health, year, music, ease, type Program } from './dots'
import type { Part, Data, Health, Track } from './part'

export const GRID = 38

const domeVertex = `
  varying vec3 vP; varying vec3 vNl; varying vec3 vRay; uniform vec3 uEye;
  void main() { vP = position; vNl = normal; vRay = position - uEye; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const domeFragment = `
  varying vec3 vP; varying vec3 vNl; varying vec3 vRay;
  uniform sampler2D uDots; uniform float uR, uPower; uniform vec3 uGlass, uRim, uEdge, uGlow;
  ${focusChunk}
  ${gateChunk}
  ${ledChunk}
  const vec2 SIZE = vec2(${GRID}.0);
  vec2 behind(vec3 ray, vec3 n, float bend) {
    vec3 b = refract(ray, n, 1.0 / bend); if (b.z > -0.01) b = ray;
    return ((vP.xy - b.xy * (vP.z / b.z)) / uR * 0.49 + 0.5) * SIZE;
  }
  void main() {
    vec3 n = normalize(vNl), ray = normalize(vRay);
    float rad = length(vP.xy) / uR, fe = fwidth(rad);
    vec3 r = leds(behind(ray, n, 1.13), SIZE), g = leds(behind(ray, n, 1.20), SIZE), b = leds(behind(ray, n, 1.27), SIZE);
    float crescent = smoothstep(0.885 - fe, 0.885 + fe, length(vP.xy / uR - vec2(-0.075, 0.115)));
    vec3 c = mix(uGlass, uRim, crescent);
    c = mix(c, uEdge, smoothstep(0.985 - fe, 0.985 + fe, rad) * 0.6);
    c += vec3(r.x, g.x, b.x) * 0.027;
    c += vec3(r.y, g.y, b.y) * vec3(0.985, 0.975, 1.0) * min(uPower, 1.0) + vec3(r.z, g.z, b.z) * uGlow * uPower * uPower;
    vec2 o = (vP.xy / uR - vec2(0.30, 0.47)) / vec2(0.225, 0.172);
    float ol = length(o), oe = fwidth(ol);
    c = mix(min(c, 1.0), vec3(1.0), (1.0 - smoothstep(1.0 - oe, 1.0 + oe, ol)) * mix(0.44, 0.24, uNight));
    gl_FragColor = vec4(focused(c), 1.0);
    gate();
  }`

export type Screen = { dots: ReturnType<typeof print>; draw: (d: (c: Ctx) => void) => void; show: (d: Dots) => boolean; power: Num; mesh: THREE.Mesh; lens: THREE.Group; tone: (t: Glass, by: number) => void }
export type Glass = { glass: string; rim: string; deep?: string }

const shades = new Map<Glass, [string, THREE.Vector3][]>()
const shadesOf = (t: Glass) => { let s = shades.get(t); if (!s) shades.set(t, (s = [['uGlass', colour(t.glass)], ['uRim', colour(t.rim)], ['uEdge', colour(t.deep ?? t.rim)], ['uGlow', glow(t.deep ?? t.rim)]])); return s }

export function screen(r: number, tint: Glass, focus: Num): Screen {
  const b = board(GRID, GRID), bulge = 0.36, power = { value: 1 }
  const geo = new THREE.SphereGeometry(1, 72, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(r, r, r * bulge)
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uFocus: focus, uDots: { value: b.dots.map }, uR: { value: r }, uPower: power, uGlass: { value: colour(tint.glass) }, uRim: { value: colour(tint.rim) }, uEdge: { value: colour(tint.deep ?? tint.rim) }, uGlow: { value: glow(tint.deep ?? tint.rim) }, uEye: { value: new THREE.Vector3() } },
    vertexShader: domeVertex, fragmentShader: domeFragment,
  })
  const mesh = new THREE.Mesh(geo, mat), inv = new THREE.Matrix4()
  mesh.onBeforeRender = (_r, _s, cam) => { mat.uniforms.uEye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(mesh.matrixWorld).invert()) }
  const lens = new THREE.Group(); lens.add(mesh)
  return { dots: b.dots, power, mesh, lens, show: b.show, tone: (t, by) => { for (const [k, v] of shadesOf(t)) mat.uniforms[k].value.lerp(v, by) }, draw: d => { b.dots.redraw(c => { c.fillStyle = '#000'; c.fillRect(0, 0, GRID, GRID); c.fillStyle = '#fff'; d(c) }); b.read() } }
}

export function hood(r: number, long: number, cover = 206, thick = 0.012, focus?: Num) {
  const half = (cover / 2) * (Math.PI / 180), n = 132, m = 5, pos: number[] = [], nor: number[] = [], ix: number[] = []
  const reach = (t: number) => long * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 8.5)), 1.22)
  const wall = (t: number) => thick * Math.min(1, Math.sqrt(Math.max(0, (1 - Math.abs(t)) / 0.12)))
  const point = (i: number, out: boolean, z: number) => { const u = (i / n) * 2 - 1, t = u * (1.5 - 0.5 * u * u), a = t * half, q = r + (out ? wall(t) : 0); pos.push(Math.sin(a) * q, Math.cos(a) * q, z * reach(t)); return a }
  for (const out of [true, false]) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = point(i, out, j / m), s = out ? 1 : -1; nor.push(Math.sin(a) * s, Math.cos(a) * s, 0) }
  const row = m + 1, side = (n + 1) * row, edge = side * 2
  for (const out of [true, false]) for (let i = 0; i <= n; i++) { point(i, out, 1); nor.push(0, 0, 1) }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) { const a = i * row + j, b = a + row; ix.push(a, a + 1, b, b, a + 1, b + 1); const c = a + side, d = b + side; ix.push(c, d, c + 1, d, d + 1, c + 1) }
    const f = edge + i, h = f + n + 1; ix.push(f, h, f + 1, f + 1, h, h + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(ix)
  return solid(g, { focus, side: THREE.DoubleSide, takes: 0, shade: 0.8 })
}

export function screws(r: number, focus: Num, at: [number, number, number][]) {
  const g = new THREE.Group()
  g.add(solid(join(at.map(([x, y]) => new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55).translate(x, y, 0))), { focus, takes: 0, line: 0.6 }))
  g.add(solid(join(at.map(([x, y, turn]) => sheet(rect(r * 1.35, r * 0.34, 0.001)).rotateZ(turn).translate(x, y, r * 0.57))), { color: '#b9b9c0', flat: true, bare: true, focus, takes: 0 }))
  return g
}
export const screw = (r: number, focus: Num, turn = 0.6) => screws(r, focus, [[0, 0, turn]])

export type Tint = { plate: string; deep: string; glass: string; rim: string }

const STEP = 0.625, WIDE = 0.69, LENS = 0.266, FACE = 0.0465, TICK = 1 / 24
const LIFT = 0.007
const ALARM: Partial<Record<Health, Glass>> = {
  down: { glass: '#3a070b', rim: '#64131a', deep: '#b51b27' },
  degraded: { glass: '#2e1f03', rim: '#523a08', deep: '#b98200' },
  maintenance: { glass: '#0a1634', rim: '#1a2c5c', deep: '#3f5fc4' },
}

export function signal(tint: Tint, focus: Num): Part & { screens: Screen[]; lamps: THREE.Object3D[]; set: (d: Data) => void } {
  const root = new THREE.Group(), screens: Screen[] = [], lamps: THREE.Object3D[] = [], visors: { tilt: THREE.Group; lift: Spring; glow: Spring }[] = []
  const tall = STEP * 3 + 0.01, bw = WIDE + 0.06, bh = tall + 0.06, white = { focus }
  root.add(solid(slab(rect(bw - 0.012, bh - 0.012, 0.144), 0.1, 18, 0.012).translate(0.01, -0.01, -0.222), { ...white, casts: true }))
  root.add(solid(slab(rect(bw, bh, 0.15), 0.07, 18, 0.01).translate(0.01, -0.01, -0.12), { ...white, casts: true }))
  root.add(solid(slab(rect(WIDE, tall, 0.13), 0.05, 18, 0.006).translate(0, 0, -0.05), { color: tint.plate, focus, shade: 0 }))
  root.add(solid(join([1, -1].flatMap(k => [slab(rect(0.092, 0.12, 0.018), 0.014, 8, 0.004).translate(0, 0, -0.004), slab(rect(0.05, 0.052, 0.012), 0.012, 8, 0.003).translate(0, 0, 0.008)]
    .map(g => g.rotateY(Math.PI / 2).translate(0.01 + bw / 2, k * STEP * 0.5 - 0.01, -0.12)))), white))
  for (let i = 0; i < 3; i++) {
    const box = new THREE.Group(); box.position.set(-0.012, (1 - i) * STEP, 0); root.add(box); lamps.push(box)
    const dw = WIDE - 0.034, dh = STEP - 0.026
    const pins = [0.17, -0.17].flatMap(y => [-1, 0, 1].map(k => drum(k ? 0.0125 : 0.0145, 0.03, 0.004, 20).translate(dw / 2 + 0.006, y + k * 0.031, 0.012)))
    box.add(solid(join([slab(rect(dw, dh, 0.108), 0.045 - LIFT, 18, 0.008).translate(0, 0, LIFT), ...pins]), white))
    box.add(solid(sheet(rect(dw - 0.02, dh - 0.02, 0.098)).translate(0, 0, FACE), { color: tint.plate, flat: true, bare: true, focus, takes: 0.45 }))
    const s = screen(LENS, tint, focus); s.lens.position.z = FACE + 0.0005; box.add(s.lens); screens.push(s)
    box.add(solid(new THREE.RingGeometry(LENS - 0.004, LENS + 0.005, 96).translate(0, 0, FACE + 0.001), { color: tint.deep, flat: true, bare: true, focus, takes: 0 }))
    const h = hood(LENS + 0.006, 0.22, 206, 0.012, focus), low = -0.26 * LENS, tilt = new THREE.Group()
    tilt.position.set(0, low, FACE); h.position.y = -low; tilt.add(h); box.add(tilt); visors.push({ tilt, lift: new Spring(0, 210, 13), glow: new Spring(0, 120, 20) })
    const qx = dw / 2 - 0.058, qy = dh / 2 - 0.058, heads = screws(0.02, focus, [[qx, qy, 0.5 + i], [-qx, -qy, 1.1 - i * 0.7], [qx, -qy, 0.2 + i * 1.3]])
    heads.position.z = FACE; box.add(heads)
  }

  let had: Data | undefined, live: Track | null = null, said: string | null = null, mood: Glass = tint
  const run: Program[] = [health(null), year([]), music(null)], old: (Program | null)[] = [null, null, null], gone = [1, 1, 1]
  const swap = (i: number, p: Program) => { old[i] = had ? run[i] : null; gone[i] = 0; run[i] = p }
  const pic = new Dots(GRID, GRID), a = new Dots(GRID, GRID), b = new Dots(GRID, GRID), due = [0, -TICK / 3, (-TICK * 2) / 3], look = { t: 0, dt: TICK, over: false, calm: false }
  return {
    root, screens, lamps,
    set(d) {
      const say = d.status && [d.status.health, d.status.title, ...d.status.sites.map(s => s.health)].join()
      if (say !== said) { swap(0, health(d.status)); said = say; mood = (d.status && ALARM[d.status.health]) ?? tint }
      if (!had || d.weeks.join() !== had.weeks.join()) swap(1, year(d.weeks))
      const n = d.track
      if (live && n && live.title === n.title && live.artist === n.artist && live.playing === n.playing) Object.assign(live, n)
      else if (live || n) { live = n && { ...n }; swap(2, music(live)) }
      had = d
    },
    step(dt, s) {
      screens[0].tone(mood, s.calm ? 1 : 1 - Math.exp(-dt * 5))
      for (let i = 0; i < 3; i++) {
        const v = visors[i], on = s.sub === i ? s.hover : 0
        v.lift.to = on; v.glow.to = on
        v.tilt.rotation.x = -0.12 * (s.calm ? on : v.lift.step(dt))
        screens[i].power.value = 0.94 + 0.3 * (s.calm ? on : v.glow.step(dt))
        due[i] += dt
        if (due[i] < TICK) continue
        look.dt = Math.min(0.25, Math.floor(due[i] / TICK) * TICK); due[i] %= TICK
        look.t = s.t; look.over = on > 0.3; look.calm = s.calm
        const was = old[i]
        if (was && !s.calm && (gone[i] += look.dt / 0.6) < 1) { was(a.clear(), look); run[i](b.clear(), look); pic.wipe(a, b, ease(gone[i])) }
        else { old[i] = null; run[i](pic.clear(), look) }
        screens[i].show(pic)
      }
    },
  }
}
