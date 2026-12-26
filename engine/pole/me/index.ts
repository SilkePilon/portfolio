import type { SignId } from '@/lib/signs'
import type { Num } from '../kit'
import type { Part } from '../part'
import { lens } from './lens'
import { engraving } from './print'
import { road } from './road'
import { flaps } from './flaps'
import { desk } from './desk'
import { map } from './map'
import { board } from './board'

export const TOP: Record<SignId, (focus: Num, lines: string[]) => Part> = { lens, engraving, road, flaps, desk, map, board }

export const HOI: Partial<Record<SignId, [number, number]>> = { lens: [0.625, -0.02], flaps: [0.2, 0.375], board: [0.6, 0.36] }
