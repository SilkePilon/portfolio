'use client'
import { useEffect, useRef } from 'react'
import { Marks } from '@/engine/pole/marks'
import { BEATS, opening, type Layout } from '@/engine/pole/opening'
import '../../(site)/site.css'

const layout = (w: number, h: number): Layout => {
  const k = (h / 4.8) * (w < 820 ? 0.55 : 1), box = (x: number, y: number, bw: number, bh: number) => ({ x: w / 2 + (x - bw / 2) * k, y: h / 2 - (y + bh / 2) * k, w: bw * k, h: bh * k })
  return { w, h, narrow: w < 820, pole: w / 2, boxes: { me: box(0, 1.6, 1.3, 1.2), contact: box(-1.15, 0.2, 1.6, 0.5), resend: box(-1, -0.25, 0.8, 0.27), work: box(0, -0.1, 1.1, 1.4), signal: box(1, -0.4, 0.75, 1.95), ask: box(0, -1.9, 0.46, 0.75) } }
}
export default function Opening() {
  const ref = useRef<HTMLDivElement>(null), under = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const q = new URLSearchParams(location.search), at = q.get('t'), night = q.has('night'); document.documentElement.dataset.night = night ? '1' : ''
    const m = new Marks(ref.current!, under.current!); let raf = 0, t0 = 0, dead = false
    const draw = (t: number) => m.draw(opening(t, layout(innerWidth, innerHeight)))
    document.fonts.load('560 12px "Host Grotesk Variable"').then(() => {
      if (dead) return; (window as unknown as { at: typeof draw }).at = draw
      if (at !== null) { draw(+at); document.title = 'ready'; return }
      const f = (n: number) => { raf = requestAnimationFrame(f); t0 ||= n; draw(((n - t0) / 1000) % (BEATS.end + 0.5)) }; raf = requestAnimationFrame(f)
    })
    return () => { dead = true; cancelAnimationFrame(raf); m.clear() }
  }, [])
  return <><div className="under" ref={under} style={{ position: 'fixed' }} /><div className="marks" ref={ref} style={{ position: 'fixed' }} /></>
}
