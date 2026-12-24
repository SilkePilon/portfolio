import * as THREE from 'three'
import { solid, slab, rect, pipe, clamp, mix, type Num } from './kit'
import { CASE, INK } from './sign-walker'

const vec = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b) }

function faceted(m: THREE.Mesh) {
  const mat = m.material as THREE.ShaderMaterial
  mat.fragmentShader = mat.fragmentShader
    .replace(/float tone = [^;]+;/, 'float tone = mix(0.70, 1.0, smoothstep(-0.25, 0.62, l));')
    .replace('vec3 paint = c * 0.86;', 'vec3 paint = c * 0.86 * tone;')
  return m
}

export function toolCase(paint: [string, string], focus: Num) {
  const root = new THREE.Group(), body = new THREE.Group(), u = 0.01, w = CASE.w * u, h = CASE.h * u, d = 0.105, top = -CASE.drop * u, y = top - h / 2
  root.add(body)
  const shell = faceted(solid(slab(rect(w, h, CASE.r * u), d, 10, 0.012).translate(0, y, -d / 2), { color: paint[0], focus, casts: true, takes: 0 }))
  const seam = faceted(solid(slab(rect(w + 0.004, 0.013, 0.002), d + 0.004, 4).translate(0, top - 0.0715, -d / 2 - 0.002), { color: paint[1], focus, bare: true, takes: 0 }))
  const grip = solid(pipe([[-0.053, top - 0.01, 0], [-0.053, 0, 0], [0.053, 0, 0], [0.053, top - 0.01, 0]], 0.0145, 0.026, 12), { color: INK, focus, casts: true, takes: 0, line: 0.8 })
  body.add(shell, seam, grip)
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    body.add(solid(slab(rect(0.04, 0.054, 0.007), 0.014, 5, 0.003).translate(s * 0.074, top - 0.073, f * (d / 2) - 0.007), { color: INK, focus, bare: true, takes: 0 }))
    body.add(faceted(solid(slab(rect(0.03, 0.012, 0.004), 0.012, 4, 0.002).translate(s * 0.074, top - 0.066, f * (d / 2 + 0.004) - 0.006), { color: paint[0], focus, bare: true, takes: 0 })))
  }
  const from = vec(INK), amber = vec(paint[0]), deep = vec(paint[1])
  const tint = (m: THREE.Mesh, to: THREE.Vector3, k: number) => ((m.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Vector3).copy(to).lerp(from, k)
  root.scale.setScalar(0.001); root.position.z = -0.05
  let warm = 3
  return {
    root,
    idle() { if (warm > 0 && --warm === 0) root.visible = false },
    jump(t: number, x: number, yy: number, turn: number) {
      root.visible = t < 1
      if (!root.visible) return
      const out = Math.pow(Math.sin(Math.PI * clamp(t)), 0.8), spin = t * t * (3 - 2 * t), k = clamp(1 - Math.min(t, 1 - t) / 0.07)
      root.position.set(x - 0.03 * out, yy + 0.2 * out, 0.012 + 0.5 * out)
      root.rotation.set(0.32 * out, spin * Math.PI * 2, mix(-turn, 0.12, out), 'ZXY')
      root.scale.setScalar(1 + 0.42 * out)
      body.scale.z = mix(1, 0.06, k)
      tint(shell, amber, k); tint(seam, deep, k)
    },
  }
}
