import * as THREE from 'three'
import { Spring, clamp } from './toon'
import { Fresh, turn } from './turn'

export type Shot = { id: string; w: number; h: number; alt: string; loop: boolean; src: string }
type Card = { shot: Shot; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; x: number; w: number; tex?: THREE.Texture; film?: THREE.Texture; video?: HTMLVideoElement; state: 0 | 1 | 2; view: number; lift: Spring; show: Spring }
type Row = { el: HTMLElement; cards: Card[]; x: number; v: number; to: number | null; max: number; bend: number; drag: boolean; seen: number; top: number; shift: number; held: boolean }

const vert = `
  uniform vec2 uView, uSize; uniform vec3 uAt; uniform float uBend, uEdge, uRadius, uBow, uLift; varying vec2 vP;
  void main() {
    vec2 p = position.xy; vP = p * uSize;
    float x = uAt.x + (p.x + 0.5) * uSize.x, y = p.y * uSize.y * (1.0 + uLift * 0.03), z = uLift * 14.0;
    x += p.x * uSize.x * uLift * 0.03;
    float a = max(0.0, x - uEdge) / uRadius;
    x = min(x, uEdge) + uRadius * sin(min(a, 1.35));
    z += uBend * uRadius * (1.0 - cos(min(a, 1.35)));
    z += uBow * sin(clamp(x / uView.x, 0.0, 1.0) * 3.14159);
    float s = 1100.0 / (1100.0 - z);
    vec2 q = vec2(uEdge + (x - uEdge) * s, uAt.y + y * s);
    gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - (uView.y * 0.5 - q.y) / (uView.y * 0.5), 0.5 - uAt.z * 0.001, 1.0);
    gl_Position.y = q.y / (uView.y * 0.5);
  }`
const frag = `
  uniform sampler2D uMap; uniform vec2 uSize; uniform float uHas, uShow, uNight, uRound; varying vec2 vP;
  void main() {
    vec2 d = abs(vP) - uSize * 0.5 + uRound; float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uRound;
    float w = max(fwidth(e), 0.4), a = 1.0 - smoothstep(-w, 0.0, e);
    if (a < 0.01) discard;
    vec3 blank = mix(vec3(0.957, 0.957, 0.965), vec3(0.12, 0.125, 0.14), uNight);
    vec3 c = mix(blank, texture2D(uMap, vP / uSize + 0.5).rgb, uHas);
    float line = 1.0 - smoothstep(0.0, w, abs(e + 0.9) - 0.5);
    c = mix(c, mix(vec3(0.0), vec3(1.0), uNight), line * 0.09);
    gl_FragColor = vec4(c, 1.0) * a * uShow;
  }`

export class Rows {
  private r: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private rows: Row[] = []
  private view = { w: 0, h: 0 }
  private night = { value: 0 }
  private loader = new THREE.TextureLoader()
  private geo = new THREE.PlaneGeometry(1, 1, 48, 1)
  private raf = 0; private last = 0; private lastTop = 0; private fresh = new Fresh(); private parts: number[] = []; private bow = new Spring(0, 90, 14)
  private grab: { row: Row; id: number; x0: number; from: number; x: number; t: number; moved: boolean; card: Card | null } | null = null
  over: Card | null = null
  private off: (() => void)[] = []
  constructor(private canvas: HTMLCanvasElement, private scroller: HTMLElement, private pad: () => number, private ev: { open?: (s: Shot, row: number, at: DOMRect) => void; active?: (i: number) => void; still?: boolean }) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: !!ev.still })
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.setClearColor(0, 0)
  }

  add(el: HTMLElement, shots: Shot[], bend: number) {
    const row: Row = { el, cards: [], x: 0, v: 0, to: null, max: 0, bend, drag: false, seen: 0, top: 0, shift: 0, held: false }
    row.cards = shots.map((shot, i) => {
      const u = { uView: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(1, 1) }, uAt: { value: new THREE.Vector3() }, uBend: { value: bend }, uEdge: { value: 0 }, uRadius: { value: 600 }, uBow: { value: 0 }, uLift: { value: 0 }, uMap: { value: null as THREE.Texture | null }, uHas: { value: 0 }, uShow: { value: 0 }, uNight: this.night, uRound: { value: 18 } }
      const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, premultipliedAlpha: true, depthTest: false }))
      m.frustumCulled = false; this.scene.add(m)
      return { shot, mesh: m, x: 0, w: 0, state: 0, view: 0, lift: new Spring(0, 260, 24), show: new Spring(0, 60 - i * 4, 13) }
    })
    this.rows.push(row); const n = this.rows.length - 1
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { el.addEventListener(k, f, o); this.off.push(() => el.removeEventListener(k, f, o)) }
    on('pointerdown', e => { if (e.button) return; row.v = 0; row.to = null; this.grab = { row, id: e.pointerId, x0: e.clientX, from: row.x, x: e.clientX, t: performance.now(), moved: false, card: this.hit(row, e) } })
    on('pointermove', e => {
      const g = this.grab
      if (!g || g.row !== row) { this.over = this.hit(row, e); el.style.cursor = this.over ? 'grab' : ''; return }
      const dx = e.clientX - g.x0
      if (!g.moved && Math.abs(dx) > 5) { g.moved = true; row.drag = true; el.setPointerCapture(g.id); el.style.cursor = 'grabbing' }
      if (g.moved) { let x = g.from - dx; if (x < 0) x *= 0.35; if (x > row.max) x = row.max + (x - row.max) * 0.35; const t = performance.now(); row.v = row.v * 0.6 + (((x - row.x) / Math.max(1, t - g.t)) * 1000) * 0.4; g.t = t; row.x = x }
    })
    const end = (e: PointerEvent) => { const g = this.grab; if (!g || g.row !== row) return; this.grab = null; row.drag = false; el.style.cursor = this.over ? 'grab' : ''; if (!g.moved && e.type === 'pointerup' && g.card) this.ev.open?.(g.card.shot, n, this.rect(row, g.card)); else if (performance.now() - g.t > 80) row.v = 0 }
    on('pointerup', end); on('pointercancel', end); on('pointerleave', () => { this.over = null })
    on('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); row.to = null; row.v = 0; row.x = clamp(row.x + e.deltaX, 0, row.max) } }, { passive: false })
    on('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); this.shift(row, e.key === 'ArrowRight' ? 1 : -1) } if (e.key === 'Enter') { e.preventDefault(); const c = row.cards.find(c => c.x + c.w - row.x > this.pad() + 20); if (c) this.ev.open?.(c.shot, n, this.rect(row, c)) } })
  }
  private shift(row: Row, d: number) { const at = row.to ?? row.x, stops = row.cards.map(c => Math.min(row.max, c.x - this.pad())); row.to = d > 0 ? stops.find(s => s > at + 4) ?? row.max : [...stops].reverse().find(s => s < at - 4) ?? 0 }
  private hit(row: Row, e: PointerEvent) { const b = this.canvas.getBoundingClientRect(), x = e.clientX - b.left + row.x; return row.cards.find(c => x >= c.x && x <= c.x + c.w) ?? null }
  private rect(row: Row, c: Card) { const b = this.canvas.getBoundingClientRect(), r = row.el.getBoundingClientRect(); return new DOMRect(b.left + c.x - row.x, r.top, c.w, r.height) }

  resize(w: number, h: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    const same = w === this.view.w && h === this.view.h && dpr === this.r.getPixelRatio()
    this.view = { w, h }; if (!same) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false) } this.measure()
    if (!same && this.raf) { this.step(0); this.draw() }
  }
  measure() {
    const pad = this.pad(), gap = 18, base = this.scroller.getBoundingClientRect().top - this.scroller.scrollTop
    for (const row of this.rows) {
      const box = row.el.getBoundingClientRect(), h = box.height; row.top = box.top - base; let x = pad
      for (const c of row.cards) { c.w = (h * c.shot.w) / c.shot.h; c.x = x; x += c.w + gap; c.mesh.material.uniforms.uSize.value.set(c.w, h); c.mesh.material.uniforms.uView.value.set(this.view.w, this.view.h); c.mesh.material.uniforms.uRound.value = this.view.w < 700 ? 14 : 20 }
      row.max = Math.max(0, x - gap + pad - this.view.w * 0.86); row.x = clamp(row.x, 0, row.max)
    }
  }
  set dark(v: number) { this.night.value = v }
  lead: ((stamp: number) => void) | null = null
  hold(l: number[]) { this.rows.forEach((row, i) => { row.held = l.includes(i); row.shift = 0; if (row.held) { row.shift = this.view.w * 1.5; row.seen = -1; row.cards.forEach(c => { c.show.set(1); c.show.to = 1 }) } }) }
  carry(i: number, left: number) { const row = this.rows[i]; row.shift = left - this.home(i) }
  free() { for (const row of this.rows) row.held = false }
  home(i: number) { return this.rows[i].cards[0].x }
  shown(i: number, x: number) { const { w } = this.view, edge = w * 0.6, r = w * 0.56, a = Math.min(Math.max(0, x - edge) / r, 1.35), z = this.rows[i].bend * r * (1 - Math.cos(a)); return edge + ((Math.min(x, edge) + r * Math.sin(a) - edge) * 1100) / (1100 - z) }
  edge(i: number, inset: number) { const { w } = this.view, l = Array.from({ length: 160 }, (_, k) => w * (0.6 + k * 0.0045)), far = Math.min(w - inset, Math.max(...l.map(x => this.shown(i, x))) - 4); return l.find(x => this.shown(i, x) >= far) ?? w }
  enter(still = false, late = 0) { this.rows.forEach((row, i) => { row.x = 0; row.v = 0; row.to = null; row.cards.forEach(c => { c.show.set(still ? 1 : 0); c.show.to = still ? 1 : 0 }); row.seen = still ? -1 : 0.62 + late + i * 0.09 }) }

  private gone = false; private queue: (() => void)[] = []
  warm() { const t = new THREE.DataTexture(new Uint8Array(16), 2, 2); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; this.r.initTexture(t); t.dispose(); this.r.compile(this.scene, this.cam) }
  private load(c: Card) {
    if (c.state) return
    c.state = 1
    this.loader.load(`${c.shot.src}-s.webp`, t => {
      t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter
      const ready = () => { if (this.gone) t.dispose(); else this.queue.push(() => { this.r.initTexture(t); c.tex = t; const u = c.mesh.material.uniforms; if (!u.uMap.value) u.uMap.value = t; c.state = 2 }) }
      ;(t.image as HTMLImageElement).decode().then(ready, ready)
    })
  }
  private play(c: Card) {
    const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `${c.shot.src}.mp4`; c.video = v
    v.addEventListener('playing', () => { const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; c.film = t; c.mesh.material.uniforms.uMap.value = t }, { once: true })
  }

  start() { if (this.raf) return; this.last = 0; const f = (n: number) => { this.raf = requestAnimationFrame(f); const gap = n - this.last; if (gap > 250) this.fresh.forget(); this.lead?.(n); this.step(this.last ? Math.min(0.05, gap / 1000) : 0.016); this.last = n; if (this.fresh.stale(this.parts) && turn(this, n)) this.draw() }; this.raf = requestAnimationFrame(f) }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; for (const r of this.rows) for (const c of r.cards) c.video?.pause() }
  get active() { return this.now }
  private now = -1
  busy = false

  step(dt: number) {
    this.queue.shift()?.()
    const { w, h } = this.view, top = this.scroller.scrollTop, speed = (top - this.lastTop) / Math.max(0.001, dt); this.lastTop = top
    this.bow.to = clamp(Math.abs(speed) / 60, 0, 60); this.bow.step(dt)
    let best = 1e9, at = 0, busy = Math.abs(speed) > 1 || this.bow.x > 0.5; const parts = [w, h, this.night.value], films = !this.ev.still && !frugal()
    this.rows.forEach((row, i) => {
      const y = row.top - top, rh = row.cards[0]?.mesh.material.uniforms.uSize.value.y ?? 300, near = y < h * 1.6 && y + rh > -h * 0.6, on = y < h + 60 && y + rh > -60
      const dist = Math.abs(y - h * 0.24); if (dist < best) { best = dist; at = i }
      if (row.seen > 0) { row.seen -= dt; if (row.seen <= 0) row.cards.forEach(c => { c.show.to = 1 }) }
      if (on && (row.drag || row.to !== null || Math.abs(row.v) > 6 || row.x < -0.5 || row.x > row.max + 0.5)) busy = true
      if (row.seen > 0 && on) busy = true
      if (row.held) busy = true; else if (row.shift) { row.shift *= Math.exp(-dt * 9); if (Math.abs(row.shift) < 0.4) row.shift = 0; else if (on) busy = true }
      if (!row.drag) {
        if (row.to !== null) { const d = row.to - row.x; row.x += d * (1 - Math.exp(-dt * 9)); if (Math.abs(d) < 0.4) row.to = null }
        else {
          row.x += row.v * dt; row.v *= Math.exp(-dt * 3.4)
          if (row.x < 0) { row.x += -row.x * (1 - Math.exp(-dt * 12)); row.v *= 0.8 } else if (row.x > row.max) { row.x += (row.max - row.x) * (1 - Math.exp(-dt * 12)); row.v *= 0.8 }
        }
      }
      for (const c of row.cards) {
        const u = c.mesh.material.uniforms, s = c.show.step(dt), x = c.x - row.x + row.shift + (1 - s) * w * 0.55
        c.lift.to = this.over === c && !row.drag ? 1 : 0; c.lift.step(dt)
        const vis = on && x < w * 1.5 && x + c.w > -20 && s > 0.001
        const inside = vis && x < w * 0.94 && y > -rh * 0.7 && y < h - rh * 0.3
        if (near && x < w * 2.2) this.load(c)
        c.mesh.visible = vis
        c.view = inside && !row.held && Math.abs(speed) < 900 ? c.view + dt : 0
        if (c.shot.loop && !c.video && films && c.view > 0.35) this.play(c)
        if (c.video) { if (vis && c.video.paused) c.video.play().catch(() => {}); else if (!vis && !c.video.paused) c.video.pause() }
        if (on && x < w * 1.2 && Math.abs(c.show.to - s) > 0.02) busy = true
        if (!vis) continue
        u.uAt.value.set(x, h / 2 - (y + rh / 2), 0); u.uEdge.value = w * 0.6; u.uRadius.value = w * 0.56; u.uBow.value = -this.bow.x + clamp(Math.abs(row.v) / 90, 0, 26) * row.bend; u.uLift.value = c.lift.x
        u.uShow.value = clamp(s * 1.6); u.uHas.value += ((c.state === 2 ? 1 : 0) - u.uHas.value) * (this.ev.still ? 1 : 1 - Math.exp(-dt * 9))
        parts.push(x, y, rh, u.uBow.value, c.lift.x, s, u.uHas.value, c.film ? ('requestVideoFrameCallback' in c.video! ? c.film.version : c.video!.currentTime) : -1)
      }
    })
    if (at !== this.now) { this.now = at; this.ev.active?.(at) }
    this.parts = parts; this.busy = busy
  }
  private draw() { this.r.render(this.scene, this.cam); this.fresh.drawn(this.parts) }
  dispose() {
    this.gone = true; this.stop(); this.off.forEach(f => f())
    for (const r of this.rows) for (const c of r.cards) { c.video?.removeAttribute('src'); c.video?.load(); c.film?.dispose(); c.tex?.dispose(); c.mesh.material.dispose() }
    this.geo.dispose(); this.r.dispose()
  }
}
const frugal = () => { const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (!!c.saveData || /2g|3g/.test(c.effectiveType ?? '')) }
