import type { Tint } from '@/engine/pole/signal'

export type Accent = {
  name: string
  tint: Tint
  ui: string
  strong: string
  button: string; text: string
  hands: [lights: [string, string], board: [string, string]]
}
const GREEN: [string, string] = ['#1fb573', '#00200f'], VIOLET: [string, string] = ['#a27bff', '#150532']
export const ACCENTS = {
  green: { name: 'Green', tint: { plate: '#00b377', deep: '#04845a', glass: '#04211a', rim: '#0c3a2d' }, ui: '#009a66', strong: '#007a52', button: '#009a66', text: '#ffffff', hands: [GREEN, VIOLET] },
  teal: { name: 'Teal', tint: { plate: '#00b3b8', deep: '#007f85', glass: '#041f21', rim: '#0b393c' }, ui: '#00959b', strong: '#007a80', button: '#00959b', text: '#ffffff', hands: [['#00b3b8', '#001d1f'], VIOLET] },
  violet: { name: 'Violet', tint: { plate: '#8f5bff', deep: '#6636cf', glass: '#180b30', rim: '#30195a' }, ui: '#8352f5', strong: '#6f3fe0', button: '#8352f5', text: '#ffffff', hands: [VIOLET, GREEN] },
  orange: { name: 'Orange', tint: { plate: '#ff5f2b', deep: '#cc4010', glass: '#260e07', rim: '#451c10' }, ui: '#ee4c16', strong: '#c23e0c', button: '#ee4c16', text: '#ffffff', hands: [['#ff6a38', '#2b0c00'], GREEN] },
  red: { name: 'Red', tint: { plate: '#f2303c', deep: '#b51b27', glass: '#260709', rim: '#451014' }, ui: '#e5303a', strong: '#c9222c', button: '#e5303a', text: '#ffffff', hands: [['#ff4a54', '#2b0003'], GREEN] },
  lime: { name: 'Lime', tint: { plate: '#a6d608', deep: '#76a000', glass: '#131b04', rim: '#29390b' }, ui: '#6c8f00', strong: '#a6d608', button: '#a6d608', text: '#172000', hands: [['#a6d608', '#172000'], VIOLET] },
} satisfies Record<string, Accent>
export type AccentId = keyof typeof ACCENTS
export const ACCENT: AccentId = 'green'
export const accentOf = (id: unknown): Accent => ACCENTS[typeof id === 'string' && Object.hasOwn(ACCENTS, id) ? id as AccentId : ACCENT]
export const paints = (a: Accent) => ({ '--accent': a.ui, '--accent-strong': a.strong, '--accent-button': a.button, '--accent-text': a.text })
