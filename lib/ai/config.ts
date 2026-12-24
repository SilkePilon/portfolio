export const LIMITS = {
  dollarsPerDay: 1,
  dollarsPerMonth: 10,
  dollarsPerAnswer: 0.1,
  perHour: 12,
  perDay: 30,
  house: { perHour: 24, perDay: 60, atOnce: 2 },
  input: 6000,
  steps: 6,
  output: 1500,
  seconds: 30,
  rounds: 2,
  lookUntil: 16,
  reading: 24_000,
  talkMinutes: 120,
  talkTurns: 4,
  pageDays: 30,
}

export const ROOM = {
  facts: { output: 1500, effort: 'low', dollars: 0.04 },
  page: { output: 1500, effort: 'low', dollars: 0.04 },
  code: { output: 3000, effort: 'low', dollars: LIMITS.dollarsPerAnswer },
  cv: { output: 3000, effort: 'low', dollars: 0.06 },
  fit: { output: 4000, effort: 'low', dollars: LIMITS.dollarsPerAnswer },
  draw: { output: 5000, effort: 'medium', dollars: 0.07 },
} as const

export const WALL = {
  max: 80,
  perDay: 3,
  housePerDay: 6,
  pause: 60,
  checksPerDay: 10,
  houseChecksPerDay: 20,
  nameLength: 24,
  dollarsPerCheck: 0.002,
  seconds: 10,
  places: {
    pole: { x: [-Math.PI, Math.PI], y: [-6.8, 2] },
    box: { x: [-1, 1], y: [-0.2, 2.2] },
    me: { x: [-0.9, 0.9], y: [-0.9, 0.9] },
    work: { x: [-0.9, 0.9], y: [-0.9, 0.9] },
    signal: { x: [-0.9, 0.9], y: [-0.9, 0.9] },
  },
  size: [0.12, 0.42],
}

export const MODELS = { sonnet: 'claude-sonnet-5-6', haiku: 'claude-haiku-5-5' } as const
export type ModelName = keyof typeof MODELS

export const PRICES: Record<ModelName, { in: number; out: number; read: number; write: number }> = {
  sonnet: { in: 2, out: 10, read: 0.1, write: 2.5 },
  haiku: { in: 0.1, out: 0.5, read: 0.01, write: 0.125 },
}
