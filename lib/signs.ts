export const SIGNS = { board: 'Blog board', road: 'Road', lens: 'Lens', engraving: 'Engraving', flaps: 'Name board', desk: 'At work', map: 'Map' } as const
export type SignId = keyof typeof SIGNS
export const SIGN: SignId = 'board'
export const signOf = (id: unknown): SignId => (typeof id === 'string' && Object.hasOwn(SIGNS, id) ? (id as SignId) : SIGN)
