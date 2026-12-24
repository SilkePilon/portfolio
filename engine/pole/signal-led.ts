import * as THREE from 'three'
import { U, focusChunk, gateChunk, print, type Num } from './kit'
import { Dots } from './dots'

export const ledChunk = `
  const float HALF = 0.405;
  vec3 leds(vec2 g, vec2 size) {
    vec2 dx = dFdx(g), dy = dFdy(g), w = clamp(vec2(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))) * 1.08, 0.015, 3.0);
    float fine = 1.0 - smoothstep(0.26, 0.42, max(w.x, w.y));
    vec2 b = floor(g - 0.5); vec3 sum = vec3(0.0);
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
      vec2 c = b + vec2(float(x), float(y)), f = g - c - 0.5;
      if (any(lessThan(c, vec2(0.0))) || any(greaterThanEqual(c, size))) continue;
      vec2 k = max(min(f + w * 0.5, vec2(HALF)) - max(f - w * 0.5, vec2(-HALF)), 0.0) / w;
      vec2 q = abs(f) - HALF + 0.17;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.17;
      float cover = mix(k.x * k.y, clamp(0.5 - d / max(w.x, w.y), 0.0, 1.0), fine);
      sum.xy += cover * vec2(1.0, texelFetch(uDots, ivec2(c), 0).r);
    }
    sum.z = texture2D(uDots, g / size).g;
    return sum;
  }`

export type Board = { dots: ReturnType<typeof print>; show: (d: Dots) => boolean; read: () => void }

const KERNEL = [0.2, 0.17, 0.115, 0.065, 0.03, 0.012]

export function board(w: number, h: number): Board {
  const dots = print(w, h, c => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h) }, 1)
  dots.map.minFilter = dots.map.magFilter = THREE.LinearFilter; dots.map.generateMipmaps = false; dots.map.anisotropy = 1
  const ctx = dots.canvas.getContext('2d')!, img = ctx.createImageData(w, h), last = new Uint8Array(w * h), mid = new Float32Array(w * h)
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255
  let fresh = true
  const send = (px: Uint8Array | Uint8ClampedArray, step: number) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -5; k <= 5; k++) { const a = x + k; if (a >= 0 && a < w) s += px[(y * w + a) * step] * KERNEL[Math.abs(k)] } mid[y * w + x] = s }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0; for (let k = -5; k <= 5; k++) { const a = y + k; if (a >= 0 && a < h) s += mid[a * w + x] * KERNEL[Math.abs(k)] }
      const i = (y * w + x) * 4; img.data[i] = px[(y * w + x) * step]; img.data[i + 1] = s
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(img, 0, 0); dots.map.needsUpdate = true
  }
  return {
    dots,
    show(d) {
      let same = !fresh
      for (let i = 0; same && i < last.length; i++) same = d.px[i] === last[i]
      if (same) return false
      last.set(d.px); fresh = false; send(d.px, 1); return true
    },
    read() { send(ctx.getImageData(0, 0, w, h).data, 4); fresh = true },
  }
}

export const colour = (h: string) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b) }

export const glow = (h: string) => colour(h).lerp(new THREE.Vector3(1, 1, 1), 0.6).multiplyScalar(0.5)

const flatVertex = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const flatFragment = `
  varying vec2 vUv; uniform sampler2D uDots; uniform vec2 uSize, uPad; uniform float uPower; uniform vec3 uGlass, uRim, uGlow;
  ${focusChunk}
  ${gateChunk}
  ${ledChunk}
  void main() {
    vec2 g = vUv * (uSize + uPad * 2.0) - uPad; vec3 l = leds(g, uSize);
    float s = (vUv.x - 0.80) * 1.9 + (vUv.y - 0.5) * 0.62, e = fwidth(s);
    vec3 c = mix(uGlass, uRim, smoothstep(-e, e, s) * 0.62);
    c += l.x * 0.03 + l.y * uPower * vec3(0.985, 0.98, 1.0) + l.z * uPower * uPower * uGlow;
    gl_FragColor = vec4(focused(min(c, 1.0)), 1.0);
    gate();
  }`

export function flatBoard(geo: THREE.BufferGeometry, w: number, h: number, pad: [number, number], tint: { glass: string; rim: string; deep: string }, focus: Num) {
  const b = board(w, h), power = { value: 1 }
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...U, uFocus: focus, uDots: { value: b.dots.map }, uSize: { value: new THREE.Vector2(w, h) }, uPad: { value: new THREE.Vector2(...pad) }, uPower: power, uGlass: { value: colour(tint.glass) }, uRim: { value: colour(tint.rim) }, uGlow: { value: glow(tint.deep) } },
    vertexShader: flatVertex, fragmentShader: flatFragment,
  }))
  return { ...b, mesh, power }
}
