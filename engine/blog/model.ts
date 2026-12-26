import * as THREE from 'three'
import { solid, type Look } from '../pole/kit'

export type State = { hover: boolean; x: number; calm: boolean; night: boolean }
export type Model = { root: THREE.Object3D; tall: number; wide: number; high: number; pitch: number; yaw: number; step: (dt: number, s: State) => boolean; press: () => void }
export type Make = (o: { night: (on: boolean) => void }) => Model

export const WHITE: Look = { casts: true }, GREY: Look = { color: '#dcdce0', paper: 0.93, casts: true }, DEEP: Look = { color: '#c3c3ca', paper: 0.84, casts: true }, SPOT = '#009a66'
type V3 = [number, number, number]
export function add(to: THREE.Object3D, geo: THREE.BufferGeometry, look: Look, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) { const m = solid(geo, look); m.position.set(...at); m.rotation.set(...turn); to.add(m); return m }
export function group(to: THREE.Object3D, at: V3, turn: V3 = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...at); g.rotation.set(...turn); to.add(g); return g }
