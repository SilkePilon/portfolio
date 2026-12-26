import type { Hand, Kind, Rect } from '../pole/opening'

export type Lines = { ends: number[]; line: number[]; lines: [number, number][]; left: number }

export function lettered(el: HTMLElement): Lines {
  const b = el.getBoundingClientRect(), r = document.createRange(), ends: number[] = [], line: number[] = [], lines: [number, number][] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let left = 1e9
  for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.textContent!.length; i++) {
    r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(), top = q.top - b.top, last = lines[lines.length - 1]
    if (!q.width) { ends.push(ends[ends.length - 1] ?? 0); line.push(Math.max(0, lines.length - 1)); continue }
    if (!last || top > last[0] + q.height * 0.5) lines.push([top, top + q.height])
    left = Math.min(left, q.left - b.left); ends.push(q.right - b.left); line.push(lines.length - 1)
  }
  return { ends, line, lines, left }
}
export function shown(l: Lines, n: number) {
  if (n >= l.ends.length) return 'none'; if (n <= 0) return 'inset(100%)'
  const x = l.ends[n - 1], [top, low] = l.lines[l.line[n - 1]]
  return `polygon(-20px -20px, 9999px -20px, 9999px ${top}px, ${x}px ${top}px, ${x}px ${low}px, -20px ${low}px)`
}
export const wide = (l: Lines, i: number) => Math.max(...l.ends.filter((_, k) => l.line[k] === i)) - l.left
export const union = (l: Rect[], x: number, y: number): Rect => { const a = Math.min(...l.map(r => r.x)) - x, t = Math.min(...l.map(r => r.y)) - y; return { x: a, y: t, w: Math.max(...l.map(r => r.x + r.w)) + x - a, h: Math.max(...l.map(r => r.y + r.h)) + y - t } }
export const div = (name: string, into: HTMLElement) => { const e = document.createElement('div'); e.className = name; into.append(e); return e }
export const box = (e: HTMLElement) => e.getBoundingClientRect()
export const rect = (e: HTMLElement): Rect => { const b = box(e); return { x: b.left, y: b.top, w: b.width, h: b.height } }
export const px = (x: number, y: number) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`

export function clicks(sound: (name: string, n?: number) => void) {
  const kinds: Record<string, Kind> = {}; let typed = 0
  return (hands: Hand[], n: number) => {
    for (const h of hands) { const was = kinds[h.id]; if (was === h.kind) continue; kinds[h.id] = h.kind; if (h.kind === 'grab') sound('grab'); else if (h.kind === 'cross') sound('corner'); else if (was === 'grab') sound('drop') }
    if (n !== typed) { typed = n; if (n) sound('key', n) }
  }
}
