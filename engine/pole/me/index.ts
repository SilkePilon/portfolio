import type { SignId } from '@/lib/signs'
import type { Num } from '../kit'
import type { Part } from '../part'
import { lens } from './lens'
import { engraving } from './print'
import { road } from './road'
import { flaps } from './flaps'
import { desk } from './desk'
import { map } from './map'

export const TOP: Record<SignId, (focus: Num) => Part> = { lens, engraving, road, flaps, desk, map }

export const HOI: Partial<Record<SignId, [number, number]>> = { lens: [0.625, -0.02], flaps: [0.2, 0.375] }
