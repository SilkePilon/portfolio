export const SIGNS = { road: 'Road', lens: 'Lens', engraving: 'Engraving', flaps: 'Name board', desk: 'At work', map: 'Map' } as const
export type SignId = keyof typeof SIGNS
export const SIGN: SignId = 'road'
export const signOf = (id: unknown): SignId => (typeof id === 'string' && Object.hasOwn(SIGNS, id) ? (id as SignId) : SIGN)
