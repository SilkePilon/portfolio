import * as THREE from 'three'

export function strap(points: [number, number][], half: (y: number) => number, thick: (y: number) => number, round = 0.42, steps = 72) {
  const curve = new THREE.CatmullRomCurve3(points.map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal')
  const corner = 6, ring = corner * 4 + 4, pos: number[] = [], index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPointAt(i / steps), t = curve.getTangentAt(i / steps), s = Math.sign(points[points.length - 1][0] - points[0][0]) || 1
    const ny = -t.z * s, nz = t.y * s, w = half(Math.abs(p.y)), h = thick(Math.abs(p.y)) / 2, r = h * 2 * round
    for (let q = 0; q < 4; q++) for (let j = 0; j <= corner; j++) {
      const a = (q + j / corner) * (Math.PI / 2), cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cn = (q < 2 ? 1 : -1) * (h - r)
      const x = cx + Math.cos(a) * r, n = cn + Math.sin(a) * r
      pos.push(x, p.y + ny * n, p.z + nz * n)
    }
    if (i) for (let j = 0; j < ring; j++) { const a = (i - 1) * ring + j, b = (i - 1) * ring + (j + 1) % ring, c = a + ring, d = b + ring; index.push(...(s > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c])) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(index); g.computeVertexNormals()
  return g
}
