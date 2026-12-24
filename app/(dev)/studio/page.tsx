'use client'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { projects } from '@/studio'
import { H, type Piece } from '@/studio/kit'

export default function Studio() {
  const [list, set] = useState<Piece[]>([]), [t, at] = useState(0), [one, only] = useState<string | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(location.search), p = q.get('p') ?? 'chimney', i = q.get('i')
    Promise.all(['500 40px "Host Grotesk Variable"', '700 40px "Host Grotesk Variable"', '700 40px "Overpass Variable"', '800 40px "Overpass Variable"', '700 40px "Outfit Variable"', '500 40px "Outfit Variable"'].map(f => document.fonts.load(f))).then(() => projects[p]()).then(async ({ pieces }) => {
      only(i); set(i ? pieces.filter(x => x.id === i) : pieces)
      const w = window as unknown as Record<string, unknown>
      w.pieces = pieces.map(({ id, w, alt, loop, poster }) => ({ id, w, h: H, alt, loop, poster })); w.seek = (x: number) => flushSync(() => at(x))
      requestAnimationFrame(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1' }))
    })
  }, [])
  return <div style={one ? { background: 'transparent' } : { display: 'flex', flexWrap: 'wrap', gap: 24, padding: 24, background: '#fff', zoom: 0.5 }}>
    {list.map(p => <div key={p.id} id={'piece-' + p.id} style={{ position: 'relative', width: p.w, height: H, overflow: 'hidden', flex: 'none', borderRadius: one ? 0 : 40 }}><p.View t={t} /></div>)}
  </div>
}
