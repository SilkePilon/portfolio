import type { Drawing } from '@/lib/stickers'

export const EXAMPLES: Record<'cactus' | 'rocket' | 'goose' | 'cup', Drawing> = {
  cactus: { title: 'Cactus', shapes: [
    { kind: 'path', d: 'M29 34 L29 48 Q29 56 38 56 L46 56', stroke: '#12a150', width: 11 },
    { kind: 'path', d: 'M72 26 L72 40 Q72 48 63 48 L55 48', stroke: '#12a150', width: 11 },
    { kind: 'rect', x: 39, y: 8, w: 22, h: 66, r: 11, fill: '#1fc266' },
    { kind: 'path', d: 'M46 20 L46 28 M54 34 L54 42 M46 48 L46 56', stroke: '#0b7a3b', width: 2.6 },
    { kind: 'path', d: 'M28 70 L72 70 L66 94 Q65 97 62 97 L38 97 Q35 97 34 94 Z', fill: '#ff6a3d' },
    { kind: 'rect', x: 25, y: 65, w: 50, h: 11, r: 3.5, fill: '#d94818' },
    { kind: 'circle', x: 50, y: 8, r: 6, fill: '#ff4f9e' },
  ] },
  rocket: { title: 'Rocket', shapes: [
    { kind: 'path', d: 'M34 58 Q16 64 16 86 Q26 80 38 78 Z', fill: '#ff3b4e' },
    { kind: 'path', d: 'M66 58 Q84 64 84 86 Q74 80 62 78 Z', fill: '#ff3b4e' },
    { kind: 'path', d: 'M42 78 Q40 90 50 99 Q60 90 58 78 Z', fill: '#ffb51f' },
    { kind: 'path', d: 'M50 2 Q72 22 70 54 Q69 70 62 80 L38 80 Q31 70 30 54 Q28 22 50 2 Z', fill: '#e9ecf5' },
    { kind: 'path', d: 'M50 2 Q61 12 66 26 Q50 20 34 26 Q39 12 50 2 Z', fill: '#ff3b4e' },
    { kind: 'circle', x: 50, y: 44, r: 11, fill: '#1c1c21' },
    { kind: 'circle', x: 50, y: 44, r: 7, fill: '#19c8f5' },
  ] },
  goose: { title: 'Goose', shapes: [
    { kind: 'path', d: 'M40 84 L40 94 L32 94 M58 84 L58 94 L50 94', stroke: '#ff8a1f', width: 5 },
    { kind: 'path', d: 'M30 14 Q46 8 47 26 Q47 40 48 48 Q66 40 82 52 Q94 56 97 50 Q98 82 62 87 Q28 90 26 62 Q26 50 30 42 Q33 32 28 28 Z', fill: '#f2f2f5' },
    { kind: 'path', d: 'M48 60 Q64 54 84 62 Q76 78 58 76 Q48 74 48 60 Z', fill: '#c9cad3' },
    { kind: 'path', d: 'M31 16 L12 24 Q10 29 16 29 L32 28 Z', fill: '#ff8a1f' },
    { kind: 'circle', x: 36, y: 19, r: 2.8, fill: '#1c1c21' },
  ] },
  cup: { title: 'Coffee', shapes: [
    { kind: 'path', d: 'M70 46 Q92 44 90 62 Q88 78 68 76', stroke: '#5b3dff', width: 8 },
    { kind: 'path', d: 'M14 38 L74 38 L70 78 Q68 92 54 92 L34 92 Q20 92 18 78 Z', fill: '#5b3dff' },
    { kind: 'rect', x: 11, y: 32, w: 66, h: 12, r: 6, fill: '#c4f500' },
    { kind: 'path', d: 'M32 26 Q26 18 32 12 Q38 6 33 2 M54 26 Q48 18 54 12 Q60 6 55 2', stroke: '#1c1c21', width: 4 },
    { kind: 'circle', x: 36, y: 60, r: 3.2, fill: '#ffffff' },
    { kind: 'circle', x: 53, y: 60, r: 3.2, fill: '#ffffff' },
    { kind: 'path', d: 'M37 70 Q44 78 52 70', stroke: '#ffffff', width: 3.6 },
  ] },
}
