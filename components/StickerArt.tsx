import type { Drawing, Shape } from '@/lib/stickers'
const One = ({ s, edge }: { s: Shape; edge?: boolean }) => {
  const paint = edge ? { fill: s.fill ? '#fff' : 'none', stroke: '#fff', strokeWidth: 9 + (s.stroke ? s.width ?? 1 : 0), strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const } : { fill: s.fill ?? 'none', stroke: s.stroke, strokeWidth: s.stroke ? s.width ?? 1 : undefined, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  if (s.kind === 'path') return <path d={s.d} {...paint} />
  if (s.kind === 'circle') return <circle cx={s.x} cy={s.y} r={s.r} {...paint} />
  return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} transform={s.turn ? `rotate(${s.turn} ${s.x + s.w / 2} ${s.y + s.h / 2})` : undefined} {...paint} />
}
export function StickerArt({ drawing, size }: { drawing: Drawing; size: number }) {
  return <svg className="art" width={size} height={size} viewBox="-6 -6 112 112" role="img" aria-label={drawing.title}>{drawing.shapes.map((s, i) => <One key={'e' + i} s={s} edge />)}{drawing.shapes.map((s, i) => <One key={i} s={s} />)}</svg>
}
