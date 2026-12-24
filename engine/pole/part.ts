import type * as THREE from 'three'

export type State = {
  t: number
  hover: number
  pointer: { x: number; y: number } | null
  pressed: number
  sub: number | null
  wind: number
  calm: boolean
  night: number
}

export type Part = {
  root: THREE.Object3D
  hit?: THREE.Object3D[]
  step?: (dt: number, s: State) => void
}

export type Track = { title: string; artist: string; album?: string; cover?: string | null; url?: string; playing: boolean; progress: number; length: number; at: number }
export type Data = { weeks: number[]; track: Track | null; now?: () => Date }
