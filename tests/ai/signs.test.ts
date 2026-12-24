import { expect, test } from 'vitest'
import { SIGN, SIGNS, signOf } from '@/lib/signs'

test('the sign at the top comes from the list, whatever the address says', () => {
  for (const id of Object.keys(SIGNS)) expect(signOf(id)).toBe(id)
  for (const id of [null, undefined, '', '2', 'scout', 'constructor', '__proto__', 7]) expect(signOf(id)).toBe(SIGN)
})
