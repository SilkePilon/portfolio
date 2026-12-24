import * as THREE from 'three'

export function join(list: THREE.BufferGeometry[]) {
  const flat = list.map(g => (g.index ? g.toNonIndexed() : g)), count = flat.reduce((n, g) => n + g.attributes.position.count, 0), out = new THREE.BufferGeometry()
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = new Float32Array(count * size); let at = 0
    for (const g of flat) { a.set(g.attributes[name].array as Float32Array, at); at += g.attributes[name].count * size }
    out.setAttribute(name, new THREE.BufferAttribute(a, size))
  }
  out.userData.of = list
  return out
}
