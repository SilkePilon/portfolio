export type Shape =
  | { kind: 'path'; d: string; fill?: string; stroke?: string; width?: number }
  | { kind: 'circle'; x: number; y: number; r: number; fill?: string; stroke?: string; width?: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r?: number; turn?: number; fill?: string; stroke?: string; width?: number }

export type Drawing = { title: string; shapes: Shape[] }

export type Spot = { on: 'pole' | 'me' | 'work' | 'signal' | 'box'; x: number; y: number; turn: number; size: number }

export type Sticker = {
  id: string
  drawing: Drawing
  spot: Spot
  name: string | null
  at: string
}
